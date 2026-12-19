function respond(statusCode, body) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    body: JSON.stringify(body),
  };
}

function header(event, name) {
  const headers = event.headers || {};
  const key = Object.keys(headers).find((item) => item.toLowerCase() === name);
  return key ? headers[key] : '';
}

function readBody(event) {
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body || '', 'base64').toString()
    : (event.body || '');
  if (!raw) return {};
  return JSON.parse(raw);
}

function validEndpoint(endpoint) {
  return typeof endpoint === 'string' && endpoint.startsWith('https://') && endpoint.length <= 2000;
}

function validKeys(keys) {
  return keys && typeof keys.p256dh === 'string' && typeof keys.auth === 'string'
    && keys.p256dh.length > 0 && keys.p256dh.length <= 200
    && keys.auth.length > 0 && keys.auth.length <= 100;
}

function dbFromEnv() {
  require('./firebaseUsage').createStore();
  return require('firebase-admin').firestore();
}

async function saveSubscription(db, uid, subscription) {
  const ref = db.collection('push_subscriptions').doc(uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const current = snap.exists ? snap.data() : { userId: uid, subscriptions: [] };
    const subscriptions = (current.subscriptions || []).filter((item) => item.endpoint !== subscription.endpoint);
    subscriptions.push(subscription);
    tx.set(ref, { userId: uid, optedIn: true, subscriptions });
  });
}

async function removeSubscription(db, uid, endpoint) {
  const ref = db.collection('push_subscriptions').doc(uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const current = snap.data();
    const subscriptions = endpoint
      ? (current.subscriptions || []).filter((item) => item.endpoint !== endpoint)
      : [];
    tx.set(ref, { userId: uid, optedIn: subscriptions.length > 0, subscriptions });
  });
}

async function handle(event, deps) {
  if (event.httpMethod === 'GET') {
    const publicKey = process.env.VAPID_PUBLIC_KEY || '';
    if (!publicKey) return respond(503, { error: 'Push is not configured' });
    return respond(200, { publicKey });
  }
  if (event.httpMethod !== 'POST') return respond(405, { error: 'Method not allowed' });

  const match = /^Bearer\s+(\S+)$/i.exec(header(event, 'authorization') || '');
  if (!match) return respond(401, { error: 'Sign in required' });
  let uid;
  try {
    uid = await deps.verifyIdToken(match[1]);
  } catch (error) {
    return respond(401, { error: 'Sign in required' });
  }
  if (!uid || typeof uid !== 'string') return respond(401, { error: 'Sign in required' });

  let body;
  try {
    body = readBody(event);
  } catch (error) {
    return respond(400, { error: 'Invalid JSON' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return respond(400, { error: 'Invalid JSON' });
  if (body.userId && body.userId !== uid) return respond(403, { error: 'Subscription is limited to the signed-in user' });

  if (body.operation === 'subscribe') {
    if (!validEndpoint(body.endpoint) || !validKeys(body.keys)) return respond(400, { error: 'Invalid subscription' });
    await deps.saveSubscription(uid, {
      endpoint: body.endpoint,
      keys: { p256dh: body.keys.p256dh, auth: body.keys.auth },
    });
    return respond(200, { optedIn: true });
  }
  if (body.operation === 'unsubscribe') {
    if (body.endpoint && !validEndpoint(body.endpoint)) return respond(400, { error: 'Invalid subscription' });
    await deps.removeSubscription(uid, body.endpoint || null);
    return respond(200, { optedIn: false });
  }
  return respond(400, { error: 'Unknown operation' });
}

function depsFromEnv() {
  const db = dbFromEnv();
  const store = require('./firebaseUsage').createStore();
  return {
    verifyIdToken: (token) => store.verifyIdToken(token),
    saveSubscription: (uid, subscription) => saveSubscription(db, uid, subscription),
    removeSubscription: (uid, endpoint) => removeSubscription(db, uid, endpoint),
  };
}

exports.handle = handle;
exports.saveSubscription = saveSubscription;
exports.removeSubscription = removeSubscription;
exports.handler = async (event) => {
  try {
    return await handle(event, depsFromEnv());
  } catch (error) {
    console.error('Push subscription failed:', error);
    return respond(500, { error: 'Push subscription failed' });
  }
};
