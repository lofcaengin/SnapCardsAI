const { evaluateEvents, rankDifficultWords, selectDifficultWord, noticePayload } = require('../../netlify/functions/difficultWords');

function missed(day, id, direction = 'forward') {
  return { rating: 'missed', reviewedAt: `${day}T12:00:00.000Z`, reviewId: id, direction };
}

function rated(day, rating, id, direction = 'forward') {
  return { rating, reviewedAt: `${day}T12:00:00.000Z`, reviewId: id, direction };
}

const fiveDays = [
  missed('2026-01-01', 'm1'),
  missed('2026-01-04', 'm2'),
  missed('2026-01-08', 'm3'),
  missed('2026-01-12', 'm4'),
  missed('2026-01-15', 'm5'),
];

function dueCard(id, events, dueAt = '2026-01-16T00:00:00.000Z') {
  return {
    setId: 'set-1',
    cards: {
      [id]: {
        reviewEvents: events,
        reviews: {
          forward: {
            dueAt,
            step: 0,
            lastReviewedAt: events[events.length - 1].reviewedAt,
            lastRating: events[events.length - 1].rating,
            lastReviewId: events[events.length - 1].reviewId,
          },
        },
      },
    },
  };
}

describe('difficult word eligibility', () => {
  test('five missed days spanning 14 calendar days qualify when the card is due', () => {
    expect(evaluateEvents(fiveDays).eligible).toBe(true);
    expect(evaluateEvents(fiveDays).missedDays).toBe(5);
    expect(selectDifficultWord([dueCard('card-a', fiveDays)], {}, '2026-01-16T12:00:00.000Z').cardId).toBe('card-a');
  });

  test('four missed days, or a 13-day span, do not qualify', () => {
    expect(evaluateEvents([
      missed('2026-01-01', 'a'),
      missed('2026-01-05', 'b'),
      missed('2026-01-09', 'c'),
      missed('2026-01-15', 'd'),
    ]).eligible).toBe(false);
    const thirteen = [
      missed('2026-01-01', 'a'),
      missed('2026-01-03', 'b'),
      missed('2026-01-06', 'c'),
      missed('2026-01-10', 'd'),
      missed('2026-01-14', 'e'),
    ];
    expect(evaluateEvents(thirteen).eligible).toBe(false);
  });

  test('two misses on the same UTC day count once', () => {
    const events = [
      missed('2026-01-01', 'a'),
      { ...missed('2026-01-01', 'b'), reviewedAt: '2026-01-01T18:00:00.000Z' },
      missed('2026-01-04', 'c'),
      missed('2026-01-08', 'd'),
      missed('2026-01-12', 'e'),
    ];
    expect(evaluateEvents(events).missedDays).toBe(4);
    expect(evaluateEvents(events).eligible).toBe(false);
  });

  test('Guessed it adds no missed day and breaks the two-miss streak', () => {
    const events = [...fiveDays, rated('2026-01-16', 'guessed', 'g')];
    expect(evaluateEvents(events).missedDays).toBe(5);
    expect(evaluateEvents(events).eligible).toBe(false);
  });

  test('Knew it drops earlier misses from the count', () => {
    const events = [...fiveDays, rated('2026-01-16', 'knew', 'k'), missed('2026-01-17', 'later')];
    expect(evaluateEvents(events).eligible).toBe(false);
    expect(evaluateEvents(events).missedDays).toBe(1);
  });

  test('a card that is not due, or has no review events, is not selected', () => {
    const later = dueCard('card-a', fiveDays, '2026-01-20T00:00:00.000Z');
    expect(selectDifficultWord([later], {}, '2026-01-16T12:00:00.000Z')).toBeNull();
    expect(selectDifficultWord([{
      setId: 'set-1',
      cards: {
        legacy: {
          reviews: {
            forward: {
              dueAt: '2026-01-01T00:00:00.000Z',
              lastRating: 'missed',
              lastReviewId: 'old',
            },
          },
        },
      },
    }], {}, '2026-01-16T12:00:00.000Z')).toBeNull();
  });

  test('selection prefers more missed days, then the earlier due date, then card id', () => {
    const six = [...fiveDays, missed('2026-01-16', 'm6')];
    const chosen = selectDifficultWord([
      dueCard('card-b', fiveDays, '2026-01-10T00:00:00.000Z'),
      dueCard('card-a', six, '2026-01-16T00:00:00.000Z'),
    ], {}, '2026-01-17T00:00:00.000Z');
    expect(chosen.cardId).toBe('card-a');

    const tie = selectDifficultWord([
      dueCard('card-b', fiveDays, '2026-01-10T00:00:00.000Z'),
      dueCard('card-a', fiveDays, '2026-01-12T00:00:00.000Z'),
    ], {}, '2026-01-17T00:00:00.000Z');
    expect(tie.cardId).toBe('card-b');

    const sameDue = selectDifficultWord([
      dueCard('card-b', fiveDays, '2026-01-10T00:00:00.000Z'),
      dueCard('card-a', fiveDays, '2026-01-10T00:00:00.000Z'),
    ], {}, '2026-01-17T00:00:00.000Z');
    expect(sameDue.cardId).toBe('card-a');
  });

  test('eligible directions from different sets are ranked together', () => {
    const other = {
      ...dueCard('card-b', fiveDays, '2026-01-10T00:00:00.000Z'),
      setId: 'set-2',
    };
    const ranked = rankDifficultWords([
      dueCard('card-a', fiveDays, '2026-01-12T00:00:00.000Z'),
      other,
    ], {}, '2026-01-17T00:00:00.000Z');
    expect(ranked.map((item) => [item.setId, item.cardId, item.direction])).toEqual([
      ['set-2', 'card-b', 'forward'],
      ['set-1', 'card-a', 'forward'],
    ]);
    expect(noticePayload().url).toBe('/reminders');
  });

  test('reviews on or before the last presented card do not count', () => {
    expect(evaluateEvents(fiveDays, '2026-01-15T12:00:00.000Z').eligible).toBe(false);
    const later = [
      ...fiveDays,
      missed('2026-01-20', 'n1'),
      missed('2026-01-23', 'n2'),
      missed('2026-01-27', 'n3'),
      missed('2026-01-31', 'n4'),
      missed('2026-02-03', 'n5'),
    ];
    expect(evaluateEvents(later, '2026-01-15T12:00:00.000Z').eligible).toBe(true);
  });
});
