/* InnoCode — shared shell: i18n, menu, chat, page transitions, 3D code-glyph background */
(() => {
const $ = (s, r = document) => r.querySelector(s), root = document.documentElement;
const U = {
ar:{skip:'تخطي',m_home:'رئيسي',m_site:'موقعك',m_games:'ألعاب',m_ads:'إعلانات',m_shop:'E-Shop',m_ai:'إينو الذكاء الاصطناعي',m_account:'حسابي',inst_t:'ثبّت تطبيق InnoCode',inst_s:'أسرع وأجمل، على شاشتك الرئيسية بدون متصفح',inst_ok:'تم تثبيت التطبيق بنجاح',
 h1:'حلول رقمية متكاملة لنمو شركتك',h1p:'اختر القسم الذي يناسب مشروعك',
 l1:'موقعك',l2:'ألعاب',l3:'إعلانات',l4:'E-Shop',n1:'موقعك: 25 فكرة لموقعك',n2:'ألعاب تفاعلية',n3:'الإعلانات والتسويق',n4:'E-Shop: أفكار مواقع جاهزة',
 u_team:'دعم InnoCode',u_ph:'اكتب رسالتك…',u_send:'إرسال',u_hi:'أهلًا بك في InnoCode. كيف نساعدك؟',u_re:'وصلتنا رسالتك، وسيرد عليك أحد أعضاء الفريق قريبًا.',
 back:'الرئيسية',cart:'السلة',total:'الإجمالي (يبدأ من)',add:'أضف إلى السلة',added:'تمت الإضافة',rm:'حذف',empty:'السلة فارغة. اختر عرضًا لإضافته.',checkout:'إتمام الطلب',sent:'تم استلام طلبك، وسنتواصل معك قريبًا.',cur:'جنيه',talk:'اطلب عرض سعر',
 w1:'مجسّمات ثلاثية الأبعاد',w2:'بنية قابلة للتوسع (هدف توافر 99.9%)',w3:'حركة سلسة بلا تأخير',note:'الأسعار تقديرية لمشاريع بنطاق كبير وتختلف حسب الفروع والمستخدمين والتكاملات.'},
en:{skip:'Skip',m_home:'Home',m_site:'Your Website',m_games:'Games',m_ads:'Ads',m_shop:'E-Shop',m_ai:'Inno AI',m_account:'My Account',inst_t:'Install the InnoCode app',inst_s:'Faster and sleeker, on your home screen with no browser',inst_ok:'App installed successfully',
 h1:'Complete digital solutions for your growth',h1p:'Pick the service that fits your project',
 l1:'Your Website',l2:'Games',l3:'Ads',l4:'E-Shop',n1:'Your Website: 25 ideas',n2:'Interactive games',n3:'Ads & Marketing',n4:'E-Shop: ready-made site ideas',
 u_team:'InnoCode Support',u_ph:'Type your message…',u_send:'Send',u_hi:'Welcome to InnoCode. How can we help?',u_re:'We received your message. A team member will reply shortly.',
 back:'Home',cart:'Cart',total:'Total (starting from)',add:'Add to cart',added:'Added',rm:'Remove',empty:'Your cart is empty. Pick an offer to add.',checkout:'Place order',sent:'Order received. We will contact you shortly.',cur:'EGP',talk:'Request a quote',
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
 <div class="panel-head">
  <a class="panel-brand" href="index.html" aria-label="InnoCode"><span class="mini-mark">◢</span> innoCode</a>
  <button class="panel-close" id="closeMenu" type="button" aria-label="Close menu">×</button>
 </div>
 <div class="seg" role="group" aria-label="Language"><button type="button" data-l="ar">العربية</button><button type="button" data-l="en">English</button></div>
 <nav class="panel-nav" aria-label="Main navigation">
  <a class="menu-link" href="index.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></svg><span data-i="m_home"></span></a>
  <a class="menu-link" href="service.html?s=web"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg><span data-i="m_site"></span></a>
  <a class="menu-link" href="service.html?s=games"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9h12a4 4 0 0 1 3.8 5.2l-1 3A2 2 0 0 1 17 18l-2-2H9l-2 2a2 2 0 0 1-3.8-.8l-1-3A4 4 0 0 1 6 9Z"/><path d="M8 11v4M6 13h4M16 12h.01M18 14h.01"/></svg><span data-i="m_games"></span></a>
  <a class="menu-link" href="service.html?s=marketing"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11v2a1 1 0 0 0 1 1h2l9 4V6l-9 4H4a1 1 0 0 0-1 1Z"/><path d="M18 9a4 4 0 0 1 0 6M6 14l1 5h3l-2-4"/></svg><span data-i="m_ads"></span></a>
  <a class="menu-link" href="service.html?s=shop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg><span data-i="m_shop"></span></a>
 </nav>
 <hr>
 <button class="menu-link menu-action" type="button" id="openChat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 1.7 6.3L20 10l-6.3 1.7L12 18l-1.7-6.3L4 10l6.3-1.7L12 2Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></svg><span data-i="m_ai"></span></button>
 <button class="menu-link menu-action" type="button" id="accountAction"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/><circle cx="12" cy="12" r="10"/></svg><span data-i="m_account"></span></button>
 <button class="install" id="install" type="button" hidden>
  <span class="ins-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14"/></svg></span>
  <span class="ins-txt"><b data-i="inst_t"></b><small data-i="inst_s"></small></span>
  <b class="spin"></b>
 </button>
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
/* المفضلة: بتتحفظ على الجهاز لكل حساب (مفتاح لكل uid) */
I.favKey = () => 'inno-fav-v1:' + (window.INNO_AUTH?.user?.uid || 'guest');
I.favs = () => { try { const a = JSON.parse(localStorage.getItem(I.favKey())); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
I.setFavs = a => { try { localStorage.setItem(I.favKey(), JSON.stringify(a)); } catch (e) {} };
I.toast = m => { const el = $('#toast'); el.textContent = m; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3500); };

/* ---------- menu, language, install ---------- */
const menu = on => { root.classList.toggle('menu', on); $('#burger').setAttribute('aria-expanded', on); };
const chat = on => { root.classList.toggle('chat', on); if (on) { menu(false); setTimeout(() => $('#chatIn').focus(), 350); } };
$('#burger').onclick = () => menu(!root.classList.contains('menu'));
$('#closeMenu').onclick = () => menu(false);
$('#scrim').onclick = () => { menu(false); chat(false); };
$('#openChat').onclick = () => chat(true);
$('#closeChat').onclick = () => chat(false);
addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); chat(false); } });
$('.seg').onclick = e => {
  const b = e.target.closest('[data-l]'); if (!b) return;
  lang = b.dataset.l; try { localStorage.setItem('inno-lang', lang); } catch (x) {}
  apply();
};
let dp = null;
const inst = $('#install'), isApp = () => ['standalone', 'minimal-ui', 'window-controls-overlay', 'fullscreen'].some(m => matchMedia(`(display-mode: ${m})`).matches) || navigator.standalone === true;
const showInstall = () => { inst.hidden = !dp || isApp(); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); dp = e; showInstall(); });
addEventListener('appinstalled', () => { dp = null; showInstall(); I.toast(I.t('inst_ok')); });
matchMedia('(display-mode: standalone)').addEventListener?.('change', showInstall);
inst.onclick = async () => {
  if (!dp) return; inst.classList.add('busy');
  try { dp.prompt(); await dp.userChoice; } catch (x) {}
  dp = null; inst.classList.remove('busy'); showInstall();
};
showInstall();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- smooth page transitions (curtain + loading state) ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href);
  if (u.hash && u.pathname === location.pathname && u.search === location.search) return;
  if (u.origin !== location.origin || u.protocol === 'mailto:') return;
  e.preventDefault(); menu(false);
  if (u.pathname === location.pathname && u.search === location.search) return;
  a.classList.add('loading'); root.classList.add('leaving');
  setTimeout(() => { location.href = u.href; }, 430);
});
addEventListener('pageshow', () => { root.classList.remove('leaving'); document.querySelectorAll('.loading').forEach(x => x.classList.remove('loading')); });

/* ---------- chat: إينو (inno-bot.js) بيتولى الشات والرد ---------- */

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
  const mats = [0x3d7bff, 0xff4f9a, 0x19d3a2, 0xffb02e, 0x9a5cff, 0xff6a3d].map(c => new THREE.MeshStandardMaterial({ color: c, metalness: .3, roughness: .35 }));
  const rnd = (a, b) => a + Math.random() * (b - a), narrow = innerWidth < 700, items = [];
  for (let i = 0; i < (narrow ? 14 : 26); i++) {
    const m = new THREE.Mesh(I.glyph(i), mats[i % 6]);
    m.scale.setScalar(rnd(.75, 1.8) * (narrow ? .72 : 1));
    m.position.set(rnd(-1, 1) * (narrow ? 4.8 : 10), rnd(-5.8, 5.8), rnd(-8, 1));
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

apply();
if (window.THREE) background();
})();
