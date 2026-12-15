/* InnoCode: شاشة الدخول + حسابي
   - دخول باسم المستخدم + رقم الموبايل المصري (من غير كلمة سر) أو Google أو كضيف.
   - الضيف بيتصفح بس ومش محتاج يسجّل أي حاجة. العضو بس يقدر يستخدم الشات والسلة والاختيار.
   - بيانات العميل بتتحفظ في Firestore: customers/{uid}. */
import { initializeApp, getApps } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, getAdditionalUserInfo,
  signInAnonymously, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  onAuthStateChanged, signOut
} from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js';
import { getFirestore, doc, setDoc, getDoc, collection, query, where, getDocs, limit, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = getApps().find(x => x.options.projectId === firebaseConfig.projectId) || initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
const root = document.documentElement;
const isMember = user => !!user && !user.isAnonymous;
const authKind = user => !user ? 'guest' : user.isAnonymous ? 'guest'
  : ((user.providerData || []).some(p => p.providerId === 'google.com') ? 'google' : 'password');

const GUEST_KEY = 'inno-guest';
const guestFlag = () => { try { return localStorage.getItem(GUEST_KEY) === '1'; } catch (_) { return false; } };
const setGuestFlag = on => { try { on ? localStorage.setItem(GUEST_KEY, '1') : localStorage.removeItem(GUEST_KEY); } catch (_) {} };

const IMG = ['idle', 'eyes', 'ok', 'bad'].reduce((o, k) => (o[k] = new URL(`char-${k}.webp`, import.meta.url).href, o), {});
Object.values(IMG).forEach(src => { const i = new Image(); i.src = src; });

let choiceResolved = false;   // اختار (عضو/ضيف) قبل كده
let flowBusy = false;         // دخول شغال دلوقتي: البوابة تقفل بعد أنيميشن النجاح
let retriedAnon = false;
let authKnown = false;        // Firebase بلّغنا بالحالة الحالية ولا لسه

/* ---------- الواجهة ---------- */
const ICON_USER = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="4.5"/><path d="M3 22c0-5 4-8 9-8s9 3 9 8z"/></svg>';
const ICON_PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.3.2 2.5.57 3.6a1 1 0 0 1-.25 1z"/></svg>';
const overlay = document.createElement('div');
overlay.id = 'innoAuthGate'; overlay.hidden = true;
overlay.innerHTML = `
<div class="ig-wrap" role="dialog" aria-modal="true" aria-label="تسجيل الدخول">
  <button type="button" class="ig-close" id="igClose" aria-label="إغلاق" hidden>×</button>
  <div class="ig-art" id="igArt" data-state="idle" aria-hidden="true">
    <img data-k="idle" class="on" alt="" src="${IMG.idle}"><img data-k="eyes" alt="" src="${IMG.eyes}">
    <img data-k="ok" alt="" src="${IMG.ok}"><img data-k="bad" alt="" src="${IMG.bad}">
  </div>
  <form id="igForm" novalidate>
    <div class="ig-field"><input id="igU" type="text" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="30" placeholder="اسم المستخدم" aria-label="اسم المستخدم"><i class="ig-bar"></i><span class="ig-ico">${ICON_USER}</span></div>
    <div class="ig-field"><input id="igPh" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="رقم الموبايل" aria-label="رقم الموبايل"><i class="ig-bar"></i><span class="ig-ico">${ICON_PHONE}</span></div>
    <button type="submit" class="ig-btn ig-primary" id="igGo" data-state="idle"><span class="ig-spin"></span><span id="igGoText">تسجيل الدخول</span></button>
    <div class="ig-or" id="igOr"><i></i><span>أو</span><i></i></div>
    <button type="button" class="ig-btn ig-google" id="igGg">
      <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
      <span class="ig-spin dark"></span><span>Sign in with Google</span></button>
    <button type="button" class="ig-btn ig-guest" id="igGuest"><span class="ig-gico">${ICON_USER}</span><span>دخول كضيف</span></button>
    <button type="button" class="ig-btn ig-logout" id="igLogout" hidden>تسجيل الخروج</button>
  </form>
  <p class="ig-note" id="igNote" aria-live="polite"></p>
</div>`;
const css = document.createElement('style'); css.textContent = `
#innoAuthGate{position:fixed;left:0;right:0;top:0;height:100vh;height:100dvh;z-index:9999;display:flex;justify-content:center;overflow:hidden;
  touch-action:none;overscroll-behavior:none;background:#000;color:#fff;direction:rtl;-webkit-text-size-adjust:100%;
  padding:max(10px,env(safe-area-inset-top)) 18px max(12px,env(safe-area-inset-bottom));
  font-family:var(--ar,'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif);line-height:1.4;--h:clamp(40px,6.4dvh,54px);--gap:clamp(6px,1.2dvh,11px)}
#innoAuthGate[hidden]{display:none}
#innoAuthGate *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.ig-wrap{position:relative;width:100%;max-width:430px;height:100%;display:flex;flex-direction:column;min-height:0}
.ig-art{position:relative;flex:1 1 0;min-height:60px;margin-bottom:var(--gap)}
.ig-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:center bottom;opacity:0;transition:opacity .14s ease;user-select:none;-webkit-user-drag:none;pointer-events:none}
.ig-art img.on{opacity:1}
.ig-art[data-state=idle] img.on,.ig-art[data-state=loading] img.on{animation:igfloat 3.8s ease-in-out infinite}
@keyframes igfloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
#innoAuthGate form{display:flex;flex-direction:column;gap:var(--gap);flex:none;margin:0}
.ig-field{display:flex;align-items:center;gap:12px;height:var(--h);padding:0 18px;border:1.5px solid #4c4c54;border-radius:999px;background:#0d0d10;transition:border-color .2s,box-shadow .2s}
.ig-field:focus-within{border-color:#2bbf70;box-shadow:0 0 0 3px rgba(43,191,112,.2)}
.ig-field input{flex:1;min-width:0;height:100%;border:0;outline:0;background:transparent;color:#fff;font:inherit;font-size:17px;text-align:right;touch-action:manipulation}
.ig-field input::placeholder{color:#8b8b94;direction:rtl}
.ig-field input#igPh{direction:ltr}
.ig-field input:disabled{opacity:.65}
.ig-bar{width:1.5px;height:55%;background:#6a6a72;flex:none}
.ig-ico{width:24px;height:24px;flex:none;display:grid;place-items:center}
.ig-ico svg{width:24px;height:24px;fill:#fff}
.ig-btn{width:100%;height:var(--h);border-radius:999px;font:inherit;font-size:clamp(16px,2.3dvh,19px);font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:10px;transition:background .3s,transform .12s,opacity .2s;touch-action:manipulation}
.ig-btn:active{transform:scale(.985)}.ig-btn:disabled{cursor:default;opacity:.7}.ig-btn[hidden]{display:none}
.ig-primary{border:0;background:#137a3a;color:#fff}.ig-primary:hover:not(:disabled){background:#17934a}
.ig-primary[data-state=bad]{background:#8f1519}.ig-primary[data-state=ok]{background:#0d4f31;opacity:1}
.ig-or{display:flex;align-items:center;gap:14px;color:#8b8b94;font-size:15px;line-height:1;margin:-1px 4px}
.ig-or[hidden]{display:none}.ig-or i{flex:1;height:1px;background:#3a3a41}
.ig-google{border:1.5px solid #d6d6dc;background:#fff;color:#111;direction:ltr;font-family:Roboto,'Segoe UI',system-ui,sans-serif;font-size:clamp(15px,2.2dvh,18px)}
.ig-google:hover:not(:disabled){background:#f0f0f3}.ig-google svg{width:24px;height:24px;flex:none}
.ig-guest{border:1.5px solid #4c4c54;background:transparent;color:#fff}.ig-guest:hover:not(:disabled){background:#15151a}
.ig-guest[hidden]{display:none}.ig-gico svg{width:22px;height:22px;fill:#fff;display:block}
.ig-logout{border:1.5px solid #7a2a2d;background:transparent;color:#ff9b9d}
.ig-note{flex:none;min-height:clamp(16px,2.6dvh,22px);margin:clamp(4px,.8dvh,8px) 4px 0;font-size:13.5px;text-align:center;color:#8b8b94;line-height:1.5}
.ig-note.err{color:#ff8f93}.ig-note.ok{color:#6fe3a2}.ig-note small{opacity:.7;direction:ltr;display:inline-block}
.ig-close{position:absolute;top:0;left:0;z-index:3;width:38px;height:38px;border-radius:50%;border:1.5px solid #4c4c54;background:#0d0d10;color:#fff;font-size:22px;line-height:1;cursor:pointer;display:grid;place-items:center}
.ig-close[hidden]{display:none}
.ig-spin{width:19px;height:19px;border-radius:50%;border:3px solid rgba(255,255,255,.35);border-top-color:#fff;animation:igsp .7s linear infinite;display:none}
.ig-spin.dark{border-color:rgba(0,0,0,.18);border-top-color:#333}
[data-busy=true]>.ig-spin{display:block}[data-busy=true]>.ig-gico{display:none}
@keyframes igsp{to{transform:rotate(360deg)}}
#innoAuthGate button:focus-visible{outline:3px solid #2bbf70;outline-offset:3px}
@media (prefers-reduced-motion:reduce){#innoAuthGate *{animation:none!important;transition:none!important}}
html.inno-guest-mode .member-only{opacity:.58;cursor:not-allowed!important}`;
document.head.append(css); document.body.append(overlay);

const $ = s => overlay.querySelector(s);
const art = $('#igArt'), imgs = [...overlay.querySelectorAll('.ig-art img')], note = $('#igNote'), form = $('#igForm');
const uEl = $('#igU'), phEl = $('#igPh'), goBtn = $('#igGo'), goText = $('#igGoText'), ggBtn = $('#igGg'), guestBtn = $('#igGuest');
const logoutBtn = $('#igLogout'), orEl = $('#igOr'), closeBtn = $('#igClose');
const IMG_OF = { idle: 'idle', loading: 'idle', eyes: 'eyes', ok: 'ok', bad: 'bad' };
let state = 'idle', busy = false, done = false;

function setNote(text = '', kind = '', code = '') {
  note.className = 'ig-note' + (kind ? ' ' + kind : '');
  note.textContent = text;
  if (code) { const s = document.createElement('small'); s.textContent = ' (' + code + ')'; note.append(s); }
}
function setState(s) {
  const changed = s !== state;
  state = s; art.dataset.state = s; goBtn.dataset.state = s;
  let active;
  imgs.forEach(i => { const on = i.dataset.k === IMG_OF[s]; i.classList.toggle('on', on); if (on) active = i; });
  if (!changed) return;
  if (active && active.animate && s !== 'idle' && s !== 'loading') active.animate([{ transform: 'scale(.95)' }, { transform: 'scale(1.025)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  if (s === 'bad' && art.animate) art.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 460, easing: 'ease-in-out' });
}
function setBusy(on, which) {
  busy = on;
  goBtn.dataset.busy = on && which === 'go'; ggBtn.dataset.busy = on && which === 'gg'; guestBtn.dataset.busy = on && which === 'guest';
  goBtn.disabled = ggBtn.disabled = guestBtn.disabled = logoutBtn.disabled = on || done;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const toast = msg => { if (window.INNO && window.INNO.toast) window.INNO.toast(msg); };

/* منع الزووم والسكرول وقت ظهور الشاشة + ضبط الحجم مع الكيبورد */
const vpMeta = document.querySelector('meta[name="viewport"]'), vpOrig = vpMeta ? vpMeta.content : '';
const vv = window.visualViewport;
function fit() { if (vv && !overlay.hidden) { overlay.style.top = vv.offsetTop + 'px'; overlay.style.height = vv.height + 'px'; } }
if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
overlay.addEventListener('gesturestart', e => e.preventDefault());
overlay.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
overlay.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
function showGate() {
  overlay.hidden = false;
  if (vpMeta) vpMeta.content = vpOrig + ', maximum-scale=1, user-scalable=no';
  fit();
}
function hideGate() {
  overlay.hidden = true;
  if (vpMeta) vpMeta.content = vpOrig;
  overlay.style.top = ''; overlay.style.height = '';
}
function canClose() { return choiceResolved || guestFlag() || !!auth.currentUser; }

/* ---------- حالة الدخول ---------- */
function updateAccountLabel(u) {
  const el = document.getElementById('accountAction');
  if (!el) return;
  const label = isMember(u) ? ('حسابي' + (u.displayName ? ' · ' + u.displayName : '')) : 'تسجيل الدخول / حسابي';
  /* الزر جواه أيقونة SVG ونص data-i؛ بنغير النص بس عشان الأيقونة ما تتمسحش */
  const span = el.querySelector('span[data-i]') || el.querySelector('span');
  if (span) { span.textContent = label; return; }
  if (!el.querySelector('svg')) el.textContent = label;
}
function setMode(u) {
  const member = isMember(u);
  root.classList.toggle('inno-guest-mode', !member);
  root.dataset.innoAuth = member ? 'member' : 'guest';
  window.INNO_AUTH = { user: u, isMember: member, isGuest: !member };
  updateAccountLabel(u);
  window.dispatchEvent(new CustomEvent('inno-auth-changed', { detail: window.INNO_AUTH }));
}
function resetForm() {
  done = false; busy = false; flowBusy = false;
  [uEl, phEl].forEach(i => { i.disabled = false; });
  phEl.value = ''; uEl.value = '';
  orEl.hidden = ggBtn.hidden = guestBtn.hidden = false; logoutBtn.hidden = true; goBtn.hidden = false; goText.textContent = 'تسجيل الدخول';
  setBusy(false); setState('idle'); setNote();
  closeBtn.hidden = !canClose();
}
async function success(user, dbOk) {
  done = true; setBusy(false);
  [uEl, phEl].forEach(i => { i.disabled = true; });
  goBtn.disabled = ggBtn.disabled = guestBtn.disabled = true;
  setState('ok');
  dbOk ? setNote('تم تسجيل الدخول بنجاح', 'ok') : setNote('تم الدخول، لكن تعذّر حفظ البيانات في قاعدة البيانات', 'err');
  await wait(dbOk ? 1300 : 2600);
  choiceResolved = true; flowBusy = false; setGuestFlag(false); setMode(user); hideGate(); resetForm();
}
function fail(err, msg) {
  flowBusy = false; setBusy(false); setState('bad');
  setNote(msg || errMsg(err), 'err', err && err.code ? err.code : '');
}
function openLogin() { resetForm(); showGate(); }

/* ---------- رقم الموبايل المصري ---------- */
const PHONE_MSG = 'رقم الموبايل لازم يكون مصري: 11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015 (أو 12 رقم بكود 20)';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
function phoneInfo(raw) {
  let d = raw.replace(/[٠-٩]/g, c => AR_DIGITS.indexOf(c)).replace(/[\s\-().]/g, '').replace(/^\+/, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (!d) return { empty: true };
  let local = null;
  if (/^201[0125]\d{8}$/.test(d)) local = '0' + d.slice(2);
  else if (/^01[0125]\d{8}$/.test(d)) local = d;
  else if (/^1[0125]\d{8}$/.test(d)) local = '0' + d;
  if (local) return { ok: true, local };
  const need = d.startsWith('20') ? 12 : d.startsWith('1') ? 10 : 11;
  return { ok: false, full: /\D/.test(d) || d.length >= need };
}

/* ---------- تفاعل الكاركترين مع الحقول ---------- */
form.addEventListener('focusin', e => {
  if (busy || done) return;
  if (e.target === phEl) {
    const i = phoneInfo(phEl.value);
    if (i.ok) { setState('ok'); setNote('رقم الموبايل تمام', 'ok'); }
    else if (i.full) { setState('bad'); setNote(PHONE_MSG, 'err'); }
    else { setState('eyes'); setNote(); }
  } else if (state === 'eyes' || state === 'bad' || state === 'ok') { setState('idle'); setNote(); }
});
form.addEventListener('focusout', e => {
  if (busy || done || e.target !== phEl) return;
  const i = phoneInfo(phEl.value);
  if (i.empty || i.ok) { setState('idle'); if (i.ok) setNote(); }
  else { setState('bad'); setNote(PHONE_MSG, 'err'); }
});
form.addEventListener('input', e => {
  if (busy || done) return;
  if (e.target === phEl) {
    const i = phoneInfo(phEl.value);
    if (i.ok) { setState('ok'); setNote('رقم الموبايل تمام', 'ok'); }
    else if (i.full) { setState('bad'); setNote(PHONE_MSG, 'err'); }
    else { setState('eyes'); setNote(); }
  } else { if (state === 'bad') setState('idle'); setNote(); }
});
uEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); phEl.focus(); } });

/* ---------- أدوات ---------- */
function usernameToEmail(name) {
  const k = name.trim().replace(/\s+/g, ' ').toLowerCase();
  const plain = /^[a-z0-9._-]+$/.test(k) && !/^\.|\.$|\.\./.test(k);
  const local = plain ? k : 'u' + [...new TextEncoder().encode(k)].map(b => b.toString(16).padStart(2, '0')).join('');
  return local.length <= 64 ? local + '@users.innocode.app' : null;
}
function errMsg(e) {
  switch (e && e.code) {
    case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/invalid-login-credentials': return 'اسم المستخدم ده مسجّل برقم موبايل تاني';
    case 'auth/too-many-requests': return 'محاولات كتير، جرّب بعد شوية';
    case 'auth/network-request-failed': return 'مفيش اتصال بالإنترنت';
    case 'auth/operation-not-allowed': return 'طريقة الدخول دي مش مفعّلة في Firebase (Authentication ← Sign-in method)';
    case 'auth/unauthorized-domain': return 'دومين الموقع مش مضاف في Firebase (Authentication ← Settings ← Authorized domains)';
    case 'auth/user-disabled': return 'الحساب ده موقوف';
    case 'auth/popup-blocked': return 'المتصفح منع نافذة جوجل، اسمح بالنوافذ المنبثقة';
    case 'auth/popup-closed-by-user': case 'auth/cancelled-popup-request': return 'اتقفلت نافذة جوجل قبل ما الدخول يخلّص، جرّب تاني';
    case 'auth/account-exists-with-different-credential': return 'الإيميل ده مسجّل بطريقة دخول تانية';
    case 'auth/web-storage-unsupported': case 'auth/operation-not-supported-in-this-environment': return 'المتصفح ده مش بيدعم الدخول، افتح الموقع من Chrome أو Safari';
  }
  return 'حصلت مشكلة، جرّب مرة تانية';
}
/* حفظ بيانات العميل في customers/{uid} من غير ما نمسح اسم/تليفون موجودين */
async function saveCustomer(user, extra, isNew) {
  try {
    const data = {
      uid: user.uid, name: extra.name || user.displayName || '',
      email: extra.email !== undefined ? extra.email : (user.email || ''),
      authType: extra.authType, updatedAt: serverTimestamp(), lastSeenAt: serverTimestamp()
    };
    if (extra.phone) data.phone = extra.phone;
    if (isNew) data.createdAt = serverTimestamp();
    await setDoc(doc(db, 'customers', user.uid), data, { merge: true });
    return true;
  } catch (err) { console.error('[InnoCode auth] could not save customer:', err); return false; }
}

/* ---------- تسجيل الدخول: اسم المستخدم + رقم الموبايل ---------- */
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy || done) return;
  const info = phoneInfo(phEl.value);
  const username = uEl.value.trim().replace(/\s+/g, ' ');
  setNote();
  if (!username) { setState('bad'); return setNote('اكتب اسم المستخدم', 'err'); }
  const email = usernameToEmail(username);
  if (!email) { setState('bad'); return setNote('اسم المستخدم طويل جداً', 'err'); }
  if (!info.ok) { setState('bad'); return setNote(info.empty ? 'اكتب رقم الموبايل' : PHONE_MSG, 'err'); }

  flowBusy = true; setBusy(true, 'go'); setState('loading');
  const minDelay = wait(700);
  try {
    let cred, isNew = false;
    /* بنجرّب الدخول الأول: العميل الراجع بيدخل بطلب واحد ناجح من غير أي خطأ في الكونسول،
       والعميل الجديد بس هو اللي بيتعمل له حساب. (قبل كده كان العكس، فكل عميل قديم
       كان بيطلع له طلب مرفوض EMAIL_EXISTS في الكونسول كل مرة.) */
    try {
      cred = await signInWithEmailAndPassword(auth, email, info.local);
    } catch (err) {
      if (!['auth/user-not-found', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(err.code)) throw err;
      try {
        cred = await createUserWithEmailAndPassword(auth, email, info.local); isNew = true;     // رقم الموبايل هو مفتاح الدخول
        try { await updateProfile(cred.user, { displayName: username }); } catch (_) {}
      } catch (err2) {
        /* الاسم موجود بالفعل برقم تاني: نرجّع نفس رسالة «مسجّل برقم موبايل تاني» بدل خطأ Firebase الخام */
        if (err2.code === 'auth/email-already-in-use') { const e3 = new Error('phone mismatch'); e3.code = 'auth/invalid-credential'; throw e3; }
        throw err2;
      }
    }
    const ok = await saveCustomer(cred.user, { name: username, phone: info.local, email: '', authType: 'password' }, isNew);
    await minDelay; await success(cred.user, ok);
  } catch (err) { console.error('[InnoCode auth]', err); await minDelay; fail(err); }
});

