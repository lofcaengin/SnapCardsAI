function vapid() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:reminders@snapcards.local';
  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}

function createSender() {
  const keys = vapid();
  if (!keys) return null;
  const webpush = require('web-push');
  webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);
  return async function sendPush(subscription, payload) {
    const result = await webpush.sendNotification(subscription, JSON.stringify(payload));
    return { statusCode: result.statusCode };
  };
}

module.exports = { vapid, createSender };
