#!/usr/bin/env node
// Reads preview smoke-test state. Does not send a notification.
const { smokeDb } = require('./pushSmokeGuard');

const uid = process.argv[2];
if (!uid) {
  console.error('Usage: node scripts/checkPushSmoke.js <uid>');
  process.exit(1);
}

async function main() {
  const { db, projectId } = smokeDb();
  const [subscription, notice] = await Promise.all([
    db.collection('push_subscriptions').doc(uid).get(),
    db.collection('difficult_word_notices').doc(uid).get(),
  ]);
  const sub = subscription.exists ? subscription.data() : null;
  const note = notice.exists ? notice.data() : null;
  console.log(JSON.stringify({
    projectId,
    uid,
    scheduleFlag: process.env.DIFFICULT_WORD_SCHEDULE || '',
    optedIn: Boolean(sub && sub.optedIn),
    subscriptions: sub && Array.isArray(sub.subscriptions) ? sub.subscriptions.length : 0,
    lastAcceptedAt: note && note.lastAcceptedAt || null,
    reservation: note && note.reservation ? {
      status: note.reservation.status,
      cardId: note.reservation.cardId,
      direction: note.reservation.direction,
      sent: Boolean(note.reservation.sent),
    } : null,
  }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
