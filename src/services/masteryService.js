import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  DEFAULT_AGAIN_DAYS,
  DEFAULT_INTERVALS_DAYS,
  directionState,
  nextReviewState,
  summarizeReviews,
} from './reviewSchedule';
import { DEMO_MODE } from '../demo/demoMode';
import * as demo from '../demo/demoServices';

const MASTERY_COLLECTION = 'card_mastery';

function masteryRef(userId, setId) {
  return doc(db, MASTERY_COLLECTION, `${userId}_${setId}`);
}

export async function getSetMasteryStatus(userId, setId) {
  if (DEMO_MODE) return demo.getSetMasteryStatus(userId, setId);
  const masterySnap = await getDoc(masteryRef(userId, setId));
  if (!masterySnap.exists()) return {};
  return masterySnap.data().cards || {};
}

export async function getSetReviewSummary(userId, setId, cards, now = new Date()) {
  const records = await getSetMasteryStatus(userId, setId);
  return summarizeReviews(cards, records, now, 'forward');
}

// Writes the absolute next schedule once. A repeated review id is a no-op.
// A card that is not due yet keeps its date, including same-session retries.
export async function recordScheduledReview(userId, setId, cardId, {
  direction,
  rating,
  reviewId,
  reviewedAt = new Date(),
  intervals = DEFAULT_INTERVALS_DAYS,
  againDays = DEFAULT_AGAIN_DAYS,
}) {
  if (DEMO_MODE) {
    return demo.recordScheduledReview(userId, setId, cardId, {
      direction, rating, reviewId, reviewedAt, intervals, againDays,
    });
  }
  if (direction !== 'forward' && direction !== 'reverse') {
    throw new Error('Review direction must be forward or reverse.');
  }
  if (!['knew', 'guessed', 'missed'].includes(rating)) {
    throw new Error('Review rating must be knew, guessed, or missed.');
  }
  if (!reviewId) throw new Error('Review id is required.');

  const ref = masteryRef(userId, setId);
  return runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    const base = snap.exists() ? snap.data() : { userId, setId, createdAt: serverTimestamp() };
    const cards = base.cards || {};
    const existingCard = cards[cardId] || {};
    const current = directionState(existingCard, direction);
    if (current && current.lastReviewId === reviewId) return current;
    const events = Array.isArray(existingCard.reviewEvents) ? existingCard.reviewEvents : [];
    if (events.some((event) => event.reviewId === reviewId)) return current;

    const result = nextReviewState(current, { rating, reviewId, reviewedAt, intervals, againDays });
    const reviewedAtIso = new Date(reviewedAt).toISOString();
    const reviews = { ...(existingCard.reviews || {}) };
    if (result.changed) reviews[direction] = result.state;
    transaction.set(ref, {
      ...base,
      userId,
      setId,
      cards: {
        ...cards,
        [cardId]: {
          ...existingCard,
          reviews,
          reviewEvents: [...events, {
            rating,
            reviewedAt: reviewedAtIso,
            reviewId,
            direction,
          }],
        },
      },
      updatedAt: serverTimestamp(),
    });
    return result.changed ? result.state : current;
  });
}