/* ---------- Sign in with Google ---------- */
async function finishGoogle(cred) {
  const info = phoneInfo(phEl.value), ai = getAdditionalUserInfo(cred);
  return saveCustomer(cred.user, { name: cred.user.displayName || '', email: cred.user.email || '', phone: info.ok ? info.local : '', authType: 'google' }, !!(ai && ai.isNewUser));
}
/* جوجل: النافذة المنبثقة (popup) هي المسار الأساسي على كل المتصفحات، والتحويل
   الكامل (redirect) بس على iOS المثبّت على الشاشة.
   السبب: في التحويل، Firebase بيرجّع نتيجة الدخول عن طريق iframe من دومين
   firebaseapp.com، والـ iframe ده طرف تالت جوه صفحتنا. Chrome بيعزل تخزين
   الطرف التالت (Third-party storage partitioning، من Chrome 115)، فالـ iframe
   مش بيشوف الحدث اللي صفحة /__/auth/handler كتبته وهي مفتوحة لوحدها،
   وgetRedirectResult بيرجع null من غير أي خطأ. النافذة المنبثقة مش معتمدة على
   التخزين ده: الصفحة بتوصّل الحدث للـ iframe مباشرة (postMessage). */
const isStandalone = () => {
  try { return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (_) { return false; }
};
const preferRedirect = () => isStandalone() && /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent || '');
/* علامة في sessionStorage إن فيه تحويل جوجل راجع. لو رجع من غير مستخدم، بنقول
   للمستخدم بدل ما شاشة الدخول تظهر من غير أي رسالة. */
