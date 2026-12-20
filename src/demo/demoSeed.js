import { MS_PER_DAY, nextReviewState } from '../services/reviewSchedule';

// Sample sets for the demo account. Each card: word, translation, and the
// sentence it came from, like a card saved from a text.
const SETS = [
  {
    id: 'demo-reise',
    name: 'Reise',
    language: 'German',
    cards: [
      ['die Fahrkarte', 'the ticket', 'Ich kaufe eine Fahrkarte nach Berlin.', 'I am buying a ticket to Berlin.'],
      ['der Bahnsteig', 'the platform', 'Der Zug fährt von Bahnsteig 4 ab.', 'The train leaves from platform 4.'],
      ['umsteigen', 'to change (trains)', 'In Köln müssen wir umsteigen.', 'We have to change trains in Cologne.'],
      ['die Verspätung', 'the delay', 'Der Zug hat zehn Minuten Verspätung.', 'The train is ten minutes late.'],
      ['das Gepäck', 'the luggage', 'Wo kann ich mein Gepäck abgeben?', 'Where can I drop off my luggage?'],
      ['die Unterkunft', 'the accommodation', 'Wir suchen noch eine Unterkunft für zwei Nächte.', 'We are still looking for a place to stay for two nights.'],
      ['abfahren', 'to depart', 'Der Bus fährt um acht Uhr ab.', 'The bus departs at eight.'],
      ['der Ausweis', 'the ID card', 'Bitte zeigen Sie Ihren Ausweis.', 'Please show your ID.'],
    ],
    // Days ago each card was first learned, and how many Knew ratings it has.
    history: [[20, 4], [14, 3], [9, 3], [4, 2], [2, 1], [1, 1]],
  },
  {
    id: 'demo-kueche',
    name: 'Küche',
    language: 'German',
    cards: [
      ['der Topf', 'the pot', 'Der Topf steht auf dem Herd.', 'The pot is on the stove.'],
      ['die Pfanne', 'the frying pan', 'Ich brate die Eier in der Pfanne.', 'I fry the eggs in the pan.'],
      ['umrühren', 'to stir', 'Bitte die Suppe ab und zu umrühren.', 'Please stir the soup now and then.'],
      ['das Schneidebrett', 'the chopping board', 'Leg das Gemüse auf das Schneidebrett.', 'Put the vegetables on the chopping board.'],
      ['der Backofen', 'the oven', 'Der Backofen braucht zehn Minuten zum Vorheizen.', 'The oven needs ten minutes to preheat.'],
      ['die Zutat', 'the ingredient', 'Uns fehlt noch eine Zutat.', 'We are still missing one ingredient.'],
    ],
    history: [],
  },
  {
    id: 'demo-arbeit',
    name: 'Arbeit',
    language: 'German',
    cards: [
      ['die Besprechung', 'the meeting', 'Die Besprechung beginnt um zehn.', 'The meeting starts at ten.'],
      ['der Termin', 'the appointment', 'Ich habe morgen einen Termin beim Kunden.', 'I have an appointment with the client tomorrow.'],
      ['die Frist', 'the deadline', 'Die Frist endet am Freitag.', 'The deadline is on Friday.'],
      ['der Kollege', 'the colleague', 'Mein Kollege ist heute im Homeoffice.', 'My colleague is working from home today.'],
      ['die Rechnung', 'the invoice', 'Die Rechnung ist noch nicht bezahlt.', 'The invoice has not been paid yet.'],
    ],
    history: [[6, 3], [5, 2], [3, 1]],
  },
];

// Replays Knew ratings a day apart so the sample sets show real progress:
// some cards due today, some scheduled, the rest new.
function seededMastery(setId, cardIds, history, now) {
  const cards = {};
  history.forEach(([daysAgo, knewCount], index) => {
    const cardId = cardIds[index];
    let state = null;
    const reviewEvents = [];
    let at = now - daysAgo * MS_PER_DAY;
    for (let i = 0; i < knewCount; i += 1) {
      const reviewId = `${cardId}-seed-${i}`;
      const reviewedAt = new Date(Math.min(at, now)).toISOString();
      const result = nextReviewState(state, { rating: 'knew', reviewId, reviewedAt });
      if (!result.changed) break;
      state = result.state;
      reviewEvents.push({ rating: 'knew', reviewedAt, reviewId, direction: 'forward' });
      at = Date.parse(state.dueAt);
      if (at > now) break;
    }
    if (state) cards[cardId] = { reviews: { forward: state }, reviewEvents };
  });
  return { userId: 'demo-user', setId, cards };
}

export function buildDemoData(userId, now = Date.now()) {
  const sets = {};
  const cards = {};
  const mastery = {};
  SETS.forEach((set, setIndex) => {
    const createdAt = new Date(now - (30 - setIndex) * MS_PER_DAY).toISOString();
    const cardIds = set.cards.map((_, i) => `${set.id}-${i + 1}`);
    set.cards.forEach(([word, translation, native, english], i) => {
      cards[cardIds[i]] = {
        id: cardIds[i],
        setId: set.id,
        userId,
        word,
        english_translation: translation,
        example_sentence_native: native,
        example_sentence_english: english,
        createdAt: new Date(Date.parse(createdAt) + i * 1000).toISOString(),
        updatedAt: createdAt,
      };
    });
    sets[set.id] = {
      id: set.id,
      name: set.name,
      language: set.language,
      userId,
      cardCount: set.cards.length,
      createdAt,
      updatedAt: new Date(now - setIndex * 60 * 1000).toISOString(),
    };
    mastery[`${userId}_${set.id}`] = seededMastery(set.id, cardIds, set.history, now);
  });
  return {
    sets,
    cards,
    mastery,
    aiUsage: {},
    user: { aiCredits: 3, textCredits: 3, isPremium: false },
    nextId: 1,
  };
}
