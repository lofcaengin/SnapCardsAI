#!/usr/bin/env node
// Premium is server-controlled. This uses the same Admin SDK as the OpenAI function.
const { setPremium } = require('../netlify/functions/firebaseUsage');

const [uid, flag, creditsArg] = process.argv.slice(2);
if (!uid || (flag !== 'true' && flag !== 'false')) {
  console.error('Usage: node scripts/setPremium.js <uid> <true|false> [aiCredits]');
  process.exit(1);
}

const credits = creditsArg === undefined ? null : Number(creditsArg);
setPremium(uid, flag === 'true', credits)
  .then(() => {
    console.log(`Set ${uid} premium=${flag}`);
  })
  .catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