const REDIRECT_FLAG = 'inno-google-redirect';
const markRedirect = on => { try { on ? sessionStorage.setItem(REDIRECT_FLAG, '1') : sessionStorage.removeItem(REDIRECT_FLAG); } catch (_) {} };
const redirectPending = () => { try { return sessionStorage.getItem(REDIRECT_FLAG) === '1'; } catch (_) { return false; } };

ggBtn.addEventListener('click', () => {
  if (busy || done) return;
  setNote();
  if (location.protocol === 'file:') return fail(null, 'افتح الموقع من رابط https أو localhost، مش من الملف مباشرة');
  if (/FBAN|FBAV|Instagram|Line\/|Snapchat|; wv\)|GSA\//i.test(navigator.userAgent)) return fail(null, 'جوجل بيمنع الدخول من المتصفح الداخلي للتطبيقات. افتح الرابط من Chrome أو Safari');
  flowBusy = true; setBusy(true, 'gg'); setState('loading');
  if (preferRedirect()) {
    markRedirect(true);
    signInWithRedirect(auth, provider).catch(err => { markRedirect(false); console.error('[InnoCode google]', err); fail(err); });
    return;
  }
  const t0 = Date.now();
  // لازم signInWithPopup يتنادى مباشرة من الضغطة (من غير await قبله) عشان المتصفح ما يمنعش النافذة
  signInWithPopup(auth, provider).then(async cred => {
    const ok = await finishGoogle(cred); await success(cred.user, ok);
  }).catch(err => {
    const instant = Date.now() - t0 < 1500;
    /* لو المتصفح منع النافذة: بنقول للمستخدم يسمح بها. مش بنحوّل للـ redirect
       لأنه مش بيرجّع نتيجة على Chrome (شوف الملاحظة فوق). */
    if (err.code === 'auth/popup-blocked' || (err.code === 'auth/popup-closed-by-user' && instant)) {
      console.error('[InnoCode google]', err);
      return fail(err, 'المتصفح منع نافذة جوجل. اسمح بالنوافذ المنبثقة للموقع وجرّب تاني');
    }
    console.error('[InnoCode google]', err); fail(err);
  });
});
getRedirectResult(auth).then(async r => {
  if (r && r.user) { markRedirect(false); flowBusy = true; showGate(); setBusy(true, 'gg'); setState('loading'); const ok = await finishGoogle(r); await success(r.user, ok); return; }
  /* رجعنا من تحويل جوجل من غير نتيجة: Firebase مالقاش حدث الدخول في الـ iframe
     (تخزين الطرف التالت معزول)، فبدل شاشة دخول فاضية من غير رسالة، بنقول للمستخدم. */
  if (!r && !auth.currentUser && redirectPending() && !flowBusy) {
    markRedirect(false); resetForm(); showGate();
    setNote('الدخول بجوجل ماتمّش في المتصفح ده. جرّب تاني، ولو فضلت المشكلة افتح الموقع من Chrome.', 'err');
  }
}).catch(err => {
  /* مش بنفتح شاشة الدخول هنا إلا لو فعلاً مفيش مستخدم ومفيش ضيف،
     عشان العضو اللي راجع ما يشوفش شاشة دخول طايرة وهو مسجّل. */
  markRedirect(false);
  console.error('[InnoCode google redirect]', err);
  if (authKnown && !auth.currentUser && !guestFlag()) { showGate(); fail(err); }
});

