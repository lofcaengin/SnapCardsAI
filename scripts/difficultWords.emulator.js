// Eligibility, reservation, and mocked Web Push against the Firestore emulator.
const {
  reserveDifficultWord,
  recordNotificationSent,
  deliverDifficultWord,
  sendReservedDifficultWord,
  RESERVATION_TTL_MS,
} = require('../netlify/functions/difficultWords');
const { runReminders } = require('../netlify/functions/difficultWordReminders');

const projectId = process.env.FIREBASE_PROJECT_ID || 'demo-cards';
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8180';
process.env.FIRESTORE_EMULATOR_HOST = firestoreHost;
process.env.FIREBASE_PROJECT_ID = projectId;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function missed(day, id) {
  return { rating: 'missed', reviewedAt: `${day}T12:00:00.000Z`, reviewId: id, direction: 'forward' };
}

function eligibleEvents() {
  return [
    missed('2026-01-01', 'm1'),
    missed('2026-01-04', 'm2'),
    missed('2026-01-08', 'm3'),
    missed('2026-01-12', 'm4'),
    missed('2026-01-15', 'm5'),
  ];
}

function setIdFor(userId) {
  return `set-${userId}`;
}

async function seed(db, userId, cardId, events, dueAt = '2026-01-16T00:00:00.000Z') {
  const setId = setIdFor(userId);
  const card = {
    reviews: {
      forward: {
        dueAt,
        step: 0,
        lastReviewedAt: events && events.length ? events[events.length - 1].reviewedAt : '2026-01-15T12:00:00.000Z',
        lastRating: events && events.length ? events[events.length - 1].rating : 'missed',
        lastReviewId: events && events.length ? events[events.length - 1].reviewId : 'old',
      },
    },
  };
  if (events) card.reviewEvents = events;
  await db.collection('flashcard_sets').doc(setId).set({ userId, name: 'Set' });
  await db.collection('flashcards').doc(cardId).set({
    userId,
    setId,
    word: 'geheim',
    english_translation: 'secret',
  });
  await db.collection('card_mastery').doc(`${userId}_${setId}`).set({
    userId,
    setId,
    cards: { [cardId]: card },
  });
}

async function optIn(db, userId, endpoint = `https://push.example/${userId}`) {
  await db.collection('push_subscriptions').doc(userId).set({
    userId,
    optedIn: true,
    subscriptions: [{ endpoint, keys: { p256dh: 'p256', auth: 'auth' } }],
  });
}

function mockSender(statusFor) {
  const calls = [];
  const sendPush = async (subscription, payload) => {
    calls.push({ subscription, payload });
    const status = typeof statusFor === 'function' ? statusFor(calls.length, subscription) : statusFor;
    if (status instanceof Error) throw status;
    return { statusCode: status };
  };
  sendPush.calls = calls;
  return sendPush;
}

