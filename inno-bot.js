/* X Plus Code — إينو: مساعد الشات الذكي (بيرد في لحظتها من غير سيرفر).
   كل المعلومات اللي بيرد منها موجودة في الملف ده (قاعدة المعرفة KB) + data.js (الأقسام والأسعار).
   عدّل الردود من هنا، وعدّل رقم الواتساب من FACTS. */
(() => {
const I = window.INNO; if (!I) return;
const $ = s => document.querySelector(s);

/* ===== بيانات الشركة: عدّلها هنا ===== */
const FACTS = {
  whatsapp: '201009922926',      // الرقم الدولي بدون + وبدون أصفار
  phoneShow: '01009922926',      // الرقم زي ما بيظهر للعميل
  name: 'X Plus Code'
};

/* ===== أدوات النص ===== */
const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
const norm = s => String(s || '').toLowerCase()
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[٠-٩]/g, d => AR_DIG.indexOf(d))
  .replace(/[\u060C\u061B\u061F\u066A-\u066D\u06D4]/g, ' ')
  .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set('و في من علي عن الي ده دي دا ايه اللي هو هي انا انت يا مع او ان لو لا ما the a an of to for and or is are in on i you my me do does can'.split(' '));
const stem = w => {
  w = w.replace(/^(وال|بال|لل|فال|كال|ال)/, '');
  if (/^[لبوف]/.test(w) && w.length >= 5) w = w.slice(1);
  if (w.length > 5) w = w.replace(/(تي|تك|تنا|تكم)$/, '');
  if (w.length > 4) w = w.replace(/(ات|ان|ين|ون|ها|ه)$/, '');
  if (w.length >= 5) w = w.replace(/(ي|ك)$/, '');
  return w;
};
const tokens = s => norm(s).split(' ').filter(t => t.length > 1 && !STOP.has(t));
const stems = s => tokens(s).map(stem);
const money = (n, L) => Math.round(n).toLocaleString(L === 'ar' ? 'ar-EG' : 'en-US');
const FRANCO = /\b(ahlan|salam|azayak|ezayak|bekam|bkam|kam|3ayez|ayez|momken|eh|ezay)\b/i;
const pickLang = raw => (/[a-z]/i.test(raw) && !/[\u0600-\u06FF]/.test(raw) && !FRANCO.test(raw)) ? 'en' : (/[\u0600-\u06FF]/.test(raw) || FRANCO.test(raw) ? 'ar' : I.lang);

/* ===== الأنشطة: كلمات بديلة (عشان "عياده" و"مطعم" وغيرهم يتفهموا) ===== */
const ALIAS = {
  clinic: ['عياده', 'عيادات', 'دكتور', 'طبيب', 'مركز طبي', 'clinic', 'doctor', 'medical'],
  gym: ['جيم', 'جيمات', 'نادي رياضي', 'صاله رياضيه', 'gym', 'fitness'],
  car: ['معرض سيارات', 'معارض سيارات', 'سيارات', 'عربيات', 'car', 'showroom'],
  cart: ['سوبر ماركت', 'سوبرماركت', 'هايبر', 'بقاله', 'supermarket', 'grocery'],
  mall: ['مول', 'مولات', 'mall'],
  sweets: ['حلويات', 'حلواني', 'تورته', 'تورتات', 'sweet', 'bakery', 'cake'],
  mega: ['وكاله دعايه', 'وكاله اعلان', 'شركه دعايه', 'agency', 'advertising agency'],
  bag: ['فاشون', 'ملابس', 'هدوم', 'براند', 'fashion', 'clothes', 'clothing'],
  food: ['مطعم', 'مطاعم', 'ريستورانت', 'restaurant'],
  cup: ['كافيه', 'كافيهات', 'قهوه', 'cafe', 'coffee'],
  estate: ['شركه عقارات', 'شركات عقارات', 'عقارات', 'شقق', 'real estate', 'estate', 'property'],
  edu: ['سنتر', 'سناتر', 'مركز تعليمي', 'مدرسه', 'كورسات', 'education', 'academy', 'tutoring'],
  law: ['محاماه', 'محامي', 'مكتب محاماه', 'law', 'lawyer'],
  pharm: ['صيدليه', 'صيدليات', 'pharmacy'],
  hotel: ['فندق', 'فنادق', 'منتجع', 'hotel', 'resort'],
  monitor: ['شركه تقنيه', 'شركات تقنيه', 'شركه برمجيات', 'tech company', 'software company'],
  ultra: ['الترا', 'ultra', 'نظام مخصص', 'نظام كبير', 'custom system']
};

/* ===== فهرس الأقسام والمنتجات (من data.js) ===== */
let _items = null;
function items() {
  if (_items) return _items;
  _items = [];
  const S = window.SITE || {}, P = window.PRODUCTS || {};
  ['ar', 'en'].forEach(L => {
    ['web', 'marketing', 'games'].forEach(sec => (S[L]?.[sec] || []).forEach((o, i) => _items.push({ L, sec, i, name: o[0], desc: o[1], n: norm(o[0]), st: stems(o[0]).filter(x => x.length > 2) })));
    (P[L] || []).forEach((p, i) => _items.push({ L, sec: 'shop', i, name: p[0], feat: Array.isArray(p[1]) ? p[1] : [p[1]], range: p[2], kind: p[3], ultra: p[3] === 'ultra', n: norm(p[0]), st: stems(p[0]).filter(x => x.length > 2) }));
  });
  return _items;
}
function findItem(msg, L) {
  const n = norm(msg), tk = stems(msg), pool = items().filter(x => x.L === L);
  /* 1) اسم كامل موجود في الرسالة (الأطول يكسب) */
  let best = null;
  pool.forEach(x => { if (x.n.length >= 4 && n.includes(x.n) && (!best || x.n.length > best.n.length)) best = x; });
  if (best) return best;
  /* 2) تطابق كلمات الاسم (للأفكار والتسويق والألعاب) */
  let bs = 0;
  pool.filter(x => x.sec !== 'shop').forEach(x => {
    const hit = x.st.filter(w => tk.some(t => t === w || (w.length > 3 && t.startsWith(w)))).length;
    const sc = x.st.length ? hit / x.st.length : 0;
    if (hit >= 2 && sc >= .5 && sc > bs) { bs = sc; best = x; }
  });
  if (best) return best;
  /* 3) نشاط من E-Shop بالكلمات البديلة (إلا لو بيتكلم عن تسويق) */
  const mk = /تسويق|اعلان|حمله|حملات|marketing|ads?\b|campaign/.test(n);
  for (const x of pool.filter(x => x.sec === 'shop')) {
    const al = (ALIAS[x.kind] || []).map(norm);
    if (al.some(a => (a.includes(' ') ? n.includes(a) : tk.includes(stem(a)))) && !(mk && x.kind !== 'ultra')) return x;
  }
  return null;
}
const priceRange = (x, L) => x.ultra ? `${money(x.range[0], L)} – ${money(x.range[1], L)}` : `${money(x.range[0] * 1000, L)} – ${money(x.range[1] * 1000, L)}`;
const cur = L => L === 'ar' ? 'جنيه' : 'EGP';
const SHOP = 'service.html?s=shop';

function itemAnswer(x, L) {
  const ar = L === 'ar';
  if (x.sec === 'shop') {
    if (x.ultra) return {
      text: ar ? `${x.name}: ${x.feat[0]}\nالسعر مبدئياً من ${priceRange(x, L)} ${cur(L)} حسب النطاق.` : `${x.name}: ${x.feat[0]}\nIndicative price ${priceRange(x, L)} ${cur(L)} depending on scope.`,
      links: [{ t: ar ? 'افتح قسم البرامج' : 'Open Software', href: SHOP }]
    };
    return {
      text: ar ? `عندنا نظام جاهز لـ«${x.name}» فيه:\n• ${x.feat.join('\n• ')}\nالسعر مبدئياً من ${priceRange(x, L)} ${cur(L)}، والسعر النهائي بيتحدد حسب الفروع والمستخدمين والتكاملات.`
        : `We have a ready system for ${x.name}:\n• ${x.feat.join('\n• ')}\nIndicative price ${priceRange(x, L)} ${cur(L)}; the final price depends on branches, users and integrations.`,
      links: [{ t: ar ? 'افتح قسم البرامج وضيفه للسلة' : 'Open Software and add it', href: SHOP }]
    };
  }
  const note = {
    web: ar ? 'سعر الفكرة بيتحدد حسب شكل موقعك وعدد الأفكار اللي هتختارها، ونقدر نجمع كذا فكرة في موقع واحد.' : 'The price depends on your site and how many ideas you combine.',
    marketing: ar ? 'السعر بيتحدد حسب هدفك والميزانية والمدة، ونحدد الخطة سوا.' : 'Price depends on your goal, budget and duration; we plan it together.',
    games: ar ? 'السعر مش ثابت لأن كل لعبة ليها موديلاتها ومراحلها، فبنحدده معاك بعد ما نعرف الفكرة.' : 'Pricing is not fixed because every game has its own models and levels.'
  }[x.sec];
  return { text: `${x.name}: ${x.desc}\n${note}`, links: [{ t: ar ? 'شوف القسم' : 'See the section', href: `service.html?s=${x.sec}` }] };
}

/* ===== قاعدة المعرفة =====
   id: معرّف | lab: اسم الزرار | k: كلمات بتفعّل الرد | ar/en: الرد (نص أو دالة) | c: ردود سريعة بعده */
const minMax = () => { const a = (window.PRODUCTS?.ar || []).filter(p => p[3] !== 'ultra'); return [Math.min(...a.map(p => p[2][0])), Math.max(...a.map(p => p[2][1]))]; };
const nShop = () => (window.PRODUCTS?.ar || []).filter(p => p[3] !== 'ultra').length || 16;
const KB = [
{ id: 'about', lab: ['مين إنتو؟', 'Who are you?'], c: ['services', 'why'],
  k: ['مين انتو', 'مين انتوا', 'انتو مين', 'عن الشركه', 'الشركه دي', 'انكود', 'انوكود', 'اينو كود', 'innocode', 'inno code', 'about', 'who are you', 'your company', 'what is innocode'],
  ar: 'X Plus Code شركة برمجة وتسويق رقمي. بنعمل برامج وأنظمة، وألعاب، وحملات تسويقية، وفيديوهات إعلانية وتعريفية. شغلنا نحول فكرتك لحل رقمي يليق بيها.',
  en: 'X Plus Code is a software and digital-marketing company. We build software systems, games, marketing campaigns, and promotional or company videos.' },
{ id: 'services', lab: ['خدماتكم إيه؟', 'Your services'], c: ['marketing', 'games', 'shop', 'video'],
  k: ['خدمات', 'خدماتكم', 'بتعملو', 'بتقدمو', 'بتشتغلو', 'شغلكم', 'عندكم ايه', 'ايه اللي عندكم', 'services', 'what do you do', 'what do you offer', 'offer'],
  ar: () => `بنقدّم 4 أقسام رئيسية:\n• ماركتنج: تسويق وإعلانات وإدارة حسابات.\n• ألعاب: ألعاب تفاعلية بموديلات 3D مخصوصة لفكرتك.\n• برامج: أنظمة جاهزة لـ${nShop()} نشاط (عيادات، مطاعم، جيمات، عقارات وغيرها).\n• فيديو: فيديوهات إعلانية وتعريفية ومونتاج وموشن جرافيك.\nقولي محتاج إيه وأنا أوجهك للقسم المناسب.`,
  en: () => `We have 4 main sections:\n• Marketing: campaigns and social account management.\n• Games: interactive games with custom 3D models.\n• Software: ready-made systems for ${nShop()} business types.\n• Video: promotional videos, editing and motion graphics.\nTell me what you need and I will point you to the right section.` },
{ id: 'web', lab: ['موقع لشركتي', 'A website'], c: ['threed', 'price', 'order'],
  k: ['موقع', 'مواقع', 'موقعي', 'موقعك', 'تصميم موقع', 'عايز موقع', 'عاوز موقع', 'website', 'web site', 'web design', 'landing', 'site'],
  ar: 'قسم «موقعك» فيه 25 فكرة تختار منها اللي يعجبك: خطوط عربي وإنجليزي، أنيميشن دخول وخروج، مجسّم 3D لمنتجك، خلفية 3D متحركة، تأثير زجاجي، شات مباشر، حجز مواعيد، سلة وطلب أونلاين، تسجيل دخول بجوجل، لوحة تحكم وغيرها. تختار وتكلّم المدير ونحوّلها لموقعك.',
  en: 'The "Your Website" section has 25 ideas to pick from: Arabic & Latin fonts, enter/exit animation, a 3D model of your product, animated 3D background, glass effects, live chat, booking, cart and ordering, Google sign-in, an admin dashboard and more. Pick what you like and talk to the CEO.',
  links: [{ t: 'شوف الـ25 فكرة', te: 'See the 25 ideas', href: 'service.html?s=web' }] },
{ id: 'threed', lab: ['مجسّمات 3D', '3D models'], c: ['games', 'web'],
  k: ['3d', 'ثري دي', 'ثلاثي الابعاد', 'ثلاثيه الابعاد', 'مجسم', 'مجسمات', 'موديل', 'موديلات', 'مجسّم'],
  ar: 'المجسّمات الـ3D هي ميزتنا: بنعمل موديل ثلاثي الأبعاد لمنتجك أو نشاطك يلف ويتحرك مع إصبعك أو الماوس، وخلفية 3D متحركة ورا المحتوى، وكروت بتميل وتلمع. وفي الألعاب بنصمم موديلات مخصوصة لفكرتك. كل ده بحركة ناعمة من غير تأخير.',
  en: '3D is our signature: a 3D model of your product that rotates with your finger or mouse, an animated 3D background, and tilting cards. For games we design custom models for your idea, all with smooth, lag-free motion.' },
{ id: 'games', lab: ['ألعاب', 'Games'], c: ['price', 'order'],
  k: ['لعبه', 'العاب', 'لعب', 'جيمز', 'جيم ديف', 'game', 'games', 'gaming'],
  ar: 'بنعرف نعمل ألعاب تفاعلية بموديلات 3D بتتصمم مخصوص لفكرتك. السعر مش ثابت لأن كل لعبة ليها موديلاتها ومراحلها، فبنحدد الفكرة والسعر مع المدير سوا.',
  en: 'We build interactive games with custom 3D models. Pricing is not fixed because every game has its own models and levels, so we agree on the idea and price with the CEO.',
  links: [{ t: 'قسم الألعاب', te: 'Games section', href: 'service.html?s=games' }] },
{ id: 'marketing', lab: ['تسويق وإعلانات', 'Marketing & ads'], c: ['social', 'price', 'order'],
  k: ['تسويق', 'اعلان', 'اعلانات', 'حمله', 'حملات', 'ممول', 'مموله', 'ads', 'advertising', 'marketing', 'campaign', 'promote', 'sponsored'],
  ar: 'التسويق هو شغلنا: تسويق عقاري، تسويق موقعك، إدارة حسابات السوشيال، إعلانات ممولة بميزانية محسوبة، تسويق العيادات والمطاعم والمتاجر، وتقرير واضح لكل جنيه بتصرفه. اشرح للمدير هدفك ونحدد الخطة سوا.',
  en: 'Marketing is what we do: real-estate marketing, driving traffic to your site, social-media management, paid ads on a measured budget, marketing for clinics, restaurants and stores, and a clear report for every pound you spend.',
  links: [{ t: 'قسم الإعلانات', te: 'Ads section', href: 'service.html?s=marketing' }] },
{ id: 'social', lab: ['إدارة السوشيال', 'Social media'], c: ['marketing', 'price'],
  k: ['مواقع التواصل', 'وسائل التواصل', 'التواصل الاجتماعي', 'سوشيال ميديا', 'سوشيال', 'فيسبوك', 'فيس بوك', 'انستجرام', 'انستا', 'تيك توك', 'تيكتوك', 'سناب', 'بوستات', 'social', 'facebook', 'instagram', 'tiktok', 'snapchat'],
  ar: 'بندير حسابات فيسبوك وإنستجرام وتيك توك وسناب: محتوى ونشر وردود على العملاء. وممكن نضيف عليها إعلانات ممولة وتقرير أداء بيوضّح النتيجة.',
  en: 'We manage Facebook, Instagram, TikTok and Snapchat accounts: content, posting and replies, with optional paid ads and a performance report.' },
{ id: 'shop', lab: ['برامج وأنظمة', 'Software systems'], c: ['price', 'order'],
  k: ['e shop', 'eshop', 'اي شوب', 'ايشوب', 'شوب', 'متجر', 'متاجر', 'نظام جاهز', 'انظمه جاهزه', 'جاهز', 'shop', 'store', 'ready made', 'ready system'],
  ar: () => `قسم البرامج فيه أنظمة جاهزة لـ${nShop()} نشاط. بتختار نظام نشاطك، تضيفه للسلة وتطلبه، والأسعار على قدّ أسعار السوق. لو نشاطك مش موجود فيه عندنا نظام «ألترا» مخصص بالكامل لمؤسستك.`,
  en: () => `The Software section has ready-made systems for ${nShop()} business types. Pick yours, add it to the cart and order. Prices are in line with the market, and "Ultra" is a fully custom system if yours isn't listed.`,
  links: [{ t: 'افتح قسم البرامج', te: 'Open Software', href: SHOP }] },
{ id: 'price', lab: ['الأسعار', 'Prices'], c: ['haggle', 'shop', 'order'],
  k: ['بكام', 'بكم', 'سعر', 'اسعار', 'الاسعار', 'تكلفه', 'تكاليف', 'كام', 'ثمن', 'ميزانيه', 'price', 'prices', 'pricing', 'cost', 'how much', 'budget', 'fees', 'rates'],
  ar: () => { const [a, b] = minMax(); return `البرامج الجاهزة بتبدأ من ${money(a * 1000, 'ar')} جنيه (زي الحلويات والكافيهات) وتوصل لـ${money(b * 1000, 'ar')} جنيه للأنشطة الكبيرة زي المولات. نظام «ألترا» المخصص بالكامل من ${money(100000, 'ar')} لـ${money(500000, 'ar')} جنيه.\nأما المواقع والإعلانات والألعاب فالسعر بيتحدد حسب فكرتك وهدفك، مفيش سعر ثابت لأن كل مشروع مختلف.\nالأسعار مبدئية والمدير بيأكد لك السعر النهائي. قولي نشاطك وأقولك التقدير.`; },
  en: () => { const [a, b] = minMax(); return `Ready-made software systems start from ${money(a * 1000, 'en')} EGP (e.g. sweet shops, cafés) up to ${money(b * 1000, 'en')} EGP for large businesses like malls. "Ultra" custom systems run ${money(100000, 'en')} – ${money(500000, 'en')} EGP.\nWebsites, ads and games are priced by your idea and goal, since every project is different.\nPrices are indicative and the CEO confirms the final price. Tell me your business for an estimate.`; } },
{ id: 'haggle', lab: ['فيه خصم؟', 'Any discount?'], c: ['boss'], offer: true,
  k: ['غالي', 'غاليه', 'خصم', 'تخفيض', 'اقل سعر', 'ارخص', 'تفاصل', 'عرض خاص', 'discount', 'expensive', 'cheaper', 'negotiate', 'offer'],
  ar: 'الأسعار مبدئية وبتتحدد حسب النطاق والتفاصيل. كل ما توضّح احتياجك أكتر السعر بيبقى أدق، والاتفاق على السعر النهائي والعروض بيتم مع المدير مباشرة.',
  en: 'Prices are indicative and depend on scope. The clearer your needs, the more accurate the price, and the final price and any offers are agreed with the CEO directly.' },
{ id: 'order', lab: ['أطلب إزاي؟', 'How do I order?'], c: ['payment', 'time'], offer: true,
  k: ['اطلب', 'اطلبه', 'اشتري', 'شراء', 'السله', 'اسلوب الطلب', 'ازاي ابدا', 'ابدا ازاي', 'اتعاقد', 'تعاقد', 'order', 'buy', 'purchase', 'cart', 'how to start', 'get started', 'checkout'],
  ar: 'سهلة: 1) ادخل قسم البرامج واختار نظام نشاطك وضيفه للسلة. 2) دوس «إتمام الطلب» وهيتنقل طلبك هنا في الشات. 3) أنا أراجعه معاك وأبعتلك أرقام التواصل، وتكمل مع المدير على واتساب ويكون طلبك مكتوب جاهز. وللمواقع والإعلانات والألعاب اضغط «اطلب عرض سعر» على الفكرة اللي عجبتك.',
  en: 'Easy: 1) Open Software, pick your business system and add it to the cart. 2) Press "Place order" and your order moves here to the chat. 3) I review it with you and send our contact, and you continue with the CEO on WhatsApp with your order already written. For websites, ads and games tap "Request a quote" on the idea you like.',
  links: [{ t: 'افتح قسم البرامج', te: 'Open Software', href: SHOP }] },
{ id: 'payment', lab: ['الدفع', 'Payment'], c: ['time', 'boss'], offer: true,
  k: ['دفع', 'ادفع', 'فيزا', 'كاش', 'فودافون كاش', 'انستاباي', 'تحويل', 'تقسيط', 'اقساط', 'عربون', 'مقدم', 'payment', 'pay', 'visa', 'card', 'installments', 'deposit', 'invoice'],
  ar: 'الدفع الإلكتروني مش متفعّل على الموقع دلوقتي. طريقة الدفع والمقدّم والتقسيط بتتفق عليها مع المدير على واتساب بعد ما تراجعوا الطلب والتفاصيل.',
  en: 'Online payment is not enabled on the site yet. The payment method, deposit and installments are agreed with the CEO on WhatsApp once you review the order together.' },
{ id: 'time', lab: ['المدة', 'Timeline'], c: ['support', 'boss'], offer: true,
  k: ['امتي يخلص', 'مده', 'المده', 'وقت', 'كام يوم', 'كام اسبوع', 'تسليم', 'هتسلمو', 'ديدلاين', 'سرعه التسليم', 'delivery time', 'timeline', 'how long', 'deadline', 'duration', 'turnaround'],
  ar: 'مدة التنفيذ بتختلف حسب حجم المشروع؛ موقع بكام فكرة مش زي نظام متكامل أو لعبة. المدير بيحدد معاك جدول زمني واضح قبل ما نبدأ.',
  en: 'Delivery time depends on project size: a site with a few ideas differs from a full system or a game. The CEO sets a clear timeline with you before we start.' },
{ id: 'support', lab: ['الدعم بعد التسليم', 'After-sales support'], c: ['boss'], offer: true,
  k: ['صيانه', 'دعم', 'ضمان', 'تعديل بعد', 'بعد التسليم', 'مشاكل بعد', 'تحديث', 'support', 'maintenance', 'warranty', 'after delivery', 'updates'],
  ar: 'الدعم والتعديلات بعد التسليم بنتفق عليها مع المدير وقت التعاقد عشان تبقى مكتوبة وواضحة ليك.',
  en: 'Support and post-delivery changes are agreed with the CEO when you sign, so they are clear and written down.' },
{ id: 'hosting', lab: ['دومين واستضافة', 'Domain & hosting'], c: ['boss'], offer: true,
  k: ['دومين', 'استضافه', 'هوستنج', 'سيرفر', 'رابط الموقع', 'نشر الموقع', 'domain', 'hosting', 'server', 'deploy', 'publish', 'ssl', 'https'],
  ar: 'الموقع بيشتغل على أي استضافة بـ HTTPS. تفاصيل الدومين والاستضافة والنشر بنحددها معاك في الاتفاق مع المدير.',
  en: 'The site runs on any HTTPS hosting. Domain, hosting and launch details are agreed with the CEO.' },
{ id: 'app', lab: ['تطبيق موبايل', 'Mobile app'], c: ['web', 'boss'],
  k: ['تطبيق', 'ابلكيشن', 'اب', 'ios', 'app', 'mobile app', 'pwa', 'application'],
  ar: 'من أفكار موقعك «تطبيق يتثبت على الموبايل»: موقعك يتحوّل لتطبيق على الشاشة الرئيسية (PWA) بأيقونة وبدون متصفح. ولو محتاج تطبيق مخصوص كلّم المدير نحدد النطاق.',
  en: 'One of the website ideas is an installable app (PWA): your site becomes an app on the home screen with its own icon. If you need a fully custom app, talk to the CEO to scope it.' },
{ id: 'devices', lab: ['بيشتغل على إيه؟', 'Devices'], c: ['app', 'threed'],
  k: ['ايفون', 'اندرويد', 'كمبيوتر', 'لابتوب', 'متصفح', 'كروم', 'بيشتغل علي', 'يشتغل علي', 'شغال علي', 'يفتح علي', 'iphone', 'android phone', 'laptop', 'browser', 'chrome', 'safari', 'works on', 'compatible', 'devices'],
  ar: 'المواقع بتشتغل على الموبايل والكمبيوتر بتصميم بيظبط نفسه على حجم الشاشة. المجسّمات الـ3D محتاجة متصفح حديث بيدعم WebGL، ولو جهاز العميل مش بيدعمها الموقع بيفضل شغال وبتبقى الأزرار والسلة متاحة من غير المجسّمات.',
  en: 'Sites run on mobile and desktop with a layout that adapts to the screen. The 3D models need a modern browser with WebGL; if a device lacks it, the site still works and navigation and cart stay available without the models.' },
{ id: 'dash', lab: ['لوحة التحكم', 'Admin dashboard'], c: ['web'],
  k: ['لوحه تحكم', 'لوحه', 'داشبورد', 'ادمن', 'اداره الطلبات', 'dashboard', 'admin', 'control panel', 'analytics', 'statistics'],
  ar: 'لوحة التحكم بتخليك تتابع الطلبات والزوار والرسائل من مكان واحد، وفيه كمان إحصائيات وتحليل زوار: مين دخل ومن فين وإيه اللي يهمه.',
  en: 'The admin dashboard lets you follow orders, visitors and messages in one place, with visitor analytics showing who came, from where, and what interests them.' },
{ id: 'account', lab: ['الحساب والدخول', 'Account & login'], c: ['order'],
  k: ['حساب', 'حسابي', 'تسجيل', 'دخول', 'سجل', 'جوجل', 'google', 'login', 'sign in', 'sign up', 'account', 'register'],
  ar: 'تقدر تدخل باسمك ورقم موبايلك المصري، أو بجوجل، أو كضيف تتصفح بس. الشات والسلة وإتمام الطلب للأعضاء. ادخل من «حسابي» في القائمة.',
  en: 'You can sign in with your name and Egyptian mobile number, with Google, or browse as a guest. Chat, cart and ordering are for members. Use "My Account" in the menu.' },
{ id: 'lang', lab: ['اللغات', 'Languages'], c: ['web'],
  k: ['لغه', 'لغات', 'انجليزي', 'عربي', 'بلغتين', 'language', 'english', 'arabic', 'bilingual'],
  ar: 'الموقع بيشتغل عربي وإنجليزي بتبديل فوري واتجاه صحيح للنص. وعندنا مكتبة خطوط عربي وإنجليزي بالعشرات تناسب كل نشاط.',
  en: 'The site works in Arabic and English with instant switching and correct text direction, plus dozens of Arabic and Latin fonts for every business.' },
{ id: 'seo', lab: ['السرعة والسيو', 'Speed & SEO'], c: ['marketing'],
  k: ['سيو', 'seo', 'ظهور', 'محركات البحث', 'ترتيب', 'بطيء', 'سرعه', 'سريع', 'speed', 'fast', 'google ranking', 'search engine'],
  ar: 'بنبني الموقع سريع التحميل وببنية جاهزة لمحركات البحث. ولو عايز زوار أكتر بنكمّل بإعلانات بحث وسوشيال وتحسين ظهور من قسم الإعلانات.',
  en: 'We build fast-loading sites with a structure ready for search engines, and for more visitors we add search ads, social and visibility work from the Ads section.' },
{ id: 'security', lab: ['الأمان', 'Security'], c: ['account'],
  k: ['امان', 'حمايه', 'خصوصيه', 'بيانات', 'اختراق', 'security', 'privacy', 'safe', 'data protection', 'secure'],
  ar: 'بنهتم بحماية بيانات العملاء وصلاحيات الدخول، وبنستخدم Firebase لحفظ الحسابات والرسائل بصلاحيات لكل مستخدم. التفاصيل التقنية بيشرحها لك المدير.',
  en: 'We take customer data and access rights seriously, using Firebase with per-user permissions for accounts and messages. The CEO can walk you through the technical details.' },
{ id: 'portfolio', lab: ['أمثلة شغلكم', 'Your work'], c: ['demo', 'boss'],
  k: ['اعمالكم', 'سابقه اعمال', 'نماذج', 'امثله', 'مشاريع سابقه', 'شغل سابق', 'portfolio', 'previous work', 'examples', 'case study', 'samples', 'references'],
  ar: 'أمثلة وتفاصيل مشاريعنا بيعرضها لك المدير مباشرة. ولو عايز تشوف الإمكانيات بنفسك، المجسّمات والأفكار اللي في الأقسام هنا هي عيّنة من شغلنا.',
  en: 'The CEO will show you examples of our projects directly. To see our capabilities yourself, the 3D models and ideas in the sections here are a sample of our work.' },
{ id: 'demo', lab: ['أشوف تجربة', 'See a demo'], c: ['threed', 'shop'],
  k: ['تجربه', 'ديمو', 'اشوف', 'اجرب', 'معاينه', 'demo', 'trial', 'preview', 'try'],
  ar: 'أحسن تجربة إنك تتفرج على الأقسام: كل فكرة ليها مجسّم 3D بيلف، وتقدر تلمسه أو تحركه بالماوس. ابدأ من قسم البرامج أو أفكار الموقع.',
  en: 'The best demo is browsing the sections: every idea has a 3D model you can rotate by touch or mouse. Start with the Software section or website ideas.',
  links: [{ t: 'افتح قسم البرامج', te: 'Open Software', href: SHOP }, { t: 'أفكار الموقع', te: 'Website ideas', href: 'service.html?s=web' }] },
{ id: 'video', lab: ['فيديو ومونتاج', 'Video & editing'], c: ['marketing', 'boss'], k: ['فيديو', 'فيديوهات', 'مونتاج', 'موشن جرافيك', 'اعلان فيديو', 'video', 'videos', 'editing', 'motion graphics', 'reel'], ar: 'قسم الفيديو بيقدّم فيديوهات إعلانية وتعريفية، موشن جرافيك، مونتاج ومحتوى مناسب للسوشيال ميديا.', en: 'Our video section covers promotional and company videos, motion graphics, editing and social-first content.', links: [{ t: 'افتح قسم الفيديو', te: 'Open video services', href: 'service.html?s=video' }] },
{ id: 'why', lab: ['ليه إنتو؟', 'Why X Plus Code?'], c: ['portfolio', 'price'],
  k: ['ليه انتو', 'ايه يميزكم', 'ايه المميز', 'ليه اختارك', 'ايه الفرق', 'مميزات', 'why you', 'why choose', 'what makes you', 'advantages', 'different'],
  ar: 'بنجمع بين الشكل والسرعة: مجسّمات 3D وحركة ناعمة بلا تأخير، وبنظبط كل حاجة على نشاطك بدل قالب واحد للكل، وبنبني بنية قابلة للتوسع، وبتكلّم المدير مباشرة في أي وقت.',
  en: 'We combine looks and speed: 3D models and smooth zero-lag motion, everything tailored to your business instead of one template for all, a scalable architecture, and direct access to the CEO.' },
{ id: 'custom', lab: ['نظام مخصص', 'Custom system'], c: ['boss', 'price'], offer: true,
  k: ['مخصص', 'مخصوص', 'من الصفر', 'مؤسسه', 'شركه كبيره', 'erp', 'custom', 'bespoke', 'enterprise', 'from scratch'],
  ar: 'لو نشاطك محتاج حاجة مخصوصة، نظام «ألترا» هو الحل: نظام مخصص بالكامل لمؤسستك، بتتكلم مع المدير مباشرة ونحدد النطاق سوا.',
  en: 'If your business needs something bespoke, "Ultra" is the answer: a fully custom system for your organization, scoped together with the CEO.',
  links: [{ t: 'افتح قسم البرامج', te: 'Open Software', href: SHOP }] },
{ id: 'place', lab: ['العنوان والمواعيد', 'Address & hours'], c: ['boss'],
  k: ['عنوان', 'فين مكانكم', 'مكانكم', 'مقر', 'فرع', 'مواعيد العمل', 'ساعات العمل', 'بتفتحو', 'address', 'location', 'where are you', 'office', 'opening hours', 'working hours'],
  ar: 'عنوان الشركة ومواعيد العمل هيبعتهم لك المدير مع أرقام التواصل.', en: 'The CEO will send you our address and working hours along with our contact details.', offer: true },
{ id: 'problem', lab: ['عندي مشكلة', 'I have a problem'], c: ['boss'],
  k: ['مشكله', 'مش شغال', 'عطل', 'شكوي', 'خطا', 'بوظ', 'مش راضي', 'problem', 'issue', 'not working', 'bug', 'complaint', 'error', 'broken'],
  ar: 'أسف على ده، وأكيد هنحلّه. قولي إيه اللي حصل بالظبط، ولو محتاجة المدير يتابعها معاك مباشرة أبعتلك أرقام التواصل.',
  en: 'Sorry about that, we will sort it out. Tell me exactly what happened, and if you want the CEO to follow it up directly I can send you our contact.', offer: true },
{ id: 'bot', lab: ['إنت بوت؟', 'Are you a bot?'], c: ['services', 'boss'],
  k: ['انت بوت', 'بوت', 'روبوت', 'ذكاء اصطناعي', 'انسان', 'حد حقيقي', 'اينو', 'bot', 'robot', 'are you real', 'human', 'ai assistant', 'chatgpt'],
  ar: 'أنا إينو، مساعد X Plus Code الذكي. برد عليك في لحظتها على أي سؤال عن الخدمات والأسعار والطلب، ولو محتاج تتكلم مع إنسان المدير موجود على واتساب.',
  en: 'I am Inno, the X Plus Code smart assistant. I answer instantly about services, prices and ordering, and if you want a human, the CEO is on WhatsApp.' }
];
const byId = Object.fromEntries(KB.map(e => [e.id, e]));
KB.push({ id: 'boss', lab: ['كلّم المدير', 'Talk to the CEO'] });
byId.boss = KB[KB.length - 1];

const CONTACT_K = ['رقم', 'ارقام', 'واتساب', 'واتس', 'تواصل', 'اتصال', 'اتصل', 'كلمني', 'اكلم', 'اكلمكم', 'كلمكم', 'موبايل', 'تليفون', 'المدير', 'مدير', 'whatsapp', 'phone', 'call', 'contact', 'number', 'talk to', 'speak to', 'ceo', 'manager', 'reach'];
const YES = ['تمام', 'ماشي', 'ايوه', 'ايوا', 'اه', 'اها', 'يلا', 'اوكي', 'اوك', 'ok', 'okay', 'yes', 'yeah', 'yep', 'sure', 'ابعت', 'ابعته', 'ابعتلي', 'ابعتها', 'موافق', 'طيب', 'حاضر', 'اكيد', 'طبعا', 'تحب', 'please', 'go'];
const NO = ['لا', 'لأ', 'لاء', 'بعدين', 'مش دلوقتي', 'مش عايز', 'مش محتاج', 'no', 'nope', 'later', 'not now', 'مش لازم'];
const GREET = ['اهلا', 'اهلين', 'هلا', 'مرحبا', 'السلام', 'سلام', 'صباح', 'مساء', 'هاي', 'هلو', 'ازيك', 'ازيكم', 'عامل', 'hi', 'hello', 'hey', 'good morning', 'good evening', 'ahlan', 'salam', 'azayak'];
const THANKS = ['شكرا', 'شكرن', 'متشكر', 'تسلم', 'تسلمو', 'ميرسي', 'thanks', 'thank you', 'thx', 'تمام شكرا'];
const BYE = ['سلام', 'مع السلامه', 'باي', 'تصبح', 'bye', 'goodbye', 'see you'];

/* ===== الحالة والحفظ (بتفضل طول الجلسة حتى لو اتنقل بين الصفحات) ===== */
const KEY = 'inno-chat-v2';
let st = { msgs: [], ctx: { n: 0, offered: 0, awaiting: null, topics: [], asked: [], order: null, name: '' } };
try { const s = JSON.parse(sessionStorage.getItem(KEY)); if (s && s.msgs) st = s; } catch (e) {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const ctx = () => st.ctx;
const msgsBox = () => $('#msgs');

/* ===== العرض ===== */
const WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.8 11.8 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.17-3.48-8.41z"/></svg>';
const lang = () => I.lang;

function bubble(m) {
  const el = document.createElement('div'); el.className = 'm' + (m.me ? ' me' : '');
  if (m.text) { const t = document.createElement('span'); t.textContent = m.text; el.append(t); }
  const row = document.createElement('div');
  (m.links || []).forEach(l => { const a = document.createElement('a'); a.className = 'qr-b'; a.href = l.href; a.textContent = l.t; row.append(a); });
  (m.chips || []).forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'qr-b'; b.textContent = c.t; b.onclick = () => ask(c.t, c.id); row.append(b); });
  if (row.children.length) { row.className = 'qr'; el.append(row); }
  if (m.wa) {
    const a = document.createElement('a'); a.className = 'wa'; a.href = m.wa; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = WA_SVG + '<span><b></b><small></small></span>';
    a.querySelector('b').textContent = m.waLabel || 'WhatsApp'; a.querySelector('small').textContent = FACTS.phoneShow;
    el.append(a);
  }
  return el;
}
function paint(m) {
  const box = msgsBox(); if (!box) return;
  box.querySelectorAll('.m.last').forEach(x => { x.classList.remove('last'); x.querySelectorAll('.qr button').forEach(b => b.remove()); x.querySelectorAll('.qr:empty').forEach(q => q.remove()); });
  const el = bubble(m); if (!m.me) el.classList.add('last'); box.append(el); box.scrollTop = box.scrollHeight;
}
function push(m) { st.msgs.push(m); if (st.msgs.length > 60) st.msgs.shift(); save(); paint(m); }
function typing() { const t = document.createElement('div'); t.className = 'm ty'; t.innerHTML = '<i></i><i></i><i></i>'; msgsBox().append(t); msgsBox().scrollTop = 1e6; return t; }
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ===== رسالة الواتساب (بتتكتب لوحدها بالطلب وبالأسئلة) ===== */
function waLink() {
  const c = ctx(), L = lang(), ar = L === 'ar';
  const L1 = [ar ? 'أهلاً X Plus Code 👋' : 'Hello X Plus Code 👋', (c.name ? (ar ? `أنا ${c.name}. ` : `I'm ${c.name}. `) : '') + (ar ? 'بتواصل معاكم من الموقع.' : 'I am contacting you from the website.')];
  if (c.order) L1.push('', (ar ? 'طلبي من البرامج:' : 'My Software order:'), ...c.order.lines.map((x, i) => `${i + 1}. ${x}`), (ar ? 'الإجمالي (يبدأ من): ' : 'Total (from): ') + c.order.total);
  if (c.topics.length) L1.push('', (ar ? 'مهتم بـ: ' : 'Interested in: ') + c.topics.slice(-4).join(ar ? '، ' : ', '));
  if (c.asked.length) L1.push('', (ar ? 'اللي سألت عنه:' : 'What I asked:'), ...c.asked.slice(-3).map(q => '- ' + q));
  return `https://wa.me/${FACTS.whatsapp}?text=${encodeURIComponent(L1.join('\n').slice(0, 1400))}`;
}
function contactMsg(L) {
  const ar = L === 'ar', c = ctx(); c.awaiting = null;
  return { text: ar ? 'تمام ✅ دوس على أيقونة الواتساب وهتلاقي رسالتك مكتوبة جاهزة' + (c.order ? ' بالطلب اللي اخترته' : '') + '، والمدير هيرد عليك ويكمل معاك.' : 'Done ✅ Tap the WhatsApp icon and your message is already written' + (c.order ? ' with your order' : '') + '. The CEO will reply and continue with you.',
    wa: waLink(), waLabel: ar ? 'كمّل على واتساب' : 'Continue on WhatsApp' };
}
const offerMsg = L => ({ text: L === 'ar' ? 'تحب أبعتلك أرقام التواصل بتاعتنا؟' : 'Would you like me to send you our contact details?',
  chips: [{ t: L === 'ar' ? 'تمام، ابعت' : 'Yes, send', id: '_yes' }, { t: L === 'ar' ? 'مش دلوقتي' : 'Not now', id: '_no' }] });