/* ---------- دخول كضيف: من غير ما يسجّل أي حاجة ---------- */
guestBtn.addEventListener('click', () => {
  if (busy || done) return;
  choiceResolved = true; setGuestFlag(true); setMode(auth.currentUser); hideGate(); resetForm();
  if (!auth.currentUser) signInAnonymously(auth).catch(err => console.warn('[InnoCode guest] anonymous sign-in skipped:', err.code));  // للتتبع بس، لو فشل الضيف يكمّل عادي
});
closeBtn.addEventListener('click', () => { if (canClose()) { hideGate(); resetForm(); } });
logoutBtn.addEventListener('click', () => {
  if (busy) return;
  setGuestFlag(false); choiceResolved = false; hideGate();
  signOut(auth).finally(() => { resetForm(); showGate(); });
});

onAuthStateChanged(auth, u => {
  authKnown = true;
  if (flowBusy) return;                       // الأنيميشن بيقفل البوابة بنفسه
  if (u) { choiceResolved = true; markRedirect(false); if (!u.isAnonymous) setGuestFlag(false); setMode(u); hideGate(); }
  else if (guestFlag()) {
    choiceResolved = true; setMode(null); hideGate();
    if (!retriedAnon) { retriedAnon = true; signInAnonymously(auth).catch(() => {}); }
  } else { setMode(null); if (!choiceResolved) { resetForm(); showGate(); } }
});

