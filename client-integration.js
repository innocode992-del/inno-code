/* Connect the existing InnoCode pages to Firebase without a bundler. */
import './client-auth.js';
import {
  startInnoTracking,
  endInnoTracking,
  sendInnoSupportMessage,
  listenInnoSupportMessages
} from './client-tracking.js';

const $ = (selector) => document.querySelector(selector);
const form = $('#chatForm');
const input = $('#chatIn');
const messagesBox = $('#msgs');
const toast = (message) => {
  const node = $('#toast');
  if (!node) return;
  node.textContent = message;
  node.classList.add('on');
  clearTimeout(node._firebaseTimer);
  node._firebaseTimer = setTimeout(() => node.classList.remove('on'), 4200);
};

function appendMessage(message, sender) {
  const node = document.createElement('div');
  node.className = sender === 'admin' ? 'm' : 'm me';
  node.textContent = String(message || '');
  messagesBox.append(node);
}

const welcomeHTML = messagesBox ? messagesBox.innerHTML : '';
let unsubscribeMessages = null;
let trackedUid = null;
let starting = false;

async function startForUser(user) {
  if (!user || starting || user.uid === trackedUid) return;
  starting = true;
  try {
    // لو المستخدم اتغيّر (ضيف ← عضو مثلاً) نقفل التتبع القديم ونبدأ من جديد
    if (typeof unsubscribeMessages === 'function') { unsubscribeMessages(); unsubscribeMessages = null; }
    await endInnoTracking();
    if (trackedUid && messagesBox) messagesBox.innerHTML = welcomeHTML; // لا تظهر رسائل مستخدم سابق
    await startInnoTracking();
    trackedUid = user.uid;
    unsubscribeMessages = await listenInnoSupportMessages((items) => {
      if (!items.length) return; // Keep the original welcome message until the first chat message.
      messagesBox.replaceChildren();
      for (const item of items) appendMessage(item.text, item.sender);
      messagesBox.scrollTop = messagesBox.scrollHeight;
    });
  } catch (error) {
    console.error('[InnoCode Firebase] tracking could not start:', error);
    toast('تعذر الاتصال بخدمة الموقع. تأكد من تفعيل Google وAnonymous وEmail/Password في Firebase Authentication ونشر قواعد Firestore.');
  } finally {
    starting = false;
  }
}

// البوابة بتبعت الحدث ده بعد ما المستخدم (عضو أو ضيف) يخلّص دخوله
if (window.INNO_AUTH?.user) startForUser(window.INNO_AUTH.user);
window.addEventListener('inno-auth-changed', (event) => startForUser(event.detail?.user));

// Capture before the old demo handler so only the real Firebase chat is used.
form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  event.stopImmediatePropagation();
  const text = input?.value.trim();
  if (!text) return;
  input.value = '';
  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = true;
  try {
    await sendInnoSupportMessage(text);
  } catch (error) {
    console.error('[InnoCode Firebase] message send failed:', error);
    toast(error?.code === 'permission-denied'
      ? 'قواعد Firestore لا تسمح بإرسال الرسالة. راجع ملف firestore.rules.'
      : 'لم يتم إرسال الرسالة. تأكد من اتصال الإنترنت وإعدادات Firebase.');
    if (input) input.value = text;
  } finally {
    if (button) button.disabled = false;
    input?.focus();
  }
}, true);

window.addEventListener('pagehide', () => {
  if (typeof unsubscribeMessages === 'function') unsubscribeMessages();
});
