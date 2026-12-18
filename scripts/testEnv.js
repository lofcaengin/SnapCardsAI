#!/usr/bin/env node
// One command for local browser testing. Emulators stay on 127.0.0.1.
const { spawn } = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');

const root = path.join(__dirname, '..');
const dir = path.join(root, '.emulator');
const statePath = path.join(dir, 'state.json');
const projectId = 'demo-cards';
const authPort = Number(process.env.TEST_AUTH_PORT) || 9099;
const firestorePort = Number(process.env.TEST_FIRESTORE_PORT) || 8080;
const appPort = Number(process.env.TEST_APP_PORT) || 3000;
const email = 'tester@example.com';
const password = 'tester-pass-1';
const jarUrl = 'https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar';

const started = { firestore: false, authPid: null, app: null };
let stopping = false;

function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' });
    const finish = (open) => {
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(300);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitUntil(label, check, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let lastError = 'not ready';
  while (Date.now() < deadline) {
    try {
      if (await check()) return;
    } catch (error) {
      lastError = error.message;
    }
    await sleep(500);
  }
  throw new Error(`${label} was not ready within ${timeoutMs / 1000}s (${lastError})`);
}

function killPid(pid) {
  if (!pid) return;
  try { process.kill(-pid, 'SIGTERM'); } catch (error) {
    try { process.kill(pid, 'SIGTERM'); } catch (inner) { /* already gone */ }
  }
}

function firestoreContainer() {
  return `firestore-emu-${firestorePort}`;
}

function stopFirestore(name = firestoreContainer()) {
  spawn('docker', ['rm', '-f', name], { stdio: 'ignore' });
}

function shutdown(code) {
  if (stopping) return;
  stopping = true;
  if (started.app) started.app.kill('SIGTERM');
  killPid(started.authPid);
  if (started.firestore) stopFirestore();
  setTimeout(() => process.exit(code), 300);
}

function readState() {
  try {
    return JSON.parse(fs.readFileSync(statePath, 'utf8'));
  } catch (error) {
    return null;
  }
}

function writeState() {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(statePath, JSON.stringify({
    firestore: started.firestore,
    firestoreContainer: started.firestore ? firestoreContainer() : null,
    authPid: started.authPid,
    appPid: started.app && started.app.pid,
  }));
}

if (process.argv[2] === 'stop') {
  const state = readState() || {};
  killPid(state.authPid);
  killPid(state.appPid);
  if (state.firestore) stopFirestore(state.firestoreContainer || 'firestore-emu');
  console.log('Stopped the local test environment.');
  process.exit(0);
}

function firestoreDb() {
  process.env.FIRESTORE_EMULATOR_HOST = `127.0.0.1:${firestorePort}`;
  process.env.FIREBASE_PROJECT_ID = projectId;
  const admin = require('firebase-admin');
  if (!admin.apps.length) admin.initializeApp({ projectId });
  return admin.firestore();
}

async function rulesEnforced() {
  const url = `http://127.0.0.1:${firestorePort}/v1/projects/${projectId}/databases/(default)/documents/flashcard_sets?documentId=rules-probe`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { name: { stringValue: 'probe' } } }),
  });
  if (response.ok) {
    await fetch(
      `http://127.0.0.1:${firestorePort}/v1/projects/${projectId}/databases/(default)/documents/flashcard_sets/rules-probe`,
      { method: 'DELETE' }
    );
    return false;
  }
  return response.status === 403 || response.status === 401;
}

