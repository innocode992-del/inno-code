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
      if (trackedUid && messagesBox) messagesBox.innerHTML = welcomeHTML;
      // لا تبدأ جلسة لمستخدم قديم إذا تغيّر الحساب أثناء انتظار Firebase.
      if (!requestedUser || requestedUser.uid !== target.uid) continue;
      await startInnoTracking();
      trackedUid = target.uid;
      unsubscribeMessages = await listenInnoSupportMessages((items) => {
        if (!items.length) return;
        messagesBox.replaceChildren();
        for (const item of items) appendMessage(item.text, item.sender);
        messagesBox.scrollTop = messagesBox.scrollHeight;
      });
    }
    if (!requestedUser && trackedUid) {
      if (typeof unsubscribeMessages === 'function') { unsubscribeMessages(); unsubscribeMessages = null; }
      await endInnoTracking();
      trackedUid = null;
      if (messagesBox) messagesBox.innerHTML = welcomeHTML;
    }
  } catch (error) {
    console.error('[InnoCode Firebase] tracking could not start:', error);
    toast('تعذر الاتصال بقاعدة البيانات. راجع اتصال الإنترنت وصلاحيات Firestore للمستخدم الحالي.');
  } finally {
    starting = false;
    if (requestedUser && requestedUser.uid !== trackedUid) startForUser(requestedUser);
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
