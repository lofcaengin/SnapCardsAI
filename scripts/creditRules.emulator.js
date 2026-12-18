// Signed-in client versus the Firestore rules, then the function against the same emulator.
const { handle } = require('../netlify/functions/openai');
const { createStore, setPremium } = require('../netlify/functions/firebaseUsage');

const projectId = process.env.FIREBASE_PROJECT_ID || 'demo-cards';
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8180';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9199';
process.env.FIRESTORE_EMULATOR_HOST = firestoreHost;
process.env.FIREBASE_AUTH_EMULATOR_HOST = authHost;
process.env.FIREBASE_PROJECT_ID = projectId;

const base = `http://${firestoreHost}/v1/projects/${projectId}/databases/(default)/documents`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function signUp(email) {
  const response = await fetch(
    `http://${authHost}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'tester-pass-1', returnSecureToken: true }),
    }
  );
  const body = await response.json();
  assert(body.localId && body.idToken, `Could not sign up ${email}: ${JSON.stringify(body)}`);
  return { uid: body.localId, token: body.idToken };
}

async function clientWrite(token, method, path, fields, status) {
  const response = await fetch(`${base}/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: fields ? JSON.stringify({ fields }) : undefined,
  });
  const text = await response.text();
  assert(
    response.status === status,
    `${method} ${path} returned ${response.status}, expected ${status}: ${text}`
  );
}

function stringField(value) {
  return { stringValue: value };
}
function integerField(value) {
  return { integerValue: String(value) };
}
function booleanField(value) {
  return { booleanValue: value };
}