/* الضيف يتصفح بس: يتمنع من الشات والسلة والاختيار وإتمام الطلب (من غير ما نطلّع له شاشة تسجيل) */
const protectedSelector = '[data-id], [data-rm], [data-talk], #checkout, #openChat, #chatForm, .add, #cartBtn';
const GUEST_MSG = 'الميزة دي للأعضاء بس. سجّل دخولك من «حسابي»';
document.addEventListener('click', e => {
  const target = e.target.closest(protectedSelector);
  if (!target || e.target.closest('#innoAuthGate')) return;
  if (!isMember(auth.currentUser)) { e.preventDefault(); e.stopImmediatePropagation(); toast(GUEST_MSG); }
}, true);
document.addEventListener('submit', e => {
  if (e.target.matches('#chatForm') && !isMember(auth.currentUser)) { e.preventDefault(); e.stopImmediatePropagation(); toast(GUEST_MSG); }
}, true);
document.getElementById('accountAction')?.addEventListener('click', () => {
  /* زر «حسابي» في القائمة بيفتح صفحة account.html نفسها، عشان يبقى في واجهة حساب واحدة بس.
     شاشة الحساب القديمة اللي كانت بتفتح فوق الصفحة اتشالت خلاص. */
  if (/\/account\.html$/.test(location.pathname)) { if (!isMember(auth.currentUser)) openLogin(); return; }
  location.href = 'account.html';
});
/* ---------- واجهة برمجية لصفحة «حسابي» (account.html) ---------- */
/* الصفحة بتنادي الدول دي من window.InnoCodeAuth؛ كل واحدة بترجع نتيجة واضحة،
   ولو حصل خطأ بترجع رسالة بدل ما الصفحة تفضل مستنية للأبد. */