async function seed(uid) {
  const db = firestoreDb();
  const now = new Date();
  await db.collection('users').doc(uid).set({
    aiCredits: 2,
    textCredits: 1,
    isPremium: false,
    lastCreditReset: now,
    createdAt: now,
  });

  const sets = [
    { id: 'kitchen', name: 'Küche', cardCount: 3 },
    { id: 'reise', name: 'Reise', cardCount: 2 },
    { id: 'neu', name: 'Neu', cardCount: 0 },
    { id: 'payments', name: 'Payments', cardCount: 6 },
  ];
  for (const set of sets) {
    await db.collection('flashcard_sets').doc(set.id).set({
      name: set.name,
      language: 'German',
      userId: uid,
      cardCount: set.cardCount,
      createdAt: now,
      updatedAt: now,
    });
  }

  const cards = [
    ['kitchen-tisch', 'kitchen', 'der Tisch', 'the table', 'Der Tisch ist neu.', 'The table is new.'],
    ['kitchen-stuhl', 'kitchen', 'der Stuhl', 'the chair', 'Der Stuhl ist bequem.', 'The chair is comfortable.'],
    ['kitchen-messer', 'kitchen', 'das Messer', 'the knife', 'Das Messer ist scharf.', 'The knife is sharp.'],
    ['reise-zug', 'reise', 'der Zug', 'the train', 'Der Zug kommt.', 'The train is coming.'],
    ['reise-fahrkarte', 'reise', 'die Fahrkarte', 'the ticket', 'Ich kaufe eine Fahrkarte.', 'I am buying a ticket.'],
    ['pay-zahlung', 'payments', 'die Zahlung', 'payment', 'Die Zahlung muss bis Ende der Woche erfolgen.', 'The payment must be made by the end of the week.'],
    ['pay-rechnung', 'payments', 'die Rechnung', 'the invoice', 'Bitte senden Sie die Rechnung an unsere Buchhaltung.', 'Please send the invoice to our accounting department.'],
    ['pay-konto', 'payments', 'das Konto', 'account', 'Bitte überweisen Sie das Geld auf unser Geschäftskonto.', 'Please transfer the money to our business account.'],
    ['pay-vertrag', 'payments', 'der Vertrag', 'contract', 'Wir müssen den Vertrag vor dem Treffen überprüfen.', 'We need to review the contract before the meeting.'],
    ['pay-kredit', 'payments', 'der Kredit', 'loan', 'Die Bank hat uns einen Kredit für die Expansion bewilligt.', 'The bank approved a loan for our expansion.'],
    ['pay-bonus', 'payments', 'die Bonuszahlung', 'bonus payment', 'Die Bonuszahlung erfolgt im Dezember.', 'The bonus payment is made in December.'],
  ];
  for (const [id, setId, word, translation, nativeSentence, englishSentence] of cards) {
    await db.collection('flashcards').doc(id).set({
      setId,
      userId: uid,
      word,
      english_translation: translation,
      example_sentence_native: nativeSentence,
      example_sentence_english: englishSentence,
      createdAt: now,
      updatedAt: now,
    });
  }

  await db.collection('card_mastery').doc(`${uid}_kitchen`).set({
    cards: {
      'kitchen-tisch': { successCount: 3, lastResponse: 'knew' },
      'kitchen-stuhl': { successCount: 3, lastResponse: 'knew' },
      'kitchen-messer': { successCount: 1, lastResponse: 'guessed' },
    },
  });
  await db.collection('card_mastery').doc(`${uid}_reise`).set({
    cards: {
      'reise-zug': { successCount: 0, lastResponse: 'missed' },
      'reise-fahrkarte': { successCount: 0.5, lastResponse: 'guessed' },
    },
  });
}

function findJar() {
  const candidates = [
    path.join(dir, 'cloud-firestore-emulator.jar'),
    '/tmp/cloud-firestore-emulator.jar',
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

async function ensureJar() {
  const found = findJar();
  if (found) return found;
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, 'cloud-firestore-emulator.jar');
  const response = await fetch(jarUrl, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`Could not download the Firestore emulator (${response.status})`);
  fs.writeFileSync(dest, Buffer.from(await response.arrayBuffer()));
  return dest;
}

function startAuth() {
  fs.mkdirSync(dir, { recursive: true });
  const log = fs.openSync(path.join(dir, 'auth.log'), 'a');
  const configPath = path.join(dir, 'firebase.json');
  fs.writeFileSync(configPath, JSON.stringify({
    emulators: {
      auth: { host: '127.0.0.1', port: authPort },
      ui: { enabled: false },
      singleProjectMode: true,
    },
  }));
  const child = spawn('npx', [
    '--yes', 'firebase-tools@13.34.0',
    '--config', configPath,
    'emulators:start', '--only', 'auth', '--project', projectId,
  ], {
    cwd: root,
    detached: true,
    stdio: ['ignore', log, log],
  });
  child.unref();
  started.authPid = child.pid;
  writeState();
}

function docker(args) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', args, { stdio: 'inherit' });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`docker ${args[0]} failed`))));
  });
}

