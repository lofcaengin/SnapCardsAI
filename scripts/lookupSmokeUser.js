#!/usr/bin/env node
// Prints the preview test account uid. Does not touch production.
const { requireSmokeProject } = require('./pushSmokeGuard');

const email = process.argv[2];
if (!email) {
  console.error('Usage: node scripts/lookupSmokeUser.js <email>');
  process.exit(1);
}

async function main() {
  requireSmokeProject();
  const admin = require('../netlify/functions/firebaseUsage').createStore() && require('firebase-admin');
  const user = await admin.auth().getUserByEmail(email);
  console.log(user.uid);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
