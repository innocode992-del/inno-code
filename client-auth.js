/* InnoCode authentication gate
   - تسجيل دخول بالحساب (اسم مستخدم + كلمة سر + رقم تليفون مصري) أو Google أو دخول كضيف.
   - العضو (حساب/Google) يقدر يستخدم كل المميزات. الضيف يشوف المحتوى بس.
   - بيانات العميل بتتحفظ في Firestore: customers/{uid}. */
import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, getAdditionalUserInfo,
  signInAnonymously, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  onAuthStateChanged, signOut
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import { getFirestore, doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = getApps().find(x => x.options.projectId === firebaseConfig.projectId) || initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' });
const isMember = user => !!user && !user.isAnonymous;
const IMG = {
  idle: new URL('char-idle.webp', import.meta.url).href, eyes: new URL('char-eyes.webp', import.meta.url).href,
  error: new URL('char-x.webp', import.meta.url).href, ok: new URL('char-ok.webp', import.meta.url).href
};
Object.values(IMG).forEach(src => { const i = new Image(); i.src = src; });

let choiceResolved = false;   // اختار المستخدم (عضو/ضيف) في الجلسة دي
let flowBusy = false;         // لسه بيحصل تسجيل دخول، ماتقفلش البوابة قبل أنيميشن النجاح

/* ---------- واجهة البوابة ---------- */
const overlay = document.createElement('div');
overlay.id = 'innoAuthGate'; overlay.hidden = true;
overlay.innerHTML = `
<div class="ig-wrap" role="dialog" aria-modal="true" aria-labelledby="igTitle">
  <div class="ig-head" aria-live="polite"><h2 id="igTitle">أهلاً بيك</h2><p id="igSub">اكتب بياناتك وسجّل دخولك</p></div>
  <div class="ig-stage" id="igStage" data-state="idle" aria-hidden="true"><div class="ig-imgs">
    <img data-k="idle" class="on" alt="" src="${IMG.idle}"><img data-k="eyes" alt="" src="${IMG.eyes}">
    <img data-k="error" alt="" src="${IMG.error}"><img data-k="ok" alt="" src="${IMG.ok}">
  </div></div>
  <form id="igForm" novalidate>
    <div class="ig-field"><label for="igU">اسم المستخدم</label>
      <input id="igU" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="30" placeholder="اكتب اسمك"></div>
    <div class="ig-field"><label for="igP">كلمة السر</label>
      <input id="igP" type="password" autocomplete="current-password" maxlength="128" placeholder="اكتب كلمة السر"></div>
    <div class="ig-field"><label for="igPh">رقم التليفون</label>
      <input id="igPh" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="مثال: 01012345678"></div>
    <button type="submit" class="ig-btn ig-primary" id="igGo" data-state="idle"><span class="ig-spin"></span><span>تسجيل الدخول</span></button>
    <button type="button" class="ig-btn ig-google" id="igGg">
      <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
      <span class="ig-spin dark"></span><span>Sign in with Google</span></button>
    <button type="button" class="ig-btn ig-guest" id="igGuest"><span class="ig-spin"></span><span>دخول كضيف</span></button>
    <p class="ig-hint">الضيف بيشوف المنتجات والمحتوى بس، ومبيقدرش يتكلم في الشات أو يختار أو يشتري.</p>
    <p class="ig-note" id="igNote" aria-live="polite"></p>
  </form>
</div>`;
const css = document.createElement('style'); css.textContent = `
#innoAuthGate{position:fixed;inset:0;z-index:9999;display:flex;overflow-y:auto;background:#000;color:#fff;direction:rtl;
  padding:max(20px,env(safe-area-inset-top)) 20px max(24px,env(safe-area-inset-bottom));font-family:var(--ar,'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif);line-height:1.5}
#innoAuthGate[hidden]{display:none}
#innoAuthGate *{box-sizing:border-box}
.ig-wrap{width:100%;max-width:420px;margin:auto}
.ig-head{text-align:center;min-height:84px}
.ig-head h2{margin:0;font-size:clamp(25px,7vw,31px);font-weight:600;line-height:1.35;color:#fff}
.ig-head p{margin:2px 0 0;font-size:clamp(15px,4.4vw,18px);color:#c9c9cf;min-height:27px}
.ig-stage{position:relative;width:min(240px,60vw);aspect-ratio:480/408;margin:4px auto 12px}
.ig-stage::before{content:"";position:absolute;inset:-6%;border-radius:50%;opacity:0;transition:opacity .45s;background:radial-gradient(closest-side,var(--g,transparent),transparent 72%)}
.ig-stage[data-state=ok]{--g:rgba(43,191,112,.38)}.ig-stage[data-state=ok]::before{opacity:1}
.ig-stage[data-state=error]{--g:rgba(200,40,45,.36)}.ig-stage[data-state=error]::before{opacity:1}
.ig-imgs{position:absolute;inset:0}
.ig-stage[data-state=idle] .ig-imgs,.ig-stage[data-state=loading] .ig-imgs{animation:igfloat 3.6s ease-in-out infinite}
@keyframes igfloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.ig-imgs img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .28s;user-select:none;-webkit-user-drag:none;pointer-events:none}
.ig-imgs img.on{opacity:1}
#innoAuthGate form{display:flex;flex-direction:column}
.ig-field{margin-bottom:12px}
#innoAuthGate label{display:block;font-weight:600;font-size:17px;margin:0 2px 7px}
#innoAuthGate input{width:100%;height:50px;padding:0 16px;border-radius:12px;border:1.5px solid #3a3a41;background:#0f0f12;color:#fff;font:inherit;font-size:16px;outline:none;transition:border-color .2s,box-shadow .2s}
#innoAuthGate input::placeholder{color:#7d7d86}
#innoAuthGate input:focus{border-color:#2bbf70;box-shadow:0 0 0 4px rgba(43,191,112,.18)}
#innoAuthGate input#igPh{direction:ltr;text-align:right}
#innoAuthGate input#igPh::placeholder{direction:rtl}
#innoAuthGate input:disabled{opacity:.6}
.ig-btn{width:100%;height:52px;border-radius:12px;font:inherit;font-size:17px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;transition:background .3s,transform .12s,opacity .2s}
.ig-btn:active{transform:scale(.985)}.ig-btn:disabled{cursor:default;opacity:.75}
.ig-primary{margin-top:4px;border:0;background:#0b6e3a;color:#fff}.ig-primary:hover:not(:disabled){background:#0e8447}
.ig-primary[data-state=error]{background:#8f1519}.ig-primary[data-state=ok]{background:#0d4f31;opacity:1}
.ig-google{margin-top:12px;border:1.5px solid #d0d0d6;background:#fff;color:#111;direction:ltr;font-family:Roboto,'Segoe UI',system-ui,sans-serif;font-size:16.5px}
.ig-google:hover:not(:disabled){background:#f1f1f3}.ig-google svg{width:24px;height:24px;flex:none}
.ig-guest{margin-top:12px;border:1.5px solid #3a3a41;background:transparent;color:#e4e4e8}.ig-guest:hover:not(:disabled){background:#15151a}
.ig-hint{margin:10px 6px 0;font-size:13px;color:#8d8d96;text-align:center}
.ig-note{min-height:20px;margin:8px 4px 0;font-size:13px;color:#f0c36a;text-align:center;direction:rtl}
.ig-spin{width:19px;height:19px;border-radius:50%;border:3px solid rgba(255,255,255,.35);border-top-color:#fff;animation:igsp .7s linear infinite;display:none}
.ig-spin.dark{border-color:rgba(0,0,0,.18);border-top-color:#333}
[data-busy=true]>.ig-spin{display:block}
@keyframes igsp{to{transform:rotate(360deg)}}
#innoAuthGate button:focus-visible{outline:3px solid #2bbf70;outline-offset:3px}
@media (prefers-reduced-motion:reduce){#innoAuthGate *{animation:none!important;transition:none!important}}
html.inno-guest-mode .member-only{opacity:.58;cursor:not-allowed!important}`;
document.head.append(css); document.body.append(overlay);

const $ = s => overlay.querySelector(s);
const stage = $('#igStage'), imgs = [...overlay.querySelectorAll('.ig-imgs img')];
const titleEl = $('#igTitle'), subEl = $('#igSub'), note = $('#igNote'), form = $('#igForm');
const uEl = $('#igU'), pEl = $('#igP'), phEl = $('#igPh'), goBtn = $('#igGo'), ggBtn = $('#igGg'), guestBtn = $('#igGuest');
const TEXT = {
  idle: ['أهلاً بيك', 'اكتب بياناتك وسجّل دخولك'], eyes: ['جاري تأمين بياناتك', 'اكتب كلمة السر الآن'],
  loading: ['لحظة من فضلك...', 'جاري تحميل البيانات'], error: ['عذراً، لم تنجح المحاولة', 'يرجى المحاولة مرة أخرى'],
  ok: ['مرحباً بعودتك', 'تم تسجيل الدخول بنجاح']
};
const IMG_OF = { idle: 'idle', loading: 'idle', eyes: 'eyes', error: 'error', ok: 'ok' };
let state = 'idle', curSub = '', curTitle = '', busy = false, done = false;

function setState(s, sub = '', title = '') {
  const changed = s !== state || sub !== curSub || title !== curTitle;
  state = s; curSub = sub; curTitle = title;
  stage.dataset.state = s; goBtn.dataset.state = s;
  let active;
  imgs.forEach(i => { const on = i.dataset.k === IMG_OF[s]; i.classList.toggle('on', on); if (on) active = i; });
  if (!changed) return;
  titleEl.textContent = title || TEXT[s][0]; subEl.textContent = sub || TEXT[s][1];
  if (titleEl.animate) [titleEl, subEl].forEach(el => el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }));
  if (active && active.animate && s !== 'idle' && s !== 'loading') active.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 440, easing: 'ease-out' });
  if (s === 'error' && stage.animate) stage.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 480, easing: 'ease-in-out' });
}
function setBusy(on, which) {
  busy = on;
  goBtn.dataset.busy = on && which === 'go'; ggBtn.dataset.busy = on && which === 'gg'; guestBtn.dataset.busy = on && which === 'guest';
  goBtn.disabled = ggBtn.disabled = guestBtn.disabled = on || done;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
function fail(err, fallbackMsg) {
  flowBusy = false; setBusy(false);
  setState('error', fallbackMsg || errMsg(err));
  note.textContent = err && err.code ? '(' + err.code + ')' : '';
}
function showGate() { overlay.hidden = false; }
function hideGate() { overlay.hidden = true; }
function openGate(msg) {
  if (!done) { setBusy(false); setState('idle'); }
  note.textContent = '';
  if (msg && !busy && !done) setState('error', msg, 'محتاج تسجّل دخولك');
  showGate();
}
function resetForm() {
  done = false; busy = false; flowBusy = false;
  [uEl, pEl, phEl].forEach(i => { i.disabled = false; }); pEl.value = '';
  setBusy(false); setState('idle'); note.textContent = '';
}
function setMode(u) {
  document.documentElement.classList.toggle('inno-guest-mode', !!u?.isAnonymous);
  document.documentElement.dataset.innoAuth = u ? (u.isAnonymous ? 'guest' : 'member') : 'none';
  window.INNO_AUTH = { user: u, isMember: isMember(u), isGuest: !!u?.isAnonymous };
  if (u) window.dispatchEvent(new CustomEvent('inno-auth-changed', { detail: window.INNO_AUTH }));
}
/* نجاح: أنيميشن OK ثم نقفل البوابة */
async function success(user, dbOk) {
  done = true; setBusy(false);
  [uEl, pEl, phEl].forEach(i => { i.disabled = true; });
  goBtn.disabled = ggBtn.disabled = guestBtn.disabled = true;
  setState('ok'); note.textContent = dbOk ? '' : 'تم الدخول، لكن تعذّر حفظ البيانات في قاعدة البيانات.';
  await wait(dbOk ? 1300 : 2600);
  choiceResolved = true; flowBusy = false; setMode(user); hideGate(); resetForm();
}

/* ---------- تفاعل الكاركتر مع الحقول ---------- */
const PHONE_MSG = 'رقم التليفون لازم يكون رقم مصري: 11 رقم (010 / 011 / 012 / 015) أو 12 رقم بكود 20';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
function cleanPhone(raw) {
  let d = raw.replace(/[٠-٩]/g, c => AR_DIGITS.indexOf(c)).replace(/[\s\-().]/g, '').replace(/^\+/, '');
  if (d.startsWith('00')) d = d.slice(2);
  return d;
}
function phoneInfo(raw) {
  const d = cleanPhone(raw);
  if (!d) return { empty: true };
  let local = null;
  if (/^201[0125]\d{8}$/.test(d)) local = '0' + d.slice(2);
  else if (/^01[0125]\d{8}$/.test(d)) local = d;
  else if (/^1[0125]\d{8}$/.test(d)) local = '0' + d;
  if (local) return { ok: true, local };
  const need = d.startsWith('20') ? 12 : d.startsWith('1') ? 10 : 11;
  return { ok: false, full: /\D/.test(d) || d.length >= need };
}
const passFocused = () => document.activeElement === pEl;
form.addEventListener('focusin', e => {
  if (busy || done) return;
  if (e.target === pEl) setState('eyes');
  else if (state === 'eyes' || state === 'error' || state === 'ok') setState('idle');
});
form.addEventListener('focusout', e => {
  if (busy || done) return;
  if (e.target === pEl && state === 'eyes') setState('idle');
  if (e.target === phEl) {
    const info = phoneInfo(phEl.value);
    if (info.empty || info.ok) { if (state === 'ok' || state === 'error') setState('idle'); }
    else setState('error', PHONE_MSG);
  }
});
form.addEventListener('input', e => {
  if (busy || done) return;
  note.textContent = '';
  if (e.target === phEl) {
    const info = phoneInfo(phEl.value);
    if (info.ok) setState('ok', 'رقم التليفون صحيح', 'تمام!');
    else if (info.full) setState('error', PHONE_MSG);
    else if (state === 'ok' || state === 'error') setState('idle');
  } else if (state === 'error') setState(passFocused() ? 'eyes' : 'idle');
});

/* ---------- أدوات ---------- */
function usernameToEmail(name) {
  const k = name.trim().replace(/\s+/g, ' ').toLowerCase();
  const plain = /^[a-z0-9._-]+$/.test(k) && !/^\.|\.$|\.\./.test(k);
  const local = plain ? k : 'u' + [...new TextEncoder().encode(k)].map(b => b.toString(16).padStart(2, '0')).join('');
  return local.length <= 64 ? local + '@users.innocode.app' : null;
}
function errMsg(e) {
  switch (e && e.code) {
    case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/invalid-login-credentials': return 'كلمة السر غلط';
    case 'auth/too-many-requests': return 'محاولات كتير، جرّب بعد شوية';
    case 'auth/network-request-failed': return 'مفيش اتصال بالإنترنت';
    case 'auth/operation-not-allowed': return 'طريقة الدخول دي مش مفعّلة في Firebase (Authentication ← Sign-in method)';
    case 'auth/unauthorized-domain': return 'دومين الموقع مش مضاف في Firebase (Authentication ← Settings ← Authorized domains)';
    case 'auth/user-disabled': return 'الحساب ده موقوف';
    case 'auth/weak-password': return 'كلمة السر ضعيفة';
    case 'auth/popup-blocked': return 'المتصفح منع نافذة جوجل، اسمح بالنوافذ المنبثقة';
    case 'auth/account-exists-with-different-credential': return 'الإيميل ده مسجّل بطريقة دخول تانية';
    case 'auth/web-storage-unsupported': case 'auth/operation-not-supported-in-this-environment': return 'المتصفح ده مش بيدعم الدخول، افتح الموقع من Chrome أو Safari';
  }
  return 'يرجى المحاولة مرة أخرى';
}
/* حفظ بيانات العميل في customers/{uid} — من غير ما نمسح اسم/تليفون موجودين */
async function saveCustomer(user, extra, isNew) {
  try {
    const data = {
      uid: user.uid, name: extra.name || user.displayName || '', email: extra.email !== undefined ? extra.email : (user.email || ''),
      authType: extra.authType, updatedAt: serverTimestamp(), lastSeenAt: serverTimestamp()
    };
    if (extra.phone) data.phone = extra.phone;
    if (isNew) data.createdAt = serverTimestamp();
    await setDoc(doc(db, 'customers', user.uid), data, { merge: true });
    return true;
  } catch (err) { console.error('[InnoCode auth] could not save customer:', err); return false; }
}

/* ---------- تسجيل الدخول بالحساب ---------- */
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy || done) return;
  const username = uEl.value.trim().replace(/\s+/g, ' '), password = pEl.value, info = phoneInfo(phEl.value);
  note.textContent = '';
  if (!username) return setState('error', 'اكتب اسم المستخدم');
  const email = usernameToEmail(username);
  if (!email) return setState('error', 'اسم المستخدم طويل جداً');
  if (password.length < 6) return setState('error', 'كلمة السر لازم تكون 6 حروف على الأقل');
  if (!info.ok) return setState('error', info.empty ? 'اكتب رقم التليفون' : PHONE_MSG);

  flowBusy = true; setBusy(true, 'go'); setState('loading');
  const minDelay = wait(700);
  try {
    let cred, isNew = false;
    try {
      cred = await createUserWithEmailAndPassword(auth, email, password); isNew = true;
      try { await updateProfile(cred.user, { displayName: username }); } catch (_) {}
    } catch (err) {
      if (err.code !== 'auth/email-already-in-use') throw err;
      cred = await signInWithEmailAndPassword(auth, email, password);
    }
    const ok = await saveCustomer(cred.user, { name: username, phone: info.local, email: '', authType: 'password' }, isNew);
    await minDelay; await success(cred.user, ok);
  } catch (err) { console.error('[InnoCode auth]', err); await minDelay; fail(err); }
});

