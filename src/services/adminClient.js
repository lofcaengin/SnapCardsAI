import { auth } from '../firebase/config';

export const ADMIN_USER_ID = 'foeOfqLP9FgBUZp27RxeWM429xf1';

export async function updateUserPremiumStatus(userId, isPremium, aiCredits) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required');
  const token = await user.getIdToken();
  const response = await fetch('/.netlify/functions/adminPremium', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ userId, isPremium, aiCredits }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Premium update failed');
  return true;
}
