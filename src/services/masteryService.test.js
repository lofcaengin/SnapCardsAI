import { getSetReviewSummary, recordScheduledReview } from './masteryService';
import { MS_PER_DAY } from './reviewSchedule';

const NOW = new Date('2026-01-10T12:00:00.000Z');

function seedLegacy() {
  global.__seedDoc('card_mastery', 'user-1_set-1', {
    userId: 'user-1',
    setId: 'set-1',
    createdAt: 'kept',
    cards: {
      legacy: { successCount: 3, lastResponse: 'knew', lastPracticed: 'old' },
      stepped: {
        successCount: 1.5,
        lastResponse: 'guessed',
        reviews: {
          forward: {
            dueAt: '2026-01-01T12:00:00.000Z',
            step: 2,
            lastReviewedAt: '2026-01-01T12:00:00.000Z',
            lastRating: 'knew',
            lastReviewId: 'prev',
          },
        },
      },
    },
  });
}

function forward(cardId) {
  return global.__readDoc('card_mastery', 'user-1_set-1').cards[cardId].reviews.forward;
}

describe('scheduled review writes', () => {
  test('a legacy card stays eligible and keeps its points on the first review', async () => {
    seedLegacy();
    const summary = await getSetReviewSummary('user-1', 'set-1', [
      { id: 'legacy' },
      { id: 'stepped' },
      { id: 'unseen' },
    ], NOW);
    expect(summary).toEqual({ due: 1, fresh: 2, scheduled: 0, total: 3 });

    await recordScheduledReview('user-1', 'set-1', 'legacy', {
      direction: 'forward',
      rating: 'knew',
      reviewId: 'first',
      reviewedAt: NOW,
    });
    const card = global.__readDoc('card_mastery', 'user-1_set-1').cards.legacy;
    expect(card.successCount).toBe(3);
    expect(card.lastResponse).toBe('knew');
    expect(card.lastPracticed).toBe('old');
    expect(card.reviews.forward.step).toBe(1);
    expect(Date.parse(card.reviews.forward.dueAt) - NOW.getTime()).toBe(MS_PER_DAY);
    expect(global.__readDoc('card_mastery', 'user-1_set-1').createdAt).toBe('kept');
  });

  test('knew, guessed, and missed write the ladder from the stored step', async () => {
    seedLegacy();
    await recordScheduledReview('user-1', 'set-1', 'stepped', {
      direction: 'forward',
      rating: 'knew',
      reviewId: 'knew-1',
      reviewedAt: NOW,
    });
    expect(forward('stepped').step).toBe(3);
    expect(Date.parse(forward('stepped').dueAt) - NOW.getTime()).toBe(7 * MS_PER_DAY);

    global.__seedDoc('card_mastery', 'user-1_set-1', {
      cards: {
        stepped: {
          successCount: 1.5,
          reviews: {
            forward: {
              dueAt: '2026-01-01T12:00:00.000Z',
              step: 2,
              lastReviewedAt: '2026-01-01T12:00:00.000Z',
              lastRating: 'knew',
              lastReviewId: 'prev',
            },
          },
        },
      },
    });
    await recordScheduledReview('user-1', 'set-1', 'stepped', {
      direction: 'forward',
      rating: 'guessed',
      reviewId: 'guess-1',
      reviewedAt: NOW,
    });
    expect(forward('stepped').step).toBe(2);
    expect(forward('stepped').lastRating).toBe('guessed');
    expect(Date.parse(forward('stepped').dueAt) - NOW.getTime()).toBe(MS_PER_DAY);
    expect(global.__readDoc('card_mastery', 'user-1_set-1').cards.stepped.successCount).toBe(1.5);

    global.__seedDoc('card_mastery', 'user-1_set-1', {
      cards: {
        stepped: {
          reviews: {
            forward: {
              dueAt: '2026-01-01T12:00:00.000Z',
              step: 2,
              lastReviewedAt: '2026-01-01T12:00:00.000Z',
              lastRating: 'knew',
              lastReviewId: 'prev',
            },
          },
        },
      },
    });
    await recordScheduledReview('user-1', 'set-1', 'stepped', {
      direction: 'forward',
      rating: 'missed',
      reviewId: 'miss-1',
      reviewedAt: NOW,
    });
    expect(forward('stepped').step).toBe(1);
    expect(forward('stepped').lastRating).toBe('missed');
    expect(Date.parse(forward('stepped').dueAt) - NOW.getTime()).toBe(MS_PER_DAY);
  });

  test('the last step keeps scheduling 30 days', async () => {
    global.__seedDoc('card_mastery', 'user-1_set-1', {
      cards: {
        capped: {
          reviews: {
            forward: {
              dueAt: '2026-01-01T12:00:00.000Z',
              step: 4,
              lastReviewedAt: '2025-12-01T12:00:00.000Z',
              lastRating: 'knew',
              lastReviewId: 'prev',
            },
          },
        },
      },
    });
    await recordScheduledReview('user-1', 'set-1', 'capped', {
      direction: 'forward',
      rating: 'knew',
      reviewId: 'cap',
      reviewedAt: NOW,
    });
    expect(forward('capped').step).toBe(4);
    expect(Date.parse(forward('capped').dueAt) - NOW.getTime()).toBe(30 * MS_PER_DAY);
  });

  test('early practice and a same-session retry do not move the due date', async () => {
    const dueAt = '2026-02-01T12:00:00.000Z';
    global.__seedDoc('card_mastery', 'user-1_set-1', {
      cards: {
        early: {
          successCount: 2,
          reviews: {
            forward: {
              dueAt,
              step: 3,
              lastReviewedAt: '2026-01-01T12:00:00.000Z',
              lastRating: 'knew',
              lastReviewId: 'old',
            },
          },
        },
      },
    });
    await recordScheduledReview('user-1', 'set-1', 'early', {
      direction: 'forward',
      rating: 'missed',
      reviewId: 'early-miss',
      reviewedAt: NOW,
    });
    expect(forward('early')).toMatchObject({ dueAt, step: 3, lastReviewId: 'old', lastRating: 'knew' });
    expect(global.__readDoc('card_mastery', 'user-1_set-1').cards.early.successCount).toBe(2);
    expect(global.__readDoc('card_mastery', 'user-1_set-1').cards.early.reviewEvents).toEqual([{
      rating: 'missed',
      reviewedAt: NOW.toISOString(),
      reviewId: 'early-miss',
      direction: 'forward',
    }]);
    await recordScheduledReview('user-1', 'set-1', 'early', {
      direction: 'forward',
      rating: 'missed',
      reviewId: 'early-miss',
      reviewedAt: NOW,
    });
    expect(global.__readDoc('card_mastery', 'user-1_set-1').cards.early.reviewEvents).toHaveLength(1);

    await recordScheduledReview('user-1', 'set-1', 'fresh', {
      direction: 'forward',
      rating: 'missed',
      reviewId: 'original',
      reviewedAt: NOW,
    });
    const original = { ...forward('fresh') };
    await recordScheduledReview('user-1', 'set-1', 'fresh', {
      direction: 'forward',
      rating: 'knew',
      reviewId: 'retry',
      reviewedAt: new Date(NOW.getTime() + 1000),
    });
    expect(forward('fresh')).toEqual(original);
    expect(global.__readDoc('card_mastery', 'user-1_set-1').cards.fresh.reviewEvents.map((event) => event.reviewId))
      .toEqual(['original', 'retry']);
  });

  test('a duplicate submission does not advance a review that is due again', async () => {
    await recordScheduledReview('user-1', 'set-1', 'card', {
      direction: 'forward',
      rating: 'knew',
      reviewId: 'once',
      reviewedAt: NOW,
    });
    const first = { ...forward('card') };
    await recordScheduledReview('user-1', 'set-1', 'card', {
      direction: 'forward',
      rating: 'knew',
      reviewId: 'once',
      reviewedAt: new Date(NOW.getTime() + 10 * MS_PER_DAY),
    });
    expect(forward('card')).toEqual(first);
  });

  test('reverse reviews do not change the forward schedule', async () => {
    global.__seedDoc('card_mastery', 'user-1_set-1', {
      cards: {
        card: {
          successCount: 3,
          reviews: {
            forward: {
              dueAt: '2026-03-01T12:00:00.000Z',
              step: 2,
              lastReviewedAt: '2026-01-01T12:00:00.000Z',
              lastRating: 'knew',
              lastReviewId: 'forward-1',
            },
          },
        },
      },
    });
    await recordScheduledReview('user-1', 'set-1', 'card', {
      direction: 'reverse',
      rating: 'guessed',
      reviewId: 'reverse-1',
      reviewedAt: NOW,
    });
    const card = global.__readDoc('card_mastery', 'user-1_set-1').cards.card;
    expect(card.successCount).toBe(3);
    expect(card.reviews.forward).toMatchObject({ dueAt: '2026-03-01T12:00:00.000Z', step: 2 });
    expect(card.reviews.reverse.step).toBe(0);
    expect(card.reviews.reverse.lastRating).toBe('guessed');
    expect(Date.parse(card.reviews.reverse.dueAt) - NOW.getTime()).toBe(MS_PER_DAY);
  });
});