/* ---------- Google ---------- */
async function finishGoogle(cred) {
  const info = phoneInfo(phEl.value), extra = info.ok ? info.local : '';
  const ai = getAdditionalUserInfo(cred);
  return saveCustomer(cred.user, { name: cred.user.displayName || '', email: cred.user.email || '', phone: extra, authType: 'google' }, !!(ai && ai.isNewUser));
}
ggBtn.addEventListener('click', () => {
  if (busy || done) return;
  note.textContent = '';
  if (location.protocol === 'file:') return fail(null, 'افتح الموقع من رابط https أو localhost، مش من الملف مباشرة');
  if (/FBAN|FBAV|Instagram|Line\/|Snapchat|; wv\)|GSA\//i.test(navigator.userAgent)) return fail(null, 'جوجل بيمنع الدخول من المتصفح الداخلي للتطبيقات. افتح الرابط من Chrome أو Safari');
  flowBusy = true; setBusy(true, 'gg'); setState('loading');
  // لازم signInWithPopup يتنادى مباشرة من الضغطة (من غير await قبله) عشان المتصفح ما يمنعش النافذة
  signInWithPopup(auth, provider).then(async cred => {
    const ok = await finishGoogle(cred); await success(cred.user, ok);
  }).catch(async err => {
    if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') { flowBusy = false; setBusy(false); setState(passFocused() ? 'eyes' : 'idle'); return; }
    if (err.code === 'auth/popup-blocked') { try { await signInWithRedirect(auth, provider); return; } catch (e2) { err = e2; } }
    console.error('[InnoCode google]', err); fail(err);
  });
});
getRedirectResult(auth).then(async r => {
  if (r && r.user) { flowBusy = true; showGate(); setBusy(true, 'gg'); setState('loading'); const ok = await finishGoogle(r); await success(r.user, ok); }
}).catch(err => { console.error('[InnoCode google redirect]', err); showGate(); fail(err); });