async function getMyProfile() {
  const u = auth.currentUser;
  if (!isMember(u)) return { error: true, msg: 'مش مسجّل دخول.' };
  const kind = authKind(u);
  const base = { name: u.displayName || '', phone: '', email: kind === 'google' ? (u.email || '') : '', kind, createdAt: null };
  try {
    const snap = await getDoc(doc(db, 'customers', u.uid));
    if (!snap.exists()) return base;
    const d = snap.data() || {};
    return {
      name: d.name || base.name,
      phone: d.phone || '',
      email: d.email || base.email,
      kind: d.authType === 'google' ? 'google' : kind,
      createdAt: d.createdAt || null
    };
  } catch (err) {
    console.warn('[InnoCode auth] profile read failed:', err);
    return { ...base, error: true, msg: 'تعذّر تحميل بياناتك من قاعدة البيانات. جرّب تحديث الصفحة بعد شوية.' };
  }
}

async function getMyOrders() {
  const u = auth.currentUser;
  if (!isMember(u)) return [];
  const snap = await getDocs(query(collection(db, 'orders'), where('uid', '==', u.uid), limit(50)));
  const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const ms = v => (v && typeof v.toMillis === 'function') ? v.toMillis() : 0;
  rows.sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  return rows;
}

async function saveMyPhone(raw) {
  const u = auth.currentUser;
  if (!isMember(u)) return { ok: false, msg: 'مش مسجّل دخول.' };
  const info = phoneInfo(String(raw || ''));
  if (!info.ok) return { ok: false, msg: info.empty ? 'اكتب رقم الموبايل' : PHONE_MSG };
  const ok = await saveCustomer(u, {
    name: u.displayName || '', phone: info.local,
    email: authKind(u) === 'google' ? (u.email || '') : '', authType: authKind(u)
  }, false);
  return ok ? { ok: true, phone: info.local } : { ok: false, msg: 'تعذّر الحفظ، جرّب تاني.' };
}

async function logout() {
  /* choiceResolved = true عشان البوابة ما تتفتحش لوحدها ورا الخروج، وتقدر تتقفل لو اتفتحت */
  setGuestFlag(false); choiceResolved = true; hideGate();
  try { await signOut(auth); } catch (err) { console.warn('[InnoCode auth] sign-out failed:', err); }
}

window.InnoCodeAuth = {
  auth, getUser: () => auth.currentUser, isMember: () => isMember(auth.currentUser),
  requireMember: () => { if (isMember(auth.currentUser)) return true; toast(GUEST_MSG); return false; },
  signOut: () => signOut(auth),
  openLogin, logout, getMyProfile, getMyOrders, saveMyPhone
};
