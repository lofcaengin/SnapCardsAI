const { handle } = require('../../netlify/functions/reminders');
const { listEligibleReminders, markCardPresented, recordNotificationSent, reserveDifficultWord } = require('../../netlify/functions/difficultWords');

function missed(day, id) {
  return { rating: 'missed', reviewedAt: `${day}T12:00:00.000Z`, reviewId: id, direction: 'forward' };
}

const fiveDays = [
  missed('2026-01-01', 'm1'),
  missed('2026-01-04', 'm2'),
  missed('2026-01-08', 'm3'),
  missed('2026-01-12', 'm4'),
  missed('2026-01-15', 'm5'),
];

function memoryDb(seed) {
  const docs = new Map(Object.entries(seed));
  function collection(name) {
    return {
      doc(id) {
        const path = `${name}/${id}`;
        return {
          path,
          async get() {
            const data = docs.get(path);
            return { exists: data !== undefined, data: () => data };
          },
        };
      },
      where(field, op, value) {
        return {
          async get() {
            const found = [...docs.entries()]
              .filter(([path, data]) => path.startsWith(`${name}/`) && data[field] === value)
              .map(([path, data]) => ({ id: path.slice(name.length + 1), data: () => data, ref: collection(name).doc(path.slice(name.length + 1)) }));
            return { docs: found };
          },
        };
      },
    };
  }
  return {
    docs,
    collection,
    async runTransaction(fn) {
      const tx = {
        async get(ref) {
          const data = docs.get(ref.path);
          return { exists: data !== undefined, data: () => data };
        },
        set(ref, data) { docs.set(ref.path, data); },
      };
      return fn(tx);
    },
  };
}

function seedTwoSets() {
  return memoryDb({
    'flashcard_sets/set-a': { userId: 'user-1', name: 'Set A', language: 'German' },
    'flashcard_sets/set-b': { userId: 'user-1', name: 'Set B', language: 'German' },
    'flashcard_sets/set-x': { userId: 'user-2', name: 'Other', language: 'German' },
    'flashcards/card-a': { userId: 'user-1', setId: 'set-a', word: 'eins', english_translation: 'one' },
    'flashcards/card-b': { userId: 'user-1', setId: 'set-b', word: 'zwei', english_translation: 'two' },
    'flashcards/card-x': { userId: 'user-2', setId: 'set-x', word: 'fremd', english_translation: 'foreign' },
    'card_mastery/user-1_set-a': {
      userId: 'user-1',
      setId: 'set-a',
      cards: { 'card-a': { reviewEvents: fiveDays, reviews: { forward: { dueAt: '2026-01-16T00:00:00.000Z' } } } },
    },
    'card_mastery/user-1_set-b': {
      userId: 'user-1',
      setId: 'set-b',
      cards: { 'card-b': { reviewEvents: fiveDays, reviews: { forward: { dueAt: '2026-01-10T00:00:00.000Z' } } } },
    },
    'card_mastery/user-1_set-x': {
      userId: 'user-1',
      setId: 'set-x',
      cards: { 'card-x': { reviewEvents: fiveDays, reviews: { forward: { dueAt: '2026-01-01T00:00:00.000Z' } } } },
    },
  });
}

test('the reminder queue keeps only owned eligible cards in rank order', async () => {
  const db = seedTwoSets();
  const queue = await listEligibleReminders(db, 'user-1', '2026-01-17T00:00:00.000Z');
  expect(queue.map((item) => item.cardId)).toEqual(['card-b', 'card-a']);
});

test('presenting one card resets only that card', async () => {
  const db = seedTwoSets();
  await markCardPresented(db, 'user-1', 'card-a', '2026-01-17T00:00:00.000Z');
  const queue = await listEligibleReminders(db, 'user-1', '2026-01-17T01:00:00.000Z');
  expect(queue.map((item) => item.cardId)).toEqual(['card-b']);
  const stolen = await markCardPresented(db, 'user-1', 'card-x', '2026-01-17T00:00:00.000Z');
  expect(stolen.marked).toBe(false);
});

test('the reminders function requires the signed-in user', async () => {
  const deps = {
    verifyIdToken: async (token) => {
      if (token === 'good') return 'user-1';
      throw new Error('bad');
    },
    listEligibleReminders: async () => [{ cardId: 'card-a' }],
    markCardPresented: async () => ({ marked: true }),
  };
  const unsigned = await handle({ httpMethod: 'GET', headers: {} }, deps);
  expect(unsigned.statusCode).toBe(401);
  const ok = await handle({ httpMethod: 'GET', headers: { authorization: 'Bearer good' } }, deps);
  expect(JSON.parse(ok.body).queue).toEqual([{ cardId: 'card-a' }]);
});

test('sending a notification does not mark cards as presented', async () => {
  const db = seedTwoSets();
  db.docs.set('difficult_word_notices/user-1', {
    userId: 'user-1',
    reservation: { id: 'r1', cardId: 'card-a', sent: false },
    sentAtByCard: {},
  });
  const reserved = await reserveDifficultWord(db, 'user-1', '2026-01-17T00:00:00.000Z');
  expect(reserved.reserved).toBe(true);
  await recordNotificationSent(db, 'user-1', '2026-01-17T00:00:00.000Z', reserved.reservationId);
  const notice = db.docs.get('difficult_word_notices/user-1');
  expect(notice.sentAtByCard['card-a']).toBeUndefined();
  expect(notice.sentAtByCard['card-b']).toBeUndefined();
});
