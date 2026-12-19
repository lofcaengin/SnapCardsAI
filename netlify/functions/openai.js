// Browser calls this same-origin function. It accepts generate and translate only.
// 18s leaves the rest of the 26s function limit in netlify.toml for the Firestore refund.
const GENERATE_DEADLINE_MS = 18000;
const PRODUCTION_ENV = ['DEEPSEEK_API_KEY', 'FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY'];

function respond(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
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

function validSetId(id) {
  return typeof id === 'string' && id.length > 0 && id.length <= 200 && !/[./]/.test(id);
}

function validText(value, max) {
  return typeof value === 'string' && value.length <= max;
}

function timeoutError() {
  const error = new Error('OpenAI request timed out');
  error.code = 'timeout';
  return error;
}

function abortPromise(signal) {
  if (signal.aborted) return Promise.reject(timeoutError());
  return new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(timeoutError()), { once: true });
  });
}

function startDeadline(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return {
    signal: controller.signal,
    cancel() { clearTimeout(timer); },
  };
}

function loopbackEnv(name) {
  const value = process.env[name];
  if (!value) return null;
  if (!/^127\.0\.0\.1:\d+$/.test(value)) {
    throw new Error(`${name} must be a 127.0.0.1 host.`);
  }
  return value;
}

function depsFromEnv() {
  const authEmulator = loopbackEnv('FIREBASE_AUTH_EMULATOR_HOST');
  const firestoreEmulator = loopbackEnv('FIRESTORE_EMULATOR_HOST');
  if (Boolean(authEmulator) !== Boolean(firestoreEmulator)) {
    throw new Error('Set both Firebase emulator hosts or neither.');
  }
  const required = authEmulator
    ? ['DEEPSEEK_API_KEY', 'FIREBASE_PROJECT_ID']
    : PRODUCTION_ENV;
  const missing = required.filter((name) => !process.env[name]);
  if (missing.length) throw new Error(`Missing environment: ${missing.join(', ')}`);

  const store = require('./firebaseUsage').createStore();
  const assistant = require('./assistant');
  return {
    verifyIdToken: (token) => store.verifyIdToken(token),
    reserveGenerate: store.reserveGenerate,
    refundGenerate: store.refundGenerate,
    reserveTranslate: store.reserveTranslate,
    generate: assistant.runGenerate,
    translate: assistant.runTranslate,
  };
}

async function handle(event, deps) {
  if (!event || event.httpMethod !== 'POST') return respond(405, { error: 'Method not allowed' });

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
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return respond(400, { error: 'Invalid JSON' });
  }

  if (body.operation !== 'generate' && body.operation !== 'translate') {
    return respond(400, { error: 'Unknown operation' });
  }
  if (!validSetId(body.setId)) return respond(400, { error: 'Invalid set' });

  if (body.operation === 'generate') {
    if (!validText(body.prompt, 2000) || !validText(body.targetLanguage, 40)) {
      return respond(400, { error: 'Invalid generation request' });
    }
    const reserved = await deps.reserveGenerate(uid, { setId: body.setId, prompt: body.prompt });
    if (!reserved.ok) {
      return respond(reserved.status || 403, { error: reserved.error, limitType: reserved.limitType });
    }
    const deadlineMs = Number(deps.generateDeadlineMs) || GENERATE_DEADLINE_MS;
    const deadline = startDeadline(deadlineMs);
    try {
      const cards = await Promise.race([
        deps.generate(body.prompt, body.targetLanguage, deadline.signal),
        abortPromise(deadline.signal),
      ]);
      if (!Array.isArray(cards) || cards.length === 0) throw new Error('No cards generated');
      return respond(200, { cards });
    } catch (error) {
      console.error('Generation failed:', error);
      if (reserved.refund) {
        try {
          await deps.refundGenerate(uid, body.setId, reserved.refund);
        } catch (refundError) {
          console.error('Refund failed:', refundError);
        }
      }
      return respond(502, { error: 'Error generating cards' });
    } finally {
      deadline.cancel();
    }
  }

  const siteLanguage = body.siteLanguage === undefined ? 'English' : body.siteLanguage;
  if (!validText(body.word, 200) || !validText(body.sentence, 2000) || !validText(body.targetLanguage, 40) || !validText(siteLanguage, 40)) {
    return respond(400, { error: 'Invalid translation request' });
  }
  const reserved = await deps.reserveTranslate(uid, { setId: body.setId });
  if (!reserved.ok) {
    return respond(reserved.status || 403, { error: reserved.error, limitType: reserved.limitType });
  }
  try {
    const translation = await deps.translate(body.word, body.sentence, body.targetLanguage, siteLanguage);
    return respond(200, { translation });
  } catch (error) {
    console.error('Translation failed:', error);
    return respond(502, { error: 'Translation failed' });
  }
}

exports.handle = handle;
exports.handler = async (event) => {
  try {
    return await handle(event, depsFromEnv());
  } catch (error) {
    console.error('AI function failed:', error);
    return respond(500, { error: 'AI request failed' });
  }
};