async function main() {
  const admin = require('firebase-admin');
  if (!admin.apps.length) admin.initializeApp({ projectId });
  const db = admin.firestore();
  const now = new Date('2026-01-16T12:00:00.000Z');

  await seed(db, 'user-five', 'card-a', eligibleEvents());
  const five = await reserveDifficultWord(db, 'user-five', now);
  assert(five.reserved && five.cardId === 'card-a' && five.reservationId, 'five missed days did not reserve');

  await seed(db, 'user-four', 'card-a', [
    missed('2026-01-01', 'a'),
    missed('2026-01-05', 'b'),
    missed('2026-01-09', 'c'),
    missed('2026-01-15', 'd'),
  ]);
  const four = await reserveDifficultWord(db, 'user-four', now);
  assert(!four.reserved && four.reason === 'none', 'four missed days were reserved');

  await seed(db, 'user-span', 'card-a', [
    missed('2026-01-01', 'a'),
    missed('2026-01-03', 'b'),
    missed('2026-01-06', 'c'),
    missed('2026-01-10', 'd'),
    missed('2026-01-14', 'e'),
  ]);
  const span = await reserveDifficultWord(db, 'user-span', now);
  assert(!span.reserved && span.reason === 'none', '13-day span was reserved');

  await seed(db, 'user-same', 'card-a', [
    missed('2026-01-01', 'a'),
    { ...missed('2026-01-01', 'b'), reviewedAt: '2026-01-01T18:00:00.000Z' },
    missed('2026-01-04', 'c'),
    missed('2026-01-08', 'd'),
    missed('2026-01-12', 'e'),
  ]);
  const sameDay = await reserveDifficultWord(db, 'user-same', now);
  assert(!sameDay.reserved, 'same-day misses counted twice');

  await seed(db, 'user-guess', 'card-a', [
    ...eligibleEvents(),
    { rating: 'guessed', reviewedAt: '2026-01-16T08:00:00.000Z', reviewId: 'g', direction: 'forward' },
  ]);
  const guessed = await reserveDifficultWord(db, 'user-guess', now);
  assert(!guessed.reserved, 'Guessed it did not break the streak');

  await seed(db, 'user-knew', 'card-a', [
    ...eligibleEvents(),
    { rating: 'knew', reviewedAt: '2026-01-16T08:00:00.000Z', reviewId: 'k', direction: 'forward' },
  ]);
  const knew = await reserveDifficultWord(db, 'user-knew', now);
  assert(!knew.reserved, 'Knew it left earlier misses eligible');

  await seed(db, 'user-legacy', 'legacy', null);
  const legacy = await reserveDifficultWord(db, 'user-legacy', now);
  assert(!legacy.reserved && legacy.reason === 'none', 'a card with no review history was reserved');

  await seed(db, 'user-hold', 'card-a', eligibleEvents());
  const held = await reserveDifficultWord(db, 'user-hold', now);
  const heldAgain = await reserveDifficultWord(db, 'user-hold', new Date('2026-01-16T12:01:00.000Z'));
  assert(held.reserved && !heldAgain.reserved && heldAgain.reason === 'held', 'a live reservation did not block a second job');
  const notice = (await db.collection('difficult_word_notices').doc('user-hold').get()).data();
  assert(notice.reservation.sent === false && !notice.lastAcceptedAt, 'reservation started the cooldown');

  await seed(db, 'user-expire', 'card-a', eligibleEvents());
  const expiredFirst = await reserveDifficultWord(db, 'user-expire', now);
  await db.collection('difficult_word_notices').doc('user-expire').set({
    reservation: {
      ...((await db.collection('difficult_word_notices').doc('user-expire').get()).data().reservation),
      expiresAt: '2026-01-16T12:00:00.000Z',
    },
  }, { merge: true });
  const expiredNext = await reserveDifficultWord(db, 'user-expire', new Date(now.getTime() + RESERVATION_TTL_MS));
  assert(expiredFirst.reserved && expiredNext.reserved && expiredNext.reservationId !== expiredFirst.reservationId,
    'an expired reservation was not replaced');

  await seed(db, 'user-race', 'card-a', eligibleEvents());
  await optIn(db, 'user-race');
  const raceSender = mockSender(201);
  const raced = await Promise.all([
    deliverDifficultWord(db, 'user-race', { now, sendPush: raceSender }),
    deliverDifficultWord(db, 'user-race', { now, sendPush: raceSender }),
  ]);
  assert(raced.filter((result) => result.sent).length === 1, 'concurrent jobs sent more than one notification');
  assert(raceSender.calls.length === 1, 'concurrent jobs called the push sender more than once');

  await seed(db, 'user-fail', 'card-a', eligibleEvents());
  await optIn(db, 'user-fail');
  const failSender = mockSender(400);
  const failed = await deliverDifficultWord(db, 'user-fail', { now, sendPush: failSender });
  assert(!failed.sent && failed.reason === 'failed', 'a confirmed failure was treated as sent');
  const afterFail = (await db.collection('difficult_word_notices').doc('user-fail').get()).data();
  assert(afterFail.reservation.status === 'released' && !afterFail.lastAcceptedAt, 'confirmed failure did not release the reservation');
  const retrySender = mockSender(201);
  const retried = await deliverDifficultWord(db, 'user-fail', { now, sendPush: retrySender });
  assert(retried.sent && retrySender.calls.length === 1, 'a released reservation could not be retried');

  await seed(db, 'user-unknown', 'card-a', eligibleEvents());
  await optIn(db, 'user-unknown');
  const unknownError = new Error('socket hang up');
  const unknownSender = mockSender(() => unknownError);
  const unknown = await deliverDifficultWord(db, 'user-unknown', { now, sendPush: unknownSender });
  assert(!unknown.sent && unknown.reason === 'unknown', 'an unknown send outcome was not held');
  const unknownRetry = mockSender(201);
  const unknownAgain = await deliverDifficultWord(db, 'user-unknown', {
    now: new Date('2026-01-16T13:00:00.000Z'),
    sendPush: unknownRetry,
  });
  assert(!unknownAgain.sent && unknownRetry.calls.length === 0, 'an unknown send was retried automatically');

  await seed(db, 'user-cool', 'card-a', eligibleEvents());
  await optIn(db, 'user-cool');
  const coolSender = mockSender(201);
  const accepted = await deliverDifficultWord(db, 'user-cool', { now, sendPush: coolSender });
  assert(accepted.sent, 'an accepted send was not recorded');
  assert(coolSender.calls[0].payload.body === 'A card is ready for review.', 'notification text was not generic');
  assert(!JSON.stringify(coolSender.calls[0].payload).includes('geheim'), 'notification revealed the answer');
  assert(coolSender.calls[0].payload.url === '/reminders',
    'notification did not open the reminder session');
  const cooled = await deliverDifficultWord(db, 'user-cool', {
    now: new Date('2026-01-17T12:00:00.000Z'),
    sendPush: mockSender(201),
  });
  assert(!cooled.sent && cooled.reason === 'cap', 'the 168-hour cooldown did not hold');

  await seed(db, 'user-stale', 'user-stale-card', eligibleEvents());
  await optIn(db, 'user-stale');
  const reservedStale = await reserveDifficultWord(db, 'user-stale', now);
  const masteryRef = db.collection('card_mastery').doc(`user-stale_${setIdFor('user-stale')}`);
  const mastery = (await masteryRef.get()).data();
  mastery.cards['user-stale-card'].reviewEvents.push({
    rating: 'knew',
    reviewedAt: '2026-01-16T12:00:30.000Z',
    reviewId: 'late-knew',
    direction: 'forward',
  });
  await masteryRef.set(mastery);
  const staleSender = mockSender(201);
  const stale = await sendReservedDifficultWord(db, 'user-stale', reservedStale, { now, sendPush: staleSender });
  assert(reservedStale.reserved && !stale.sent && stale.reason === 'stale' && staleSender.calls.length === 0,
    'a later Knew it did not cancel the reminder');

  await seed(db, 'user-gone', 'card-a', eligibleEvents());
  await optIn(db, 'user-gone', 'https://push.example/gone');
  const gone = await deliverDifficultWord(db, 'user-gone', { now, sendPush: mockSender(410) });
  const goneDoc = (await db.collection('push_subscriptions').doc('user-gone').get()).data();
  assert(!gone.sent && goneDoc.subscriptions.length === 0 && goneDoc.optedIn === false, 'an expired subscription was kept');

  await seed(db, 'user-sent', 'card-a', eligibleEvents());
  const reserved = await reserveDifficultWord(db, 'user-sent', now);
  assert(reserved.reserved, 'setup reservation failed');
  const sent = await recordNotificationSent(db, 'user-sent', now, reserved.reservationId);
  assert(sent.sent, 'sent marker was not stored');
  const sentNotice = (await db.collection('difficult_word_notices').doc('user-sent').get()).data();
  assert(!sentNotice.sentAtByCard || !sentNotice.sentAtByCard['card-a'], 'sending a notification marked the card before it was shown');
  const { markCardPresented } = require('../netlify/functions/difficultWords');
  await markCardPresented(db, 'user-sent', 'card-a', new Date('2026-01-16T12:05:00.000Z'));
  const afterShown = await reserveDifficultWord(db, 'user-sent', new Date('2026-01-24T12:00:00.000Z'));
  assert(!afterShown.reserved && afterShown.reason === 'none', 'a presented card did not reset eligibility');

  await seed(db, 'user-sent', 'card-a', [
    ...eligibleEvents(),
    missed('2026-01-17', 'n1'),
    missed('2026-01-20', 'n2'),
    missed('2026-01-24', 'n3'),
    missed('2026-01-28', 'n4'),
    missed('2026-01-31', 'n5'),
  ], '2026-02-01T00:00:00.000Z');
  const again = await reserveDifficultWord(db, 'user-sent', new Date('2026-02-01T12:00:00.000Z'));
  assert(again.reserved && again.cardId === 'card-a', 'five new missed days after a notification did not qualify');

  await seed(db, 'user-sched', 'card-a', eligibleEvents());
  await optIn(db, 'user-sched');
  const schedSender = mockSender(201);
  const scheduled = await runReminders(db, { now, sendPush: schedSender });
  assert(scheduled.ran && schedSender.calls.length >= 1, 'the scheduled caller did not send');

  console.log('Difficult-word eligibility, reservation, and mocked push held.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