async function startFirestore(jar) {
  const rulesPath = path.join(root, 'firestore.rules');
  await docker([
    'run', '-d', '--name', firestoreContainer(),
    '-p', `${firestorePort}:8080`,
    '-v', `${jar}:/emu.jar:ro`,
    '-v', `${rulesPath}:/firestore.rules:ro`,
    'eclipse-temurin:17-jre',
    'java', '-jar', '/emu.jar',
    '--host', '0.0.0.0',
    '--port', '8080',
    '--rules', '/firestore.rules',
    '--project_id', projectId,
    '--single_project_mode',
  ]);
  started.firestore = true;
  writeState();
}

async function createUser() {
  const signUp = await fetch(
    `http://127.0.0.1:${authPort}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const body = await signUp.json();
  if (!body.localId) throw new Error(`Could not create ${email}: ${JSON.stringify(body)}`);
  return body.localId;
}

async function main() {
  fs.mkdirSync(dir, { recursive: true });
  if (await portOpen(appPort)) {
    throw new Error(`Port ${appPort} is already in use.`);
  }

  if ((await portOpen(firestorePort)) && !(await rulesEnforced())) {
    throw new Error(`Firestore on port ${firestorePort} is not enforcing firestore.rules. Stop it, then run this again.`);
  }
  if (!(await portOpen(firestorePort))) {
    const jar = await ensureJar();
    await startFirestore(jar);
  }
  await waitUntil('Firestore', async () => {
    const response = await fetch(`http://127.0.0.1:${firestorePort}/`);
    return response.status < 500;
  }, 30000);
  if (!(await rulesEnforced())) {
    throw new Error('Firestore is not enforcing firestore.rules.');
  }

  if (!(await portOpen(authPort))) startAuth();
  await waitUntil('Auth', async () => {
    const response = await fetch(`http://127.0.0.1:${authPort}/`);
    return response.status < 500;
  }, 90000);

  const clearedAuth = await fetch(
    `http://127.0.0.1:${authPort}/emulator/v1/projects/${projectId}/accounts`,
    { method: 'DELETE' }
  );
  if (!clearedAuth.ok) throw new Error(`Could not reset Auth emulator users (${clearedAuth.status})`);
  const clearedStore = await fetch(
    `http://127.0.0.1:${firestorePort}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
    { method: 'DELETE' }
  );
  if (!clearedStore.ok) throw new Error(`Could not reset Firestore (${clearedStore.status})`);

  const uid = await createUser();
  await seed(uid);

  console.log('\nTest environment ready');
  console.log(`  App:      http://localhost:${appPort}`);
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
  console.log('  Sets:     Küche and Reise (legacy points, no schedule), Neu (empty), Payments (long sentences)');
  console.log('  Credits:  2 AI, 1 text');
  console.log('  OpenAI:   mocked');
  console.log('  Rules:    firestore.rules');
  console.log('  Stop:     npm run test:ui:stop\n');

  started.app = spawn('npm', ['start'], {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      BROWSER: 'none',
      PORT: String(appPort),
      REACT_APP_USE_FIREBASE_EMULATOR: 'true',
      REACT_APP_MOCK_OPENAI: 'true',
      REACT_APP_FIREBASE_API_KEY: `AIza${'A'.repeat(35)}`,
      REACT_APP_FIREBASE_AUTH_DOMAIN: 'demo-cards.firebaseapp.com',
      REACT_APP_FIREBASE_PROJECT_ID: projectId,
      REACT_APP_FIREBASE_STORAGE_BUCKET: 'demo-cards.appspot.com',
      REACT_APP_FIREBASE_MESSAGING_SENDER_ID: '0',
      REACT_APP_FIREBASE_APP_ID: '1:0:web:demo',
      REACT_APP_FIREBASE_AUTH_EMULATOR_HOST: `127.0.0.1:${authPort}`,
      REACT_APP_FIRESTORE_EMULATOR_HOST: `127.0.0.1:${firestorePort}`,
    },
  });
  writeState();
  started.app.on('exit', (code) => shutdown(code || 0));
  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
}

main().catch((error) => {
  console.error(error.message);
  shutdown(1);
});
