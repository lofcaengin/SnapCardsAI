#!/usr/bin/env node
// One-off server-side send for one preview test account. Not an HTTP endpoint.
const { deliverDifficultWord } = require('../netlify/functions/difficultWords');
const { createSender } = require('../netlify/functions/webPush');
const { smokeDb } = require('./pushSmokeGuard');

const uid = process.argv[2];
if (!uid) {
  console.error('Usage: node scripts/sendDifficultWord.js <uid>');
  process.exit(1);
}

async function main() {
  const sendPush = createSender();
  if (!sendPush) throw new Error('VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are required');
  const { db, projectId } = smokeDb();
  const result = await deliverDifficultWord(db, uid, { sendPush });
  console.log(JSON.stringify({ projectId, uid, ...result }, null, 2));
  if (!result.sent && result.reason !== 'cap') process.exit(2);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
