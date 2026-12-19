#!/usr/bin/env node
// Preview-only VAPID keys. The private key stays in .vapid-preview.json, which git ignores.
const fs = require('fs');
const path = require('path');
const webpush = require('web-push');

const dest = path.join(__dirname, '..', '.vapid-preview.json');
if (fs.existsSync(dest) && process.argv[2] !== '--force') {
  console.error(`${dest} already exists. Pass --force to replace it.`);
  process.exit(1);
}

const keys = webpush.generateVAPIDKeys();
fs.writeFileSync(dest, JSON.stringify({
  VAPID_PUBLIC_KEY: keys.publicKey,
  VAPID_PRIVATE_KEY: keys.privateKey,
  VAPID_SUBJECT: 'mailto:reminders@snapcards.local',
}, null, 2));
fs.chmodSync(dest, 0o600);
console.log(`Wrote preview VAPID keys to ${dest}`);
console.log(`VAPID_PUBLIC_KEY=${keys.publicKey}`);
console.log('Put VAPID_PRIVATE_KEY only in server-side preview environment variables.');
