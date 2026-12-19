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

async function handle(event, deps) {
  const match = /^Bearer\s+(\S+)$/i.exec(header(event, 'authorization') || '');
  if (!match) return respond(401, { error: 'Sign in required' });
  let uid;
  try {
    uid = await deps.verifyIdToken(match[1]);
  } catch (error) {
    return respond(401, { error: 'Sign in required' });
  }
  if (!uid || typeof uid !== 'string') return respond(401, { error: 'Sign in required' });

  if (event.httpMethod === 'GET') {
    const queue = await deps.listEligibleReminders(uid);
    return respond(200, { queue });
  }
  if (event.httpMethod !== 'POST') return respond(405, { error: 'Method not allowed' });

  let body;
  try {
    body = readBody(event);
  } catch (error) {
    return respond(400, { error: 'Invalid JSON' });
  }
  if (!body || body.operation !== 'presented' || typeof body.cardId !== 'string') {
    return respond(400, { error: 'Invalid reminder update' });
  }
  const result = await deps.markCardPresented(uid, body.cardId);
  if (!result.marked) return respond(403, { error: 'That card is not available' });
  return respond(200, { marked: true });
}

function depsFromEnv() {
  const store = require('./firebaseUsage').createStore();
  const db = require('firebase-admin').firestore();
  const words = require('./difficultWords');
  return {
    verifyIdToken: (token) => store.verifyIdToken(token),
    listEligibleReminders: (uid) => words.listEligibleReminders(db, uid),
    markCardPresented: (uid, cardId) => words.markCardPresented(db, uid, cardId),
  };
}

exports.handle = handle;
exports.handler = async (event) => {
  try {
    return await handle(event, depsFromEnv());
  } catch (error) {
    console.error('Reminder session failed:', error);
    return respond(500, { error: 'Reminder session failed' });
  }
};
