const { handle, ADMIN_USER_ID } = require('../../netlify/functions/adminPremium');

function event({ token, body } = {}) {
  return {
    httpMethod: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: body ? JSON.stringify(body) : '',
  };
}

describe('admin premium function', () => {
  const writes = [];
  const deps = {
    verifyIdToken: async (token) => {
      if (token === 'admin') return ADMIN_USER_ID;
      if (token === 'user') return 'user-1';
      throw new Error('bad token');
    },
    setPremium: async (uid, isPremium, aiCredits) => {
      writes.push({ uid, isPremium, aiCredits });
    },
  };

  beforeEach(() => {
    writes.length = 0;
  });

  test('only the admin can change another user premium status', async () => {
    const unsigned = await handle(event({
      body: { userId: 'user-2', isPremium: true, aiCredits: 30 },
    }), deps);
    expect(unsigned.statusCode).toBe(401);

    const other = await handle(event({
      token: 'user',
      body: { userId: 'user-2', isPremium: true, aiCredits: 30 },
    }), deps);
    expect(other.statusCode).toBe(403);
    expect(writes).toHaveLength(0);

    const ok = await handle(event({
      token: 'admin',
      body: { userId: 'user-2', isPremium: true, aiCredits: 30 },
    }), deps);
    expect(ok.statusCode).toBe(200);
    expect(writes).toEqual([{ uid: 'user-2', isPremium: true, aiCredits: 30 }]);
  });
});
