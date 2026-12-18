const { handle } = require('../../netlify/functions/openai');
const { applyGenerate, applyTranslate } = require('../../netlify/functions/usageLimits');

function createStore(seed) {
  const data = {
    users: { ...(seed.users || {}) },
    sets: { ...(seed.sets || {}) },
    usage: { ...(seed.usage || {}) },
  };
  const now = seed.now || new Date('2026-06-01T00:00:00.000Z');

  function persist(uid, setId, decision) {
    if (decision.writeUser) data.users[uid] = decision.user;
    if (decision.writeUsage) data.usage[setId] = decision.usage;
  }

  return {
    data,
    async reserveGenerate(uid, input) {
      const set = data.sets[input.setId];
      if (!set || set.userId !== uid) {
        return { ok: false, status: 403, error: 'You cannot use this set', limitType: 'set' };
      }
      const decision = applyGenerate(
        { user: data.users[uid] || null, usage: data.usage[input.setId] || {} },
        { prompt: input.prompt, now }
      );
      persist(uid, input.setId, decision);
      if (!decision.ok) {
        return { ok: false, status: decision.status, error: decision.error, limitType: decision.limitType };
      }
      return { ok: true, refund: decision.refund };
    },
    async refundGenerate(uid, setId, refund) {
      data.users[uid] = { ...data.users[uid], aiCredits: refund.aiCredits };
      data.usage[setId] = { ...(data.usage[setId] || {}), used: refund.used };
    },
    async reserveTranslate(uid, input) {
      const set = data.sets[input.setId];
      if (!set || set.userId !== uid) {
        return { ok: false, status: 403, error: 'You cannot use this set', limitType: 'set' };
      }
      const decision = applyTranslate(
        { user: data.users[uid] || null, usage: data.usage[input.setId] || {} },
        { uid, now }
      );
      persist(uid, input.setId, decision);
      if (!decision.ok) {
        return { ok: false, status: decision.status, error: decision.error, limitType: decision.limitType };
      }
      return { ok: true };
    },
  };
}

function post(body, token) {
  return {
    httpMethod: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify(body),
  };
}

function depsFor(store, overrides = {}) {
  return {
    verifyIdToken: async (token) => {
      if (token !== 'good-token') throw new Error('bad token');
      return 'user-1';
    },
    reserveGenerate: store.reserveGenerate,
    refundGenerate: store.refundGenerate,
    reserveTranslate: store.reserveTranslate,
    generate: jest.fn(async () => [{ word: 'der Tisch' }]),
    translate: jest.fn(async (word) => ({ word, english_translation: 'ok' })),
    ...overrides,
  };
}

function freeUser() {
  return createStore({
    users: {
      'user-1': {
        aiCredits: 3,
        textCredits: 3,
        isPremium: false,
        lastCreditReset: new Date('2026-05-20T00:00:00.000Z'),
      },
    },
    sets: { 'set-1': { userId: 'user-1' } },
  });
}

