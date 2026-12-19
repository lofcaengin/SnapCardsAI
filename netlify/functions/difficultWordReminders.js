const { deliverDifficultWord } = require('./difficultWords');
const { createSender } = require('./webPush');

async function runReminders(db, { now = new Date(), sendPush } = {}) {
  const sender = sendPush || createSender();
  if (!sender) return { ran: false, reason: 'unconfigured' };
  const snap = await db.collection('push_subscriptions').where('optedIn', '==', true).get();
  const results = [];
  for (const doc of snap.docs) {
    const userId = doc.id;
    try {
      results.push({ userId, ...(await deliverDifficultWord(db, userId, { now, sendPush: sender })) });
    } catch (error) {
      console.error('Difficult-word reminder failed:', userId, error);
      results.push({ userId, sent: false, reason: 'error' });
    }
  }
  return { ran: true, results };
}

exports.runReminders = runReminders;
exports.handler = async (event) => {
  if (process.env.DIFFICULT_WORD_SCHEDULE !== 'on') {
    return { statusCode: 200, body: JSON.stringify({ ran: false, reason: 'schedule-off' }) };
  }
  const scheduled = event && (event.headers || {})['x-nf-event'] === 'schedule';
  const body = event && event.body ? event.body : '';
  const looksScheduled = scheduled || (typeof body === 'string' && body.includes('next_run'));
  if (!looksScheduled) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Scheduled caller only' }) };
  }
  try {
    require('./firebaseUsage').createStore();
    const db = require('firebase-admin').firestore();
    const result = await runReminders(db);
    return { statusCode: 200, body: JSON.stringify({ ran: result.ran, count: (result.results || []).length }) };
  } catch (error) {
    console.error('Difficult-word schedule failed:', error);
    return { statusCode: 500, body: JSON.stringify({ error: 'Reminder run failed' }) };
  }
};
