/* InnoCode customer tracking + Firebase support chat. Browser-native ES module. */
import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import {
  getFirestore, doc, collection, getDoc, setDoc, updateDoc, addDoc,
  serverTimestamp, onSnapshot, query, orderBy, limit
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = getApps().find(item => item.options.projectId === firebaseConfig.projectId)
  || initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
let userPromise = null;
let currentSession = null;
let heartbeat = null;
let profile = { name: '', phone: '' };
let endHandlerAdded = false;

// نوع الدخول: guest | google | password (حساب باسم مستخدم). إيميل حسابات الباسورد داخلي فمش بنحفظه.
const authKind = user => user.isAnonymous ? 'guest'
  : ((user.providerData || []).some(p => p.providerId === 'google.com') ? 'google' : 'password');
const realEmail = user => authKind(user) === 'google' ? (user.email || '') : '';

async function ensureCustomerUser() {
  if (auth.currentUser) return auth.currentUser;
  if (!userPromise) {
    userPromise = signInAnonymously(auth)
      .then(result => result.user)
      .finally(() => { userPromise = null; });
  }
  return userPromise;
}

export async function registerInnoCustomer({ name = '', phone = '' } = {}) {
  const user = await ensureCustomerUser();
  profile = { name: String(name || user.displayName || '').trim().slice(0, 120), phone: String(phone).trim().slice(0, 40) };
  const ref = doc(db, 'customers', user.uid);
  const snap = await getDoc(ref);
  // لا نمسح الاسم/التليفون المحفوظين لو الصفحة ما بعتتهمش
  if (snap.exists()) {
    if (!profile.name) profile.name = String(snap.data().name || '');
    if (!profile.phone) profile.phone = String(snap.data().phone || '');
  }
  const data = {
    uid: user.uid,
    name: profile.name,
    phone: profile.phone,
    email: realEmail(user),
    authType: authKind(user),
    updatedAt: serverTimestamp(),
    lastSeenAt: serverTimestamp()
  };
  if (!snap.exists()) data.createdAt = serverTimestamp();
  await setDoc(ref, data, { merge: true });
  if (currentSession) await updateDoc(currentSession, { name: profile.name, phone: profile.phone });
  return user.uid;
}

export async function startInnoTracking({ name = '', phone = '' } = {}) {
  await registerInnoCustomer({ name, phone });
  const user = auth.currentUser;
  const sessionRef = doc(collection(db, 'sessions'));
  currentSession = sessionRef;
  await setDoc(sessionRef, {
    uid: user.uid,
    name: profile.name,
    phone: profile.phone,
    startedAt: serverTimestamp(),
    lastSeenAt: serverTimestamp(),
    endedAt: null,
    status: 'active',
    page: window.location.pathname,
    userAgent: navigator.userAgent.slice(0, 300),
    authType: authKind(user),
    email: realEmail(user)
  });

  if (heartbeat) clearInterval(heartbeat);
  heartbeat = setInterval(async () => {
    if (!currentSession) return;
    try {
      await updateDoc(currentSession, { lastSeenAt: serverTimestamp() });
      await updateDoc(doc(db, 'customers', user.uid), {
        lastSeenAt: serverTimestamp(), updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.warn('[InnoCode tracking] heartbeat failed:', error);
    }
  }, 30000);

  if (!endHandlerAdded) {
    window.addEventListener('pagehide', endInnoTracking, { once: true });
    endHandlerAdded = true;
  }
  return user.uid;
}

export async function endInnoTracking() {
  if (heartbeat) { clearInterval(heartbeat); heartbeat = null; }
  if (!currentSession) return;
  const ref = currentSession;
  currentSession = null;
  try {
    await updateDoc(ref, {
      endedAt: serverTimestamp(), lastSeenAt: serverTimestamp(), status: 'ended'
    });
  } catch (error) {
    console.warn('[InnoCode tracking] session-end write was not confirmed:', error);
  }
}

export async function sendInnoSupportMessage(message) {
  const text = String(message || '').trim();
  if (!text) throw new Error('اكتب رسالة أولاً.');
  if (text.length > 2000) throw new Error('الرسالة أطول من الحد المسموح (2000 حرف).');
  const user = await ensureCustomerUser();
  const chatRef = doc(db, 'chats', user.uid);
  const chatSnap = await getDoc(chatRef);
  const chatData = {
    uid: user.uid,
    name: profile.name,
    phone: profile.phone,
    authType: authKind(user),
    email: realEmail(user),
    lastMessage: text,
    updatedAt: serverTimestamp()
  };
  if (!chatSnap.exists()) chatData.createdAt = serverTimestamp();
  await setDoc(chatRef, chatData, { merge: true });
  await addDoc(collection(db, 'chats', user.uid, 'messages'), {
    sender: 'customer', text, createdAt: serverTimestamp(), seen: false
  });
}

export async function listenInnoSupportMessages(callback) {
  const user = await ensureCustomerUser();
  const messagesQuery = query(
    collection(db, 'chats', user.uid, 'messages'),
    orderBy('createdAt', 'asc'), limit(300)
  );
  return onSnapshot(messagesQuery, snapshot => {
    callback(snapshot.docs.map(item => ({ id: item.id, ...item.data() })));
  }, error => console.error('[InnoCode support] could not load messages:', error));
}

/* طلب E-Shop: بيتسجّل كمستند منفصل في orders عشان اللوحة تعرض وقت الطلب وتفاصيله وحالته،
   وبيرجّع رقم المستند عشان الصفحة تأكّد للعميل إن الطلب اتسجّل فعلاً. */
export async function sendInnoOrder({ lines = [], total = '', lang = 'ar' } = {}) {
  const items = (Array.isArray(lines) ? lines : []).slice(0, 40)
    .map(x => ({ name: String(x && x.name !== undefined ? x.name : x).slice(0, 200), price: String(x && x.price !== undefined ? x.price : '').slice(0, 60) }));
  if (!items.length) throw new Error('الطلب فاضي.');
  const user = await ensureCustomerUser();
  const ref = await addDoc(collection(db, 'orders'), {
    uid: user.uid,
    name: profile.name || user.displayName || '',
    phone: profile.phone,
    authType: authKind(user),
    email: realEmail(user),
    items,
    total: String(total).slice(0, 60),
    lang: lang === 'en' ? 'en' : 'ar',
    status: 'new',
    createdAt: serverTimestamp()
  });
  return ref.id;
}