describe('OpenAI function', () => {
  test('rejects a request with no Firebase token before doing any work', async () => {
    const store = freeUser();
    const deps = depsFor(store);
    const response = await handle(post({ operation: 'generate', prompt: 'kitchen', targetLanguage: 'German', setId: 'set-1' }), deps);
    expect(response.statusCode).toBe(401);
    expect(deps.generate).not.toHaveBeenCalled();
    expect(store.data.users['user-1'].aiCredits).toBe(3);
  });

  test('rejects a token the verifier does not accept', async () => {
    const store = freeUser();
    const deps = depsFor(store);
    const response = await handle(post({ operation: 'translate', word: 'Tisch', sentence: 'Der Tisch.', targetLanguage: 'German', setId: 'set-1' }, 'other-token'), deps);
    expect(response.statusCode).toBe(401);
    expect(deps.translate).not.toHaveBeenCalled();
  });

  test('does not call the model when the free AI credit balance is zero', async () => {
    const store = freeUser();
    store.data.users['user-1'].aiCredits = 0;
    const deps = depsFor(store);
    const response = await handle(post({ operation: 'generate', prompt: 'kitchen utensils', targetLanguage: 'German', setId: 'set-1' }, 'good-token'), deps);
    expect(response.statusCode).toBe(403);
    expect(JSON.parse(response.body).limitType).toBe('aiCredits');
    expect(deps.generate).not.toHaveBeenCalled();
    expect(store.data.users['user-1'].aiCredits).toBe(0);
  });

  test('does not call the model when the set already used its free generation', async () => {
    const store = freeUser();
    store.data.usage['set-1'] = { used: true };
    const deps = depsFor(store);
    const response = await handle(post({ operation: 'generate', prompt: 'kitchen utensils', targetLanguage: 'German', setId: 'set-1' }, 'good-token'), deps);
    expect(response.statusCode).toBe(403);
    expect(JSON.parse(response.body).limitType).toBe('setUsage');
    expect(deps.generate).not.toHaveBeenCalled();
    expect(store.data.users['user-1'].aiCredits).toBe(3);
  });

  test('spends one AI credit and blocks a second direct call', async () => {
    const store = freeUser();
    const deps = depsFor(store);
    const body = { operation: 'generate', prompt: 'kitchen utensils', targetLanguage: 'German', setId: 'set-1' };
    const first = await handle(post(body, 'good-token'), deps);
    expect(first.statusCode).toBe(200);
    expect(JSON.parse(first.body).cards).toHaveLength(1);
    expect(store.data.users['user-1'].aiCredits).toBe(2);
    expect(store.data.usage['set-1'].used).toBe(true);

    const second = await handle(post(body, 'good-token'), deps);
    expect(second.statusCode).toBe(403);
    expect(deps.generate).toHaveBeenCalledTimes(1);
    expect(store.data.users['user-1'].aiCredits).toBe(2);
  });

  test('refunds a generation that outlives the deadline so the set can be retried', async () => {
    const store = freeUser();
    let calls = 0;
    const deps = depsFor(store, {
      generateDeadlineMs: 30,
      generate: jest.fn(() => {
        calls += 1;
        if (calls === 1) return new Promise(() => {});
        return [{ word: 'der Tisch' }];
      }),
    });
    const body = { operation: 'generate', prompt: 'kitchen', targetLanguage: 'German', setId: 'set-1' };
    const timedOut = await handle(post(body, 'good-token'), deps);
    expect(timedOut.statusCode).toBe(502);
    expect(store.data.users['user-1'].aiCredits).toBe(3);
    expect(store.data.usage['set-1'].used).toBe(false);

    const retry = await handle(post(body, 'good-token'), deps);
    expect(retry.statusCode).toBe(200);
    expect(JSON.parse(retry.body).cards).toHaveLength(1);
    expect(store.data.users['user-1'].aiCredits).toBe(2);
    expect(store.data.usage['set-1'].used).toBe(true);
  });

  test('refunds the AI credit when generation throws', async () => {
    const store = freeUser();
    const deps = depsFor(store, { generate: jest.fn(async () => { throw new Error('down'); }) });
    const response = await handle(post({ operation: 'generate', prompt: 'kitchen', targetLanguage: 'German', setId: 'set-1' }, 'good-token'), deps);
    expect(response.statusCode).toBe(502);
    expect(store.data.users['user-1'].aiCredits).toBe(3);
    expect(store.data.usage['set-1'].used).toBe(false);
  });

  test('a prompt over the free word cap never reaches the model', async () => {
    const store = freeUser();
    const deps = depsFor(store);
    const prompt = Array.from({ length: 21 }, () => 'word').join(' ');
    const response = await handle(post({ operation: 'generate', prompt, targetLanguage: 'German', setId: 'set-1' }, 'good-token'), deps);
    expect(response.statusCode).toBe(403);
    expect(JSON.parse(response.body).limitType).toBe('promptLength');
    expect(deps.generate).not.toHaveBeenCalled();
  });

  test('two translations spend one text credit, and the 31st word is refused', async () => {
    const store = freeUser();
    const deps = depsFor(store);
    const call = (word) => handle(post({
      operation: 'translate',
      word,
      sentence: 'Der Tisch ist neu.',
      targetLanguage: 'German',
      siteLanguage: 'English',
      setId: 'set-1',
    }, 'good-token'), deps);

    expect((await call('eins')).statusCode).toBe(200);
    expect(store.data.users['user-1'].textCredits).toBe(2);
    expect((await call('zwei')).statusCode).toBe(200);
    expect(store.data.users['user-1'].textCredits).toBe(2);
    expect(store.data.users['user-1'].aiCredits).toBe(3);

    for (let index = 2; index < 30; index += 1) {
      expect((await call(`w${index}`)).statusCode).toBe(200);
    }
    const blocked = await call('extra');
    expect(blocked.statusCode).toBe(403);
    expect(deps.translate).toHaveBeenCalledTimes(30);
    expect(store.data.users['user-1'].textCredits).toBe(2);
  });

  test('refuses an unknown operation', async () => {
    const store = freeUser();
    const deps = depsFor(store);
    const response = await handle(post({ operation: 'threads.create', setId: 'set-1' }, 'good-token'), deps);
    expect(response.statusCode).toBe(400);
    expect(deps.generate).not.toHaveBeenCalled();
    expect(deps.translate).not.toHaveBeenCalled();
  });
});
