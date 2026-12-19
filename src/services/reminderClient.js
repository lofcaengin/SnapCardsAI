import { auth } from '../firebase/config';

async function authed(path, options = {}) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required');
  const token = await user.getIdToken();
  const response = await fetch(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Reminder request failed');
  return payload;
}

export async function loadReminderQueue() {
  const payload = await authed('/.netlify/functions/reminders');
  return Array.isArray(payload.queue) ? payload.queue : [];
}

export async function markReminderPresented(cardId) {
  await authed('/.netlify/functions/reminders', {
    method: 'POST',
    body: JSON.stringify({ operation: 'presented', cardId }),
  });
}
