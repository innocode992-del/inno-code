/* InnoCode — shared shell: i18n, menu, chat, page transitions, 3D code-glyph background */
(() => {
const $ = (s, r = document) => r.querySelector(s), root = document.documentElement;
const U = {
ar:{skip:'تخطي',m_home:'الرئيسية',m_support:'الدعم المباشر',install:'تثبيت التطبيق',hint:'من قائمة المتصفح اختر "إضافة إلى الشاشة الرئيسية".',
 h1:'حلول رقمية متكاملة لنمو شركتك',h1p:'اختر القسم الذي يناسب مشروعك',
 l1:'برمجة',l2:'مونتاج',l3:'إعلانات',l4:'آي شوب',n1:'تطوير المواقع والتطبيقات',n2:'المونتاج والجرافيك',n3:'التسويق الرقمي',n4:'آي شوب: كل منتجاتنا',
 u_team:'دعم InnoCode',u_ph:'اكتب رسالتك…',u_send:'إرسال',u_hi:'أهلًا بك في InnoCode. كيف نساعدك؟',u_re:'وصلتنا رسالتك، وسيرد عليك أحد أعضاء الفريق قريبًا.',
 back:'الرئيسية',cart:'السلة',total:'الإجمالي (يبدأ من)',add:'أضف إلى السلة',added:'تمت الإضافة',rm:'حذف',empty:'السلة فارغة. اختر عرضًا لإضافته.',checkout:'إتمام الطلب',sent:'تم استلام طلبك، وسنتواصل معك قريبًا.',cur:'جنيه',talk:'كلّم المدير',
 w1:'مجسّمات ثلاثية الأبعاد',w2:'بنية قابلة للتوسع (هدف توافر 99.9%)',w3:'حركة سلسة بلا تأخير',note:'الأسعار تقديرية لمشاريع بنطاق كبير وتختلف حسب الفروع والمستخدمين والتكاملات.'},
en:{skip:'Skip',m_home:'Home',m_support:'Live support',install:'Install app',hint:'In your browser menu, choose "Add to Home Screen".',
 h1:'Complete digital solutions for your growth',h1p:'Pick the service that fits your project',
 l1:'Develop',l2:'Create',l3:'Market',l4:'iShop',n1:'Web & App Development',n2:'Video Editing & Graphic Design',n3:'Digital Marketing',n4:'iShop: all our products',
 u_team:'InnoCode Support',u_ph:'Type your message…',u_send:'Send',u_hi:'Welcome to InnoCode. How can we help?',u_re:'We received your message. A team member will reply shortly.',
 back:'Home',cart:'Cart',total:'Total (starting from)',add:'Add to cart',added:'Added',rm:'Remove',empty:'Your cart is empty. Pick an offer to add.',checkout:'Place order',sent:'Order received. We will contact you shortly.',cur:'EGP',talk:'Talk to the CEO',
 w1:'3D models',w2:'Scalable architecture (99.9% availability target)',w3:'Fluid, zero-lag motion',note:'Prices are estimates for large-scale projects and vary with branches, users and integrations.'}};
let lang = 'ar'; try { lang = localStorage.getItem('inno-lang') || 'ar'; } catch (e) {}
const subs = [];
const I = window.INNO = { U, $, t: k => U[lang][k] ?? k, get lang() { return lang; }, onLang: f => { subs.push(f); f(); },
  fmt: n => n.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US') };

/* ---------- inject shell ---------- */
const MARK = '<polygon points="4,92 49,4 94,92" fill="#e9e9ee"/><polygon points="56,4 146,4 101,92" fill="#8c8d96"/><polygon points="101,100 146,188 56,188" fill="#c4c5cc"/><polygon points="4,100 94,100 49,188" fill="#aeafb7"/>';
document.body.insertAdjacentHTML('afterbegin', `
<canvas class="bg" id="bg" aria-hidden="true"></canvas>
<div id="curtain" aria-hidden="true"><svg viewBox="0 0 150 192">${MARK}</svg></div>
<button class="burger glass" id="burger" aria-label="Menu" aria-expanded="false" aria-controls="panel"><i></i><i></i><i></i></button>
<div class="scrim" id="scrim"></div>
<aside class="panel glass" id="panel" aria-label="Menu">
 <a href="index.html" data-i="m_home"></a>
 <a href="service.html?s=web" data-i="l1"></a><a href="service.html?s=media" data-i="l2"></a>
 <a href="service.html?s=marketing" data-i="l3"></a><a href="service.html?s=shop" data-i="l4"></a><hr>
 <button class="lnk" type="button" id="openChat" data-i="m_support"></button>
 <button class="lnk" type="button" id="accountAction">تسجيل الدخول / الحساب</button>
 <div class="seg" role="group" aria-label="Language"><button type="button" data-l="ar">العربية</button><button type="button" data-l="en">English</button></div>
 <button class="cta" id="install" type="button"><span data-i="install"></span><b class="spin"></b></button>
</aside>
<section class="modal glass" id="chatBox" role="dialog" aria-modal="true" aria-labelledby="chatT">
 <header><span id="chatT" data-i="u_team"></span><button type="button" id="closeChat" aria-label="Close">×</button></header>
 <div class="msgs" id="msgs" aria-live="polite"></div>
 <form id="chatForm" autocomplete="off"><input id="chatIn" data-ph="u_ph" aria-label="Message"><button class="cta" type="submit" data-i="u_send"></button></form>
</section>
<div class="toast" id="toast" role="status"></div>`);

function apply() {
  root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i]').forEach(e => e.textContent = I.t(e.dataset.i));
  document.querySelectorAll('[data-ph]').forEach(e => e.placeholder = I.t(e.dataset.ph));
  document.querySelectorAll('[data-n]').forEach(e => e.setAttribute('aria-label', I.t(e.dataset.n)));
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
  subs.forEach(f => f());
}
I.toast = m => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3500); };

