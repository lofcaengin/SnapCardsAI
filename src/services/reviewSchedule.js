// Initial review ladder: 1, 3, 7, 14, then 30 days. Pass another ladder to tests.
export const DEFAULT_INTERVALS_DAYS = Object.freeze([1, 3, 7, 14, 30]);
export const DEFAULT_AGAIN_DAYS = 1;
export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function reviewDirection(swapLanguages) {
  return swapLanguages ? 'reverse' : 'forward';
}

export function directionState(record, direction) {
  const reviews = record && record.reviews;
  if (!reviews || !reviews[direction]) return null;
  return reviews[direction];
}

function dueTime(state) {
  if (!state || !state.dueAt) return null;
  const time = Date.parse(state.dueAt);
  return Number.isNaN(time) ? null : time;
}

export function isScheduledLater(state, now) {
  const time = dueTime(state);
  if (time === null) return false;
  return time > new Date(now).getTime();
}

export function reviewTiming(state, now) {
  if (!state) return 'new';
  return isScheduledLater(state, now) ? 'scheduled' : 'due';
}

function clampStep(step, intervals) {
  const last = intervals.length - 1;
  if (!Number.isInteger(step) || step < 0) return 0;
  return Math.min(step, last);
}

function addDays(now, days) {
  return new Date(new Date(now).getTime() + days * MS_PER_DAY).toISOString();
}

export function scheduleAfterRating(state, rating, {
  now,
  intervals = DEFAULT_INTERVALS_DAYS,
  againDays = DEFAULT_AGAIN_DAYS,
} = {}) {
  if (!intervals.length) throw new Error('Review intervals are empty.');
  const step = clampStep(state ? state.step : 0, intervals);
  const reviewedAt = new Date(now).toISOString();
  let nextStep = step;
  let days = againDays;
  if (rating === 'knew') {
    days = intervals[step];
    nextStep = Math.min(step + 1, intervals.length - 1);
  } else if (rating === 'missed') {
    nextStep = Math.max(step - 1, 0);
  }
  return {
    dueAt: addDays(now, days),
    step: nextStep,
    lastReviewedAt: reviewedAt,
    lastRating: rating,
  };
}

// A repeated review id, or a card that is not due yet, leaves the schedule alone.
export function nextReviewState(state, {
  rating,
  reviewId,
  reviewedAt,
  intervals = DEFAULT_INTERVALS_DAYS,
  againDays = DEFAULT_AGAIN_DAYS,
}) {
  if (state && state.lastReviewId === reviewId) {
    return { changed: false, state };
  }
  if (isScheduledLater(state, reviewedAt)) {
    return { changed: false, state };
  }
  const next = scheduleAfterRating(state, rating, { now: reviewedAt, intervals, againDays });
  return { changed: true, state: { ...next, lastReviewId: reviewId } };
}

function shuffleItems(items, rng) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildPracticeQueue(cards, records = {}, {
  now = new Date(),
  direction = 'forward',
  practiceAll = false,
  shuffle = false,
  rng = Math.random,
} = {}) {
  const due = [];
  const fresh = [];
  const later = [];
  cards.forEach((card, index) => {
    const state = directionState(records[card.id], direction);
    const timing = reviewTiming(state, now);
    const item = { card, early: timing === 'scheduled', isRetry: false, index, state };
    if (timing === 'due') due.push(item);
    else if (timing === 'new') fresh.push(item);
    else if (practiceAll) later.push(item);
  });
  const byDue = (a, b) => (dueTime(a.state) - dueTime(b.state)) || (a.index - b.index);
  due.sort(byDue);
  later.sort(byDue);
  const groups = shuffle ? [due, fresh, later].map((group) => shuffleItems(group, rng)) : [due, fresh, later];
  return groups.flat().map(({ card, early, isRetry }) => ({ card, early, isRetry }));
}

export function queueAfterResponse(queue, index, response) {
  const item = queue[index];
  if (!item || response !== 'missed' || item.isRetry || index >= queue.length - 1) return queue;
  return [...queue, { card: item.card, early: item.early, isRetry: true }];
}

export function summarizeReviews(cards, records = {}, now = new Date(), direction = 'forward') {
  const summary = { due: 0, fresh: 0, scheduled: 0, total: cards.length };
  cards.forEach((card) => {
    const timing = reviewTiming(directionState(records[card.id], direction), now);
    if (timing === 'due') summary.due += 1;
    else if (timing === 'new') summary.fresh += 1;
    else summary.scheduled += 1;
  });
  return summary;
}

export function describeCardReview(record, direction, now = new Date()) {
  const state = directionState(record, direction);
  return {
    timing: reviewTiming(state, now),
    step: state ? state.step : null,
    dueAt: state && state.dueAt ? new Date(state.dueAt) : null,
    lastReviewedAt: state && state.lastReviewedAt ? new Date(state.lastReviewedAt) : null,
    lastRating: state ? state.lastRating || null : null,
  };
}

export function reviewStatusText(summary, t) {
  const due = summary.due || 0;
  const fresh = summary.fresh || 0;
  const scheduled = summary.scheduled || 0;
  if (due === 0 && fresh === 0) {
    return {
      empty: true,
      title: t('sets.nothingDue', { defaultValue: 'Nothing due' }),
      detail: scheduled > 0
        ? t('sets.nothingDueScheduled', {
          count: scheduled,
          defaultValue: '{count} scheduled. They come back on their review day.',
        })
        : t('sets.nothingDueDetail', { defaultValue: 'Scheduled cards come back on their review day.' }),
    };
  }
  const parts = [];
  if (due) parts.push(t('sets.dueCount', { count: due, defaultValue: '{count} due' }));
  if (fresh) parts.push(t('sets.newCount', { count: fresh, defaultValue: '{count} new' }));
  if (scheduled) parts.push(t('sets.scheduledCount', { count: scheduled, defaultValue: '{count} scheduled' }));
  return { empty: false, title: parts.join(' · '), detail: '' };
}