/* ---------- دخول كضيف ---------- */
guestBtn.addEventListener('click', async () => {
  if (busy || done) return;
  note.textContent = '';
  if (auth.currentUser) { choiceResolved = true; setMode(auth.currentUser); hideGate(); return; }  // ضيف بالفعل: كمّل تصفح
  flowBusy = true; setBusy(true, 'guest');
  try { const r = await signInAnonymously(auth); choiceResolved = true; flowBusy = false; setMode(r.user); hideGate(); resetForm(); }
  catch (err) { console.error('[InnoCode guest]', err); fail(err, err.code === 'auth/operation-not-allowed' ? 'فعّل Anonymous من Firebase Authentication' : null); }
});

/* ---------- حالة الدخول ---------- */
onAuthStateChanged(auth, u => {
  if (flowBusy) return;                       // الأنيميشن بيقفل البوابة بنفسه
  if (u) { choiceResolved = true; setMode(u); hideGate(); }
  else { setMode(null); if (!choiceResolved) showGate(); }
});

/* الضيف يتصفح بس: يمنع الشات والسلة والاختيار وإتمام الطلب */
const protectedSelector = '[data-id], [data-rm], [data-talk], #checkout, #openChat, #chatForm, .add, #cartBtn';
document.addEventListener('click', e => {
  const target = e.target.closest(protectedSelector);
  if (!target || e.target.closest('#innoAuthGate')) return;
  if (!isMember(auth.currentUser)) { e.preventDefault(); e.stopImmediatePropagation(); openGate('الميزة دي للأعضاء بس، سجّل دخولك الأول'); }
}, true);
document.addEventListener('submit', e => {
  if (e.target.matches('#chatForm') && !isMember(auth.currentUser)) { e.preventDefault(); e.stopImmediatePropagation(); openGate('الشات للأعضاء بس، سجّل دخولك الأول'); }
}, true);
document.getElementById('accountAction')?.addEventListener('click', () => {
  if (!isMember(auth.currentUser)) openGate();
  else if (confirm('تسجيل الخروج من InnoCode؟')) signOut(auth).then(() => { choiceResolved = false; resetForm(); showGate(); });
});
window.InnoCodeAuth = {
  auth, getUser: () => auth.currentUser, isMember: () => isMember(auth.currentUser),
  requireMember: () => { if (isMember(auth.currentUser)) return true; openGate(); return false; }, signOut: () => signOut(auth)
};
