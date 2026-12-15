/* Connect the existing InnoCode pages to Firebase without a bundler. */
import './client-auth.js';
import {
  startInnoTracking,
  endInnoTracking,
  sendInnoSupportMessage,
  sendInnoOrder,
  listenInnoSupportMessages
} from './client-tracking.js';

const $ = (selector) => document.querySelector(selector);
const toast = (message) => {
  const node = $('#toast');
  if (!node) return;
  node.textContent = message;
  node.classList.add('on');
  clearTimeout(node._firebaseTimer);
  node._firebaseTimer = setTimeout(() => node.classList.remove('on'), 4200);
};

/* إينو (inno-bot.js) بيرد على العميل في لحظتها من غير سيرفر.
   هنا بنسجّل رسائل العميل والطلبات في Firebase عشان تظهر للفريق في لوحة التحكم،
   وأي رد يكتبه الفريق من اللوحة بيظهر للعميل في نفس الشات. لو Firebase فيه مشكلة الشات بيفضل شغال. */
window.INNO_LOG = (text) => sendInnoSupportMessage(text).catch((error) => {
  console.warn('[InnoCode Firebase] message log failed:', error);
});

/* الطلب بيتسجّل كمستند في orders (بيظهر في تبويب «الطلبات» في اللوحة وفي «طلباتي» عند العميل).
   بيرجّع {ok:true, id} أو {ok:false, error} عشان الصفحة تقول للعميل بصراحة إذا الطلب ماتسجّلش. */
window.INNO_ORDER = (order) => sendInnoOrder(order)
  .then((id) => ({ ok: true, id }))
  .catch((error) => { console.warn('[InnoCode Firebase] order log failed:', error); return { ok: false, error }; });

let unsubscribeMessages = null;
let trackedUid = null;
let starting = false;
let requestedUser = null;

async function startForUser(user) {
  requestedUser = user || null;
  if (starting) return;
  starting = true;
  try {
    while (requestedUser && requestedUser.uid !== trackedUid) {
      const target = requestedUser;
      if (typeof unsubscribeMessages === 'function') { unsubscribeMessages(); unsubscribeMessages = null; }
      await endInnoTracking();
      if (trackedUid && window.INNO_BOT) window.INNO_BOT.reset();
      // لا تبدأ جلسة لمستخدم قديم إذا تغيّر الحساب أثناء انتظار Firebase.
      if (!requestedUser || requestedUser.uid !== target.uid) continue;
      await startInnoTracking();
      trackedUid = target.uid;
      unsubscribeMessages = await listenInnoSupportMessages((items) => {
        // رسائل العميل بتتعرض محليًا؛ هنا بنضيف ردود الفريق بس من غير ما نمسح ردود إينو.
        items.forEach((item) => { if (item.sender === 'admin') window.INNO_BOT?.addAdmin(item.id, item.text); });
      });
    }
    if (!requestedUser && trackedUid) {
      if (typeof unsubscribeMessages === 'function') { unsubscribeMessages(); unsubscribeMessages = null; }
      await endInnoTracking();
      trackedUid = null;
      window.INNO_BOT?.reset();
    }
  } catch (error) {
    console.error('[InnoCode Firebase] tracking could not start:', error);
    toast('تعذر الاتصال بقاعدة البيانات. إينو شغال، لكن رسائلك مش هتوصل للفريق لحد ما الاتصال يرجع.');
  } finally {
    starting = false;
    if (requestedUser && requestedUser.uid !== trackedUid) startForUser(requestedUser);
  }
}

// البوابة بتبعت الحدث ده بعد ما المستخدم (عضو أو ضيف) يخلّص دخوله
if (window.INNO_AUTH?.user) startForUser(window.INNO_AUTH.user);
window.addEventListener('inno-auth-changed', (event) => startForUser(event.detail?.user));

window.addEventListener('pagehide', () => {
  if (typeof unsubscribeMessages === 'function') unsubscribeMessages();
});
