import { auth } from '../firebase/config';
import { DEMO_MODE } from '../demo/demoMode';
import * as demo from '../demo/demoServices';

export function isInstalledPwa() {
  if (typeof window === 'undefined') return false;
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  return Boolean(standalone || window.navigator.standalone);
}

function urlBase64ToUint8Array(value) {
  const padding = '='.repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

async function authed(body) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required');
  const token = await user.getIdToken();
  const response = await fetch('/.netlify/functions/push', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Push request failed');
  return payload;
}

async function registration() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Push is unavailable');
  }
  return navigator.serviceWorker.register('/sw.js');
}

export async function currentPushEndpoint() {
  if (DEMO_MODE) return demo.currentPushEndpoint(...arguments);
  if (!('serviceWorker' in navigator)) return null;
  const ready = await navigator.serviceWorker.getRegistration('/sw.js');
  if (!ready) return null;
  const subscription = await ready.pushManager.getSubscription();
  return subscription ? subscription.endpoint : null;
}

export async function enableReminders() {
  if (DEMO_MODE) return demo.enableReminders(...arguments);
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('Notifications were not allowed');
  const keyResponse = await fetch('/.netlify/functions/push');
  const keyPayload = await keyResponse.json().catch(() => ({}));
  if (!keyResponse.ok || !keyPayload.publicKey) throw new Error(keyPayload.error || 'Push is not configured');
  const ready = await registration();
  const subscription = await ready.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(keyPayload.publicKey),
  });
  const json = subscription.toJSON();
  await authed({
    operation: 'subscribe',
    endpoint: json.endpoint,
    keys: json.keys,
  });
}

export async function disableReminders() {
  if (DEMO_MODE) return demo.disableReminders(...arguments);
  const ready = await navigator.serviceWorker.getRegistration('/sw.js');
  const subscription = ready ? await ready.pushManager.getSubscription() : null;
  if (subscription) await subscription.unsubscribe();
  await authed({
    operation: 'unsubscribe',
    endpoint: subscription ? subscription.endpoint : undefined,
  });
}