/* ===== المحرك ===== */
const hasAny = (n, list) => { const tk = n.split(' '); return list.some(w => { w = norm(w); return w.includes(' ') ? (' ' + n + ' ').includes(' ' + w + ' ') : tk.includes(w); }); };
const short = n => n.split(' ').length <= 5;
function scoreKB(n) {
  const tk = n.split(' ').map(t => [t, stem(t)]); let best = null, bs = 0;
  KB.forEach(e => {
    if (!e.k) return; let s = 0;
    e.k.forEach(kw => {
      kw = norm(kw); if (!kw) return;
      if (kw.includes(' ')) { if ((' ' + n + ' ').includes(' ' + kw + ' ')) s += 3 * kw.split(' ').length; }
      else if (tk.some(([t, st2]) => t === kw || st2 === stem(kw) || (kw.length >= 4 && t.startsWith(kw)))) s += kw.length >= 4 ? 2 : 1.5;
    });
    if (s > bs) { bs = s; best = e; }
  });
  return bs >= 1.5 ? best : null;
}
function addTopic(t) { const c = ctx(); if (t && !c.topics.includes(t)) c.topics.push(t); }
function reply(raw, forced) {
  const L = pickLang(raw), ar = L === 'ar', n = norm(raw), c = ctx(), out = [];
  const nm = raw.match(/(?:اسمي|انا اسمي|my name is|i am called)\s+([\u0600-\u06FFA-Za-z]{2,20})/i);
  if (nm) c.name = nm[1];

  /* ردود سريعة من الأزرار */
  if (forced === '_yes' || forced === '_no') return handleYN(forced === '_yes', L);
  if (forced && byId[forced]) return kbReply(byId[forced], L, raw);

  const yn = c.awaiting === 'contact' && short(n);
  if (yn && hasAny(n, YES) && !hasAny(n, NO)) return handleYN(true, L);
  if (yn && hasAny(n, NO)) return handleYN(false, L);

  /* طلب مباشر للأرقام أو المدير */
  if (hasAny(n, CONTACT_K) && !/سعر|بكام|price|cost|مواقع التواصل|وسائل التواصل|social/.test(n)) { addTopic(ar ? 'التواصل مع المدير' : 'Talking to the CEO'); return [contactMsg(L)]; }

  const first = n.split(' ').length <= 4;
  if (first && hasAny(n, THANKS)) {
    const o = [{ text: ar ? 'العفو! أي وقت. 🌟' : 'You are welcome! Anytime. 🌟' }];
    if (c.n > 0 && !c.offered) { c.offered = 1; c.lastOffer = c.n; c.awaiting = 'contact'; o.push(offerMsg(L)); }
    return o;
  }
  if (first && hasAny(n, BYE) && !hasAny(n, GREET.filter(g => g !== 'سلام'))) {
    const o = [{ text: ar ? 'مع السلامة! نورتنا. 👋' : 'Goodbye! Thanks for visiting. 👋' }];
    if (c.n > 0 && !c.offered) { c.offered = 1; c.lastOffer = c.n; c.awaiting = 'contact'; o.unshift(offerMsg(L)); }
    return o;
  }
  if (first && hasAny(n, GREET)) {
    return [{ text: ar ? `أهلاً بيك في X Plus Code! 👋${c.name ? ' يا ' + c.name : ''}\nأنا إينو، بجاوبك في لحظتها عن خدماتنا وأسعارنا وطريقة الطلب. تحب نبدأ بإيه؟` : `Welcome to X Plus Code! 👋\nI am Inno. I answer instantly about our services, prices and ordering. Where shall we start?`,
      chips: ['services', 'price', 'shop', 'marketing'].map(id => ({ t: byId[id].lab[ar ? 0 : 1], id })) }];
  }

  /* قسم/منتج بعينه */
  const it = findItem(raw, L);
  if (it) {
    c.n++; addTopic(it.name); c.asked.push(raw.slice(0, 120));
    const r = itemAnswer(it, L);
    r.chips = [{ t: byId.price.lab[ar ? 0 : 1], id: 'price' }, { t: byId.order.lab[ar ? 0 : 1], id: 'order' }];
    out.push(r); maybeOffer(out, L, false); return out;
  }
  const e = scoreKB(n);
  if (e) return kbReply(e, L, raw);

  /* مش فاهم */
  c.asked.push(raw.slice(0, 120));
  out.push({ text: ar ? 'مش متأكد إني فهمت قصدك 🙏 ممكن توضّح أكتر؟ أو اختار من الأسفل، أو خلّي المدير يكلمك على واتساب.' : 'I am not sure I understood 🙏 Could you rephrase? Or pick below, or let the CEO reach you on WhatsApp.',
    chips: ['services', 'price', 'shop', 'boss'].map(id => ({ t: byId[id].lab[ar ? 0 : 1], id })) });
  return out;
}
function kbReply(e, L, raw) {
  const ar = L === 'ar', c = ctx();
  if (e.id === 'boss') { addTopic(ar ? 'التواصل مع المدير' : 'Talking to the CEO'); return [contactMsg(L)]; }
  c.n++; addTopic(e.lab[ar ? 0 : 1]); if (raw) c.asked.push(raw.slice(0, 120));
  let t = e[ar ? 'ar' : 'en']; if (typeof t === 'function') t = t();
  const m = { text: t, links: (e.links || []).map(l => ({ t: ar ? l.t : (l.te || l.t), href: l.href })), chips: (e.c || []).map(id => ({ t: byId[id].lab[ar ? 0 : 1], id })) };
  const out = [m]; maybeOffer(out, L, !!e.offer); return out;
}
function maybeOffer(out, L, force) {
  const c = ctx();
  if (c.awaiting === 'contact') return;
  if (force || (c.n >= 2 && c.n - (c.lastOffer || 0) >= 2)) {
    c.offered = (c.offered || 0) + 1; c.lastOffer = c.n; c.awaiting = 'contact';
    const o = offerMsg(L), last = out[out.length - 1];
    last.text += '\n\n' + o.text; last.chips = o.chips.concat(last.chips || []).slice(0, 3);
  }
}
function handleYN(yes, L) {
  const c = ctx(), ar = L === 'ar';
  if (yes) return [contactMsg(L)];
  c.awaiting = null;
  return [{ text: ar ? 'ماشي براحتك 👌 لو احتجت أي حاجة أنا هنا، وتقدر تطلب الأرقام في أي وقت.' : 'No problem 👌 I am here if you need anything, and you can ask for our contact any time.',
    chips: ['services', 'price'].map(id => ({ t: byId[id].lab[ar ? 0 : 1], id })) }];
}