/* ---------- menu, language, install ---------- */
const menu = on => { root.classList.toggle('menu', on); $('#burger').setAttribute('aria-expanded', on); };
const chat = on => { root.classList.toggle('chat', on); if (on) { menu(false); setTimeout(() => $('#chatIn').focus(), 350); } };
$('#burger').onclick = () => menu(!root.classList.contains('menu'));
$('#scrim').onclick = () => { menu(false); chat(false); };
$('#openChat').onclick = () => chat(true);
$('#closeChat').onclick = () => chat(false);
addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); chat(false); } });
$('.seg').onclick = e => {
  const b = e.target.closest('[data-l]'); if (!b) return;
  lang = b.dataset.l; try { localStorage.setItem('inno-lang', lang); } catch (x) {}
  $('#msgs').innerHTML = ''; say(I.t('u_hi')); apply();
};
let dp = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); dp = e; });
$('#install').onclick = async () => {
  if (dp) { const b = $('#install'); b.classList.add('busy'); dp.prompt(); await dp.userChoice.catch(() => {}); dp = null; b.classList.remove('busy'); }
  else I.toast(I.t('hint'));
};
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- smooth page transitions (curtain + loading state) ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || u.protocol === 'mailto:') return;
  e.preventDefault(); menu(false);
  if (u.pathname === location.pathname && u.search === location.search) return;
  a.classList.add('loading'); root.classList.add('leaving');
  setTimeout(() => { location.href = u.href; }, 430);
});
addEventListener('pageshow', () => { root.classList.remove('leaving'); document.querySelectorAll('.loading').forEach(x => x.classList.remove('loading')); });

/* ---------- chat (جاهز للربط بالباك إند) ---------- */
function say(text, me) {
  const m = document.createElement('div'); m.className = 'm' + (me ? ' me' : ''); m.textContent = text;
  $('#msgs').append(m); $('#msgs').scrollTop = 1e6; return m;
}
async function sendMessage(text) {
  // TODO: استبدل السطرين دول بـ fetch('/api/chat', {method:'POST', body: JSON.stringify({text})}) أو WebSocket
  await new Promise(r => setTimeout(r, 1100));
  return I.t('u_re');
}
$('#chatForm').onsubmit = async e => {
  e.preventDefault();
  const v = $('#chatIn').value.trim(); if (!v) return;
  $('#chatIn').value = ''; say(v, true);
  const ty = document.createElement('div'); ty.className = 'm ty'; ty.innerHTML = '<i></i><i></i><i></i>';
  $('#msgs').append(ty); $('#msgs').scrollTop = 1e6;
  let r; try { r = await sendMessage(v); } catch (x) { r = '⚠'; }
  ty.remove(); say(r);
};

