#!/usr/bin/env node
// Seeds one eligible difficult word for the preview smoke-test account.
const { smokeDb } = require('./pushSmokeGuard');

const uid = process.argv[2];
if (!uid) {
  console.error('Usage: node scripts/seedPushSmoke.js <uid>');
  process.exit(1);
}

function dayOffset(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function missed(daysAgo, id) {
  return {
    rating: 'missed',
    reviewedAt: `${dayOffset(-daysAgo)}T12:00:00.000Z`,
    reviewId: id,
    direction: 'forward',
  };
}

async function main() {
  const { db, projectId } = smokeDb();
  const setId = 'push-smoke';
  const cardId = 'push-smoke-card';
  const events = [missed(15, 'm1'), missed(12, 'm2'), missed(8, 'm3'), missed(4, 'm4'), missed(1, 'm5')];
  const dueAt = `${dayOffset(-1)}T00:00:00.000Z`;

  await db.collection('users').doc(uid).set({
    aiCredits: 3,
    textCredits: 3,
    isPremium: false,
    lastCreditReset: new Date(),
  }, { merge: true });
  await db.collection('flashcard_sets').doc(setId).set({
    userId: uid,
    name: 'Push smoke',
    language: 'German',
    cardCount: 1,
    updatedAt: new Date(),
  });
  await db.collection('flashcards').doc(cardId).set({
    userId: uid,
    setId,
    word: 'der Rauchtest',
    english_translation: 'smoke-test-answer',
    example_sentence_native: 'Das ist der Rauchtest.',
    example_sentence_english: 'This is the smoke test.',
    updatedAt: new Date(),
  });
  await db.collection('card_mastery').doc(`${uid}_${setId}`).set({
    userId: uid,
    setId,
    cards: {
      [cardId]: {
        reviewEvents: events,
        reviews: {
          forward: {
            dueAt,
            step: 0,
            lastReviewedAt: events[events.length - 1].reviewedAt,
            lastRating: 'missed',
            lastReviewId: 'm5',
          },
        },
      },
    },
  });
  await db.collection('difficult_word_notices').doc(uid).delete();
  console.log(`Seeded ${cardId} in ${projectId} for ${uid}. Prompt: der Rauchtest. Direction: forward.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
