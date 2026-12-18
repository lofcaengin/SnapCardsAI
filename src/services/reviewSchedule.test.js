import {
  DEFAULT_INTERVALS_DAYS,
  MS_PER_DAY,
  buildPracticeQueue,
  describeCardReview,
  directionState,
  nextReviewState,
  queueAfterResponse,
  reviewStatusText,
  scheduleAfterRating,
  summarizeReviews,
} from './reviewSchedule';

const NOW = new Date('2026-01-10T12:00:00.000Z');

function card(id) {
  return { id, word: id, english_translation: `${id}-en` };
}

function state(step, dueAt, reviewId = 'prev') {
  return {
    dueAt,
    step,
    lastReviewedAt: '2026-01-01T12:00:00.000Z',
    lastRating: 'knew',
    lastReviewId: reviewId,
  };
}

function daysAfter(iso, days) {
  return new Date(Date.parse(iso) + days * MS_PER_DAY).toISOString();
}

function statusText(summary) {
  return reviewStatusText(summary, (key, options = {}) => {
    const template = options.defaultValue || key;
    return template.replace('{count}', options.count);
  });
}

describe('review schedule', () => {
  test('knew walks the ladder and stays on the last step', () => {
    let current = null;
    const expectedDays = [1, 3, 7, 14, 30, 30];
    const expectedSteps = [1, 2, 3, 4, 4, 4];
    expectedDays.forEach((days, index) => {
      const reviewedAt = new Date(Date.parse('2026-01-10T12:00:00.000Z') + index * MS_PER_DAY);
      current = scheduleAfterRating(current, 'knew', { now: reviewedAt });
      expect(current.step).toBe(expectedSteps[index]);
      expect(Date.parse(current.dueAt) - reviewedAt.getTime()).toBe(days * MS_PER_DAY);
    });
    expect(DEFAULT_INTERVALS_DAYS).toEqual([1, 3, 7, 14, 30]);
  });

  test('guessed keeps the step and missed steps back to the first step', () => {
    const current = state(2, '2026-01-01T12:00:00.000Z');
    const guessed = scheduleAfterRating(current, 'guessed', { now: NOW, againDays: 1 });
    expect(guessed.step).toBe(2);
    expect(Date.parse(guessed.dueAt) - NOW.getTime()).toBe(MS_PER_DAY);

    const missed = scheduleAfterRating(current, 'missed', { now: NOW });
    expect(missed.step).toBe(1);
    expect(Date.parse(missed.dueAt) - NOW.getTime()).toBe(MS_PER_DAY);

    const floor = scheduleAfterRating(state(0, '2026-01-01T12:00:00.000Z'), 'missed', { now: NOW });
    expect(floor.step).toBe(0);
  });

  test('the ladder and the short interval are configurable', () => {
    const first = scheduleAfterRating(null, 'knew', { now: NOW, intervals: [2, 5] });
    expect(first.step).toBe(1);
    expect(Date.parse(first.dueAt) - NOW.getTime()).toBe(2 * MS_PER_DAY);
    const capped = scheduleAfterRating(first, 'knew', { now: NOW, intervals: [2, 5] });
    expect(capped.step).toBe(1);
    expect(Date.parse(capped.dueAt) - NOW.getTime()).toBe(5 * MS_PER_DAY);
    const again = scheduleAfterRating(state(1, '2026-01-01T12:00:00.000Z'), 'guessed', {
      now: NOW,
      againDays: 4,
    });
    expect(Date.parse(again.dueAt) - NOW.getTime()).toBe(4 * MS_PER_DAY);
  });

  test('legacy points do not create a schedule or an interval', () => {
    const legacy = { successCount: 3, lastResponse: 'knew' };
    expect(directionState(legacy, 'forward')).toBeNull();
    const described = describeCardReview(legacy, 'forward', NOW);
    expect(described.timing).toBe('new');
    expect(described.step).toBeNull();
    const first = scheduleAfterRating(null, 'knew', { now: NOW });
    expect(first.step).toBe(1);
    expect(Date.parse(first.dueAt) - NOW.getTime()).toBe(MS_PER_DAY);
  });

  test('the default queue is due cards, then new cards, and early cards stay out', () => {
    const cards = [card('fresh'), card('later'), card('due-old'), card('legacy'), card('due-new')];
    const records = {
      later: { reviews: { forward: state(3, '2026-02-01T12:00:00.000Z') } },
      'due-old': { reviews: { forward: state(1, '2026-01-01T12:00:00.000Z') } },
      legacy: { successCount: 3, lastResponse: 'knew' },
      'due-new': { reviews: { forward: state(2, '2026-01-09T12:00:00.000Z') } },
    };
    const queue = buildPracticeQueue(cards, records, { now: NOW });
    expect(queue.map((item) => item.card.id)).toEqual(['due-old', 'due-new', 'fresh', 'legacy']);
    expect(queue.every((item) => item.early === false && item.isRetry === false)).toBe(true);

    const all = buildPracticeQueue(cards, records, { now: NOW, practiceAll: true });
    expect(all.map((item) => item.card.id)).toEqual(['due-old', 'due-new', 'fresh', 'legacy', 'later']);
    expect(all[4].early).toBe(true);
  });

  test('shuffling stays inside due, new, and later groups', () => {
    const cards = [card('due-a'), card('fresh'), card('later'), card('due-b')];
    const records = {
      'due-a': { reviews: { forward: state(1, '2026-01-01T12:00:00.000Z') } },
      'due-b': { reviews: { forward: state(1, '2026-01-08T12:00:00.000Z') } },
      later: { reviews: { forward: state(2, '2026-03-01T12:00:00.000Z') } },
    };
    const queue = buildPracticeQueue(cards, records, {
      now: NOW,
      practiceAll: true,
      shuffle: true,
      rng: () => 0,
    });
    expect(queue.map((item) => item.card.id)).toEqual(['due-b', 'due-a', 'fresh', 'later']);
    expect(queue[3].early).toBe(true);
  });

  test('a miss is retried after the other cards, and that retry is not queued again', () => {
    const queue = [card('a'), card('b'), card('c')].map((entry) => ({
      card: entry,
      early: false,
      isRetry: false,
    }));
    const withRetry = queueAfterResponse(queue, 0, 'missed');
    expect(withRetry.map((item) => [item.card.id, item.isRetry])).toEqual([
      ['a', false],
      ['b', false],
      ['c', false],
      ['a', true],
    ]);
    expect(queueAfterResponse(withRetry, 3, 'missed')).toBe(withRetry);
    expect(queueAfterResponse(queue, 2, 'missed')).toBe(queue);
    expect(queueAfterResponse(queue, 0, 'knew')).toBe(queue);
  });

  test('an early review and a duplicate review id do not move the due date', () => {
    const current = state(3, '2026-02-01T12:00:00.000Z', 'r1');
    const early = nextReviewState(current, { rating: 'knew', reviewId: 'r2', reviewedAt: NOW });
    expect(early.changed).toBe(false);
    expect(early.state).toBe(current);

    const due = state(1, '2026-01-01T12:00:00.000Z', 'same');
    const duplicate = nextReviewState(due, {
      rating: 'knew',
      reviewId: 'same',
      reviewedAt: new Date('2026-04-01T12:00:00.000Z'),
    });
    expect(duplicate.changed).toBe(false);
    expect(duplicate.state.dueAt).toBe(due.dueAt);
  });

  test('reverse reviews are a separate queue', () => {
    const cards = [card('a')];
    const records = {
      a: { reviews: { reverse: state(1, '2026-01-01T12:00:00.000Z') } },
    };
    expect(buildPracticeQueue(cards, records, { now: NOW }).map((item) => item.card.id)).toEqual(['a']);
    expect(buildPracticeQueue(cards, records, { now: NOW, direction: 'reverse' })).toEqual([
      { card: cards[0], early: false, isRetry: false },
    ]);
    const forward = summarizeReviews(cards, records, NOW, 'forward');
    const reverse = summarizeReviews(cards, records, NOW, 'reverse');
    expect(forward).toEqual({ due: 0, fresh: 1, scheduled: 0, total: 1 });
    expect(reverse).toEqual({ due: 1, fresh: 0, scheduled: 0, total: 1 });
  });

  test('review status replaces a mastery percentage', () => {
    expect(statusText({ due: 0, fresh: 0, scheduled: 0, total: 3 })).toEqual({
      empty: true,
      title: 'Nothing due',
      detail: 'Scheduled cards come back on their review day.',
    });
    expect(statusText({ due: 0, fresh: 0, scheduled: 4, total: 4 })).toEqual({
      empty: true,
      title: 'Nothing due',
      detail: '4 scheduled. They come back on their review day.',
    });
    expect(statusText({ due: 2, fresh: 1, scheduled: 3, total: 6 }).title).toBe('2 due · 1 new · 3 scheduled');
  });

  test('a scheduled due date is a day count from the review time', () => {
    const reviewedAt = '2026-01-10T15:45:00.000Z';
    const next = scheduleAfterRating(state(1, '2026-01-01T00:00:00.000Z'), 'knew', { now: reviewedAt });
    expect(next.dueAt).toBe(daysAfter(reviewedAt, 3));
    expect(next.lastReviewedAt).toBe(reviewedAt);
  });
});