/* ---------- 3D code glyphs (shared by background and product models) ---------- */
const ring = (dir) => { const o = [], n = []; for (let a = -60; a <= 60; a += 20) { const r = a * Math.PI / 180;
  o.push([.5 - .55 * Math.cos(r), .5 + .5 * Math.sin(r)]); n.unshift([.5 - .38 * Math.cos(r), .5 + .5 * Math.sin(r) * .93]); }
  return [...o, ...n].map(p => dir ? [1 - p[0] - .1, p[1]] : p); };
const GP = [
  [[.75,1],[.5,1],[0,.5],[.5,0],[.75,0],[.25,.5]], [[0,1],[.25,1],[.75,.5],[.25,0],[0,0],[.5,.5]],
  [[.45,1],[.7,1],[.25,0],[0,0]], [[0,1],[.5,1],[.5,.85],[.2,.85],[.2,.15],[.5,.15],[.5,0],[0,0]],
  [[.5,1],[0,1],[0,.85],[.3,.85],[.3,.15],[0,.15],[0,0],[.5,0]], ring(0), ring(1), [[0,0],[.6,0],[.6,.15],[0,.15]]];
I.glyph = (i, depth = .2) => {
  const s = new THREE.Shape(); GP[i % GP.length].forEach((p, k) => k ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: .045, bevelSize: .04, bevelSegments: 3 });
  g.center(); return g;
};

function background() {
  if (!window.THREE) return;
  const cv = $('#bg');
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); }
  catch (error) {
    console.warn('[InnoCode] 3D background disabled; navigation remains active:', error);
    if (cv) cv.hidden = true;
    return;
  }
  R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const S = new THREE.Scene(); S.fog = new THREE.Fog(0x09090b, 9, 22);
  const cam = new THREE.PerspectiveCamera(45, 1, .1, 40); cam.position.z = 9;
  S.add(new THREE.AmbientLight(0xffffff, .5));
  const key = new THREE.DirectionalLight(0xfff1d6, 1.3); key.position.set(4, 5, 6); S.add(key);
  const rim = new THREE.PointLight(0x9db8ff, 1.5, 30); rim.position.set(-6, -3, 4); S.add(rim);
  const mats = [0x777b82, 0x999da4, 0xb8bbc1, 0x5e6269, 0xd0d2d6].map(c => new THREE.MeshStandardMaterial({ color: c, metalness: .35, roughness: .3 }));
  const rnd = (a, b) => a + Math.random() * (b - a), narrow = innerWidth < 700, items = [];
  for (let i = 0; i < (narrow ? 10 : 18); i++) {
    const m = new THREE.Mesh(I.glyph(i), mats[i % 5]);
    m.scale.setScalar(rnd(.8, 1.7) * (narrow ? .75 : 1));
    m.position.set(rnd(-1, 1) * (narrow ? 4 : 9), rnd(-5, 5), rnd(-8, 0));
    m.rotation.set(rnd(-.8, .8), rnd(-.8, .8), rnd(-.5, .5));
    m.userData = { v: [rnd(-.004, .004), rnd(-.005, .005)], ph: rnd(0, 6), y: m.position.y };
    S.add(m); items.push(m);
  }
  let px = 0, py = 0;
  addEventListener('pointermove', e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; });
  const size = () => { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', size); size();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function loop(ms) {
    if (!still) requestAnimationFrame(loop);
    if (document.hidden) return;
    items.forEach(m => { m.rotation.x += m.userData.v[0]; m.rotation.y += m.userData.v[1]; m.position.y = m.userData.y + Math.sin(ms * .0006 + m.userData.ph) * .35; });
    cam.position.x += (px * 1.6 - cam.position.x) * .04;
    cam.position.y += (-py * 1.0 - scrollY * .004 - cam.position.y) * .04;
    cam.lookAt(0, 0, 0); R.render(S, cam);
  })(0);
}

apply(); say(I.t('u_hi'));
if (window.THREE) background();
})();