async function main() {
  const learner = await signUp(`learner-${Date.now()}@example.com`);
  const store = createStore();
  const admin = require('firebase-admin');
  const db = admin.firestore();

  const selfGrant = await fetch(`${base}/users?documentId=${learner.uid}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${learner.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        aiCredits: integerField(100),
        textCredits: integerField(100),
        isPremium: booleanField(true),
      },
    }),
  });
  assert(selfGrant.status === 403, `create with credits returned ${selfGrant.status}`);

  const created = await fetch(`${base}/users?documentId=${learner.uid}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${learner.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { nickname: stringField('learner') } }),
  });
  assert(created.status === 200, `profile create failed (${created.status}) ${await created.text()}`);

  await clientWrite(
    learner.token,
    'PATCH',
    `users/${learner.uid}?updateMask.fieldPaths=aiCredits&updateMask.fieldPaths=isPremium&updateMask.fieldPaths=lastCreditReset&updateMask.fieldPaths=textCredits`,
    {
      aiCredits: integerField(100),
      textCredits: integerField(100),
      isPremium: booleanField(true),
      lastCreditReset: { timestampValue: '2000-01-01T00:00:00Z' },
    },
    403
  );

  await clientWrite(learner.token, 'DELETE', `users/${learner.uid}`, null, 403);

  await db.collection('flashcard_sets').doc('set-a').set({
    userId: learner.uid,
    name: 'Old',
    language: 'German',
  });
  await db.collection('flashcard_sets').doc('set-b').set({
    userId: learner.uid,
    name: 'Refund',
    language: 'German',
  });

  const renamed = await fetch(
    `${base}/flashcard_sets/set-a?updateMask.fieldPaths=name`,
    {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${learner.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { name: stringField('New') } }),
    }
  );
  assert(renamed.status === 200, `set rename failed (${renamed.status}) ${await renamed.text()}`);

  const deps = {
    verifyIdToken: (token) => store.verifyIdToken(token),
    reserveGenerate: store.reserveGenerate,
    refundGenerate: store.refundGenerate,
    reserveTranslate: store.reserveTranslate,
    generate: async () => [{ word: 'der Tisch', english_translation: 'the table' }],
    translate: async (word) => ({ word, english_translation: 'mock' }),
  };

  const generated = await handle({
    httpMethod: 'POST',
    headers: { Authorization: `Bearer ${learner.token}` },
    body: JSON.stringify({
      operation: 'generate',
      prompt: 'kitchen utensils',
      targetLanguage: 'German',
      setId: 'set-a',
    }),
  }, deps);
  assert(generated.statusCode === 200, `generate failed ${generated.body}`);
  assert(JSON.parse(generated.body).cards[0].word === 'der Tisch', 'mock card missing');

  const afterSpend = (await db.collection('users').doc(learner.uid).get()).data();
  assert(afterSpend.aiCredits === 2, `expected 2 AI credits after spend, got ${afterSpend.aiCredits}`);
  assert(afterSpend.textCredits === 3, `text credits changed on generate: ${afterSpend.textCredits}`);
  assert(afterSpend.isPremium === false, 'generate flipped premium');
  assert(afterSpend.nickname === 'learner', 'server write dropped the profile field');
  const usage = (await db.collection('ai_usage').doc('set-a').get()).data();
  assert(usage.used === true, 'generate did not mark the set used');

  await clientWrite(
    learner.token,
    'PATCH',
    'ai_usage/set-a?updateMask.fieldPaths=used&updateMask.fieldPaths=textWordsRemaining',
    { used: booleanField(false), textWordsRemaining: integerField(30) },
    403
  );
  await clientWrite(learner.token, 'DELETE', 'ai_usage/set-a', null, 403);
  const recreated = await fetch(`${base}/ai_usage?documentId=set-a`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${learner.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { used: booleanField(false) } }),
  });
  assert(recreated.status === 403, `recreate usage returned ${recreated.status}`);
  assert((await db.collection('ai_usage').doc('set-a').get()).data().used === true, 'usage was reset');

  const nickname = await fetch(
    `${base}/users/${learner.uid}?updateMask.fieldPaths=nickname`,
    {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${learner.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { nickname: stringField('still-learner') } }),
    }
  );
  assert(nickname.status === 200, `profile edit failed (${nickname.status})`);

  deps.generate = async () => {
    throw new Error('mock failure');
  };
  const failed = await handle({
    httpMethod: 'POST',
    headers: { Authorization: `Bearer ${learner.token}` },
    body: JSON.stringify({
      operation: 'generate',
      prompt: 'refund me',
      targetLanguage: 'German',
      setId: 'set-b',
    }),
  }, deps);
  assert(failed.statusCode === 502, `failed generate returned ${failed.statusCode}`);
  const afterRefund = (await db.collection('users').doc(learner.uid).get()).data();
  assert(afterRefund.aiCredits === 2, `refund did not restore the credit, got ${afterRefund.aiCredits}`);
  const refundedUsage = await db.collection('ai_usage').doc('set-b').get();
  assert(!refundedUsage.exists || refundedUsage.data().used === false, 'refund left the set used');

  deps.translate = async (word) => ({ word, english_translation: 'mock' });
  const firstWord = await handle({
    httpMethod: 'POST',
    headers: { Authorization: `Bearer ${learner.token}` },
    body: JSON.stringify({
      operation: 'translate',
      word: 'Tisch',
      sentence: 'Der Tisch ist neu.',
      targetLanguage: 'German',
      siteLanguage: 'English',
      setId: 'set-b',
    }),
  }, deps);
  assert(firstWord.statusCode === 200, `translate failed ${firstWord.body}`);
  assert(JSON.parse(firstWord.body).translation.english_translation === 'mock', 'mock translation missing');
  const secondWord = await handle({
    httpMethod: 'POST',
    headers: { Authorization: `Bearer ${learner.token}` },
    body: JSON.stringify({
      operation: 'translate',
      word: 'geht',
      sentence: 'Er geht.',
      targetLanguage: 'German',
      siteLanguage: 'English',
      setId: 'set-b',
    }),
  }, deps);
  assert(secondWord.statusCode === 200, `second translate failed ${secondWord.body}`);
  const afterText = (await db.collection('users').doc(learner.uid).get()).data();
  assert(afterText.textCredits === 2, `two translations spent ${3 - afterText.textCredits} text credits`);
  assert(afterText.aiCredits === 2, 'translation changed AI credits');

  const blocked = await signUp(`blocked-${Date.now()}@example.com`);
  await db.collection('users').doc(blocked.uid).set({
    aiCredits: 0,
    textCredits: 0,
    isPremium: false,
    lastCreditReset: new Date(),
    nickname: 'blocked',
  });
  await db.collection('flashcard_sets').doc('set-c').set({ userId: blocked.uid, name: 'Empty', language: 'German' });
  await db.collection('ai_usage').doc('set-c').set({ used: true });
  await clientWrite(
    blocked.token,
    'PATCH',
    `users/${blocked.uid}?updateMask.fieldPaths=aiCredits&updateMask.fieldPaths=isPremium`,
    { aiCredits: integerField(30), isPremium: booleanField(true) },
    403
  );
  await clientWrite(blocked.token, 'DELETE', `users/${blocked.uid}`, null, 403);
  await clientWrite(blocked.token, 'DELETE', 'ai_usage/set-c', null, 403);
  const denied = await handle({
    httpMethod: 'POST',
    headers: { Authorization: `Bearer ${blocked.token}` },
    body: JSON.stringify({
      operation: 'generate',
      prompt: 'kitchen',
      targetLanguage: 'German',
      setId: 'set-c',
    }),
  }, deps);
  assert(denied.statusCode === 403, `zero-credit generate returned ${denied.statusCode}`);
  const stillBlocked = (await db.collection('users').doc(blocked.uid).get()).data();
  assert(stillBlocked.aiCredits === 0 && stillBlocked.isPremium === false, 'denied call changed entitlements');
  assert((await db.collection('ai_usage').doc('set-c').get()).data().used === true, 'denied call cleared usage');

  await db.collection('flashcard_sets').doc('set-slow').set({
    userId: learner.uid,
    name: 'Slow',
    language: 'German',
  });
  const beforeSlow = (await db.collection('users').doc(learner.uid).get()).data().aiCredits;
  const slow = await handle({
    httpMethod: 'POST',
    headers: { Authorization: `Bearer ${learner.token}` },
    body: JSON.stringify({
      operation: 'generate',
      prompt: 'slow kitchen',
      targetLanguage: 'German',
      setId: 'set-slow',
    }),
  }, {
    ...deps,
    generateDeadlineMs: 50,
    generate: () => new Promise(() => {}),
  });
  assert(slow.statusCode === 502, `slow generate returned ${slow.statusCode}`);
  const afterSlow = (await db.collection('users').doc(learner.uid).get()).data();
  assert(afterSlow.aiCredits === beforeSlow, `slow generate kept ${afterSlow.aiCredits}, expected ${beforeSlow}`);
  const slowUsage = await db.collection('ai_usage').doc('set-slow').get();
  assert(!slowUsage.exists || slowUsage.data().used === false, 'slow generate left the set used');
  const retried = await handle({
    httpMethod: 'POST',
    headers: { Authorization: `Bearer ${learner.token}` },
    body: JSON.stringify({
      operation: 'generate',
      prompt: 'slow kitchen',
      targetLanguage: 'German',
      setId: 'set-slow',
    }),
  }, {
    ...deps,
    generate: async () => [{ word: 'der Stuhl', english_translation: 'the chair' }],
  });
  assert(retried.statusCode === 200, `retry after timeout returned ${retried.statusCode}`);
  assert((await db.collection('users').doc(learner.uid).get()).data().aiCredits === beforeSlow - 1, 'retry did not spend the restored credit');
  assert((await db.collection('ai_usage').doc('set-slow').get()).data().used === true, 'retry did not mark the set used');

  await setPremium(blocked.uid, true);
  const granted = (await db.collection('users').doc(blocked.uid).get()).data();
  assert(granted.isPremium === true && granted.aiCredits === 30 && granted.textCredits === 30, 'admin premium write did not stick');
  await clientWrite(
    blocked.token,
    'PATCH',
    `users/${blocked.uid}?updateMask.fieldPaths=isPremium&updateMask.fieldPaths=aiCredits`,
    { isPremium: booleanField(false), aiCredits: integerField(100) },
    403
  );
  const stillPremium = (await db.collection('users').doc(blocked.uid).get()).data();
  assert(stillPremium.isPremium === true && stillPremium.aiCredits === 30, 'client overwrote the admin premium write');

  console.log('Credit rules held. Spend, refund, timeout, and mocked generation and translation worked.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
