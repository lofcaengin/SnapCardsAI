const { handle } = require('../../netlify/functions/push');

function event(method, { token, body } = {}) {
  return {
    httpMethod: method,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: body ? JSON.stringify(body) : '',
  };
}

describe('push subscription function', () => {
  const saved = [];
  const deps = {
    verifyIdToken: async (token) => {
      if (token === 'good') return 'user-1';
      throw new Error('bad token');
    },
    saveSubscription: async (uid, subscription) => { saved.push({ uid, subscription }); },
    removeSubscription: async (uid, endpoint) => { saved.push({ uid, endpoint, removed: true }); },
  };

  beforeEach(() => {
    saved.length = 0;
    process.env.VAPID_PUBLIC_KEY = 'public-test-key';
  });

  test('subscribe requires the signed-in user and ignores another user id', async () => {
    const unsigned = await handle(event('POST', {
      body: { operation: 'subscribe', endpoint: 'https://push.example/a', keys: { p256dh: 'p', auth: 'a' } },
    }), deps);
    expect(unsigned.statusCode).toBe(401);

    const other = await handle(event('POST', {
      token: 'good',
      body: {
        operation: 'subscribe',
        userId: 'user-2',
        endpoint: 'https://push.example/a',
        keys: { p256dh: 'p', auth: 'a' },
      },
    }), deps);
    expect(other.statusCode).toBe(403);
    expect(saved).toHaveLength(0);

    const ok = await handle(event('POST', {
      token: 'good',
      body: {
        operation: 'subscribe',
        endpoint: 'https://push.example/a',
        keys: { p256dh: 'p', auth: 'a' },
      },
    }), deps);
    expect(ok.statusCode).toBe(200);
    expect(saved[0].uid).toBe('user-1');
  });

  test('unsubscribe stays scoped to the signed-in user', async () => {
    const response = await handle(event('POST', {
      token: 'good',
      body: { operation: 'unsubscribe', endpoint: 'https://push.example/a' },
    }), deps);
    expect(response.statusCode).toBe(200);
    expect(saved[0]).toEqual({ uid: 'user-1', endpoint: 'https://push.example/a', removed: true });
  });
});
