const ADMIN_USER_ID = 'foeOfqLP9FgBUZp27RxeWM429xf1';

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
  if (event.httpMethod !== 'POST') return respond(405, { error: 'Method not allowed' });

  const match = /^Bearer\s+(\S+)$/i.exec(header(event, 'authorization') || '');
  if (!match) return respond(401, { error: 'Sign in required' });

  let uid;
  try {
    uid = await deps.verifyIdToken(match[1]);
  } catch (error) {
    return respond(401, { error: 'Sign in required' });
  }
  if (uid !== ADMIN_USER_ID) return respond(403, { error: 'Admin only' });

  let body;
  try {
    body = readBody(event);
  } catch (error) {
    return respond(400, { error: 'Invalid request' });
  }

  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  if (!userId) return respond(400, { error: 'User id required' });
  if (typeof body.isPremium !== 'boolean') return respond(400, { error: 'Premium flag required' });

  const credits = body.aiCredits === null || body.aiCredits === undefined || body.aiCredits === ''
    ? null
    : Number(body.aiCredits);
  if (credits !== null && !Number.isFinite(credits)) return respond(400, { error: 'Invalid credits' });

  await deps.setPremium(userId, body.isPremium, credits);
  return respond(200, { ok: true });
}

function depsFromEnv() {
  const store = require('./firebaseUsage').createStore();
  return {
    verifyIdToken: (token) => store.verifyIdToken(token),
    setPremium: (uid, isPremium, aiCredits) => require('./firebaseUsage').setPremium(uid, isPremium, aiCredits),
  };
}

exports.ADMIN_USER_ID = ADMIN_USER_ID;
exports.handle = handle;
exports.handler = async (event) => {
  try {
    return await handle(event, depsFromEnv());
  } catch (error) {
    console.error('Admin premium update failed:', error);
    return respond(500, { error: 'Admin premium update failed' });
  }
};