/* ===== الدخول العام ===== */
let busy = false;
async function ask(text, forced, opts = {}) {
  text = String(text || '').trim(); if (!text || busy) return; busy = true;
  push({ me: true, text });
  if (typeof window.INNO_LOG === 'function' && !opts.noLog) { try { Promise.resolve(window.INNO_LOG(text)).catch(() => {}); } catch (e) {} }
  const ty = typing();
  let res; try { res = opts.answer ? opts.answer() : reply(text, forced); } catch (e) { console.error('[Inno bot]', e); res = [{ text: lang() === 'ar' ? 'حصلت مشكلة صغيرة عندي. ممكن تعيد سؤالك؟' : 'A small hiccup on my side. Could you ask again?' }]; }
  for (let i = 0; i < res.length; i++) {
    await wait(Math.max(450, Math.min(1300, (res[i].text || '').length * 7)));
    ty.remove(); push(res[i]);
    if (i < res.length - 1) { msgsBox().append(ty); await wait(300); }
  }
  ty.remove(); busy = false; save();
}
function order(o) {
  const L = lang(), ar = L === 'ar', c = ctx();
  c.order = { lines: o.lines.map(x => `${x.name} — ${x.price}`), total: o.total };
  c.lines = o.lines.map(x => x.name); o.lines.forEach(x => addTopic(x.name));
  const text = (ar ? 'عايز أطلب من قسم البرامج:\n' : 'I would like to order from Software:\n') + c.order.lines.map((x, i) => `${i + 1}. ${x}`).join('\n') + '\n' + (ar ? 'الإجمالي (يبدأ من): ' : 'Total (from): ') + o.total;
  if (typeof window.INNO_LOG === 'function') { try { Promise.resolve(window.INNO_LOG(text)).catch(() => {}); } catch (e) {} }
  if (typeof window.INNO_ORDER === 'function') { try { Promise.resolve(window.INNO_ORDER({ lines: o.lines, total: o.total, lang: L })).catch(() => {}); } catch (e) {} }
  c.n++; c.offered = (c.offered || 0) + 1; c.lastOffer = c.n; c.awaiting = 'contact';
  return ask(text, null, { noLog: true, answer: () => [{
    text: (ar ? 'استلمت طلبك ✅ ده ملخّصه:\n' : 'Got your order ✅ Summary:\n') + c.order.lines.map((x, i) => `${i + 1}. ${x}`).join('\n') + '\n' + (ar ? 'الإجمالي (يبدأ من): ' : 'Total (from): ') + o.total +
      '\n\n' + (ar ? 'السعر النهائي بيتحدد حسب الفروع والمستخدمين والتكاملات والمدير هو اللي يأكده معاك. تحب أبعتلك أرقام التواصل عشان نكمّل الطلب؟' : 'The final price depends on branches, users and integrations, and the CEO confirms it. Shall I send you our contact details to continue?'),
    chips: [{ t: ar ? 'تمام، ابعت' : 'Yes, send', id: '_yes' }, { t: ar ? 'مش دلوقتي' : 'Not now', id: '_no' }] }] });
}
function welcome() {
  const ar = lang() === 'ar';
  return { text: I.t('u_hi') + (ar ? '\nأنا إينو، اسألني عن أي خدمة أو سعر، وأنا برد عليك في لحظتها.' : '\nI am Inno. Ask me about any service or price and I will reply instantly.'),
    chips: ['services', 'price', 'shop', 'marketing'].map(id => ({ t: byId[id].lab[ar ? 0 : 1], id })) };
}
function mount() {
  const box = msgsBox(), form = $('#chatForm'); if (!box || !form) return;
  box.replaceChildren();
  if (!st.msgs.length) { st.msgs.push(welcome()); save(); }
  st.msgs.forEach(paint);
  form.onsubmit = e => { e.preventDefault(); const inp = $('#chatIn'), v = inp.value.trim(); if (!v) return; inp.value = ''; ask(v); };
}
function reset() { st = { msgs: [], ctx: { n: 0, offered: 0, awaiting: null, topics: [], asked: [], order: null, name: '' } }; save(); mount(); }
const shown = new Set();
function addAdmin(id, text) { if (!text || shown.has(id)) return; shown.add(id); push({ text: String(text) }); }

window.INNO_BOT = { ask, order, reset, addAdmin, mount, FACTS };
mount();
})();
