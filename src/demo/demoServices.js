// In-browser stand-ins for the Firebase and Netlify services, used only when
// DEMO_MODE is on. Same function names and return shapes as src/services.
import {
  DEFAULT_AGAIN_DAYS,
  DEFAULT_INTERVALS_DAYS,
  directionState,
  nextReviewState,
  summarizeReviews,
} from '../services/reviewSchedule';
import { buildDemoData } from './demoSeed';
import { DEMO_USER } from './demoMode';

const STORAGE_KEY = 'snapcards-demo-v1';

function load() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (error) {
    // Unreadable storage: start over from the sample data.
  }
  const fresh = buildDemoData(DEMO_USER.uid);
  save(fresh);
  return fresh;
}

function save(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    // Private mode or full storage: the demo still works for this page view.
  }
}

function update(change) {
  const data = load();
  const result = change(data);
  save(data);
  return result;
}

function newId(data, prefix) {
  data.nextId = (data.nextId || 1) + 1;
  return `${prefix}-${Date.now().toString(36)}-${data.nextId}`;
}

const now = () => new Date().toISOString();
// A short wait so loading states look like the real app.
const settle = (value) => new Promise((resolve) => setTimeout(() => resolve(value), 120));

export function resetDemoData() {
  save(buildDemoData(DEMO_USER.uid));
}

// Sets

// Called when the account has no sets left: brings back one sample set.
export async function createDefaultSet(userId) {
  const sample = buildDemoData(userId);
  const [set] = Object.values(sample.sets);
  return settle(update((data) => {
    data.sets[set.id] = set;
    Object.values(sample.cards).forEach((card) => {
      if (card.setId === set.id) data.cards[card.id] = card;
    });
    data.mastery[`${userId}_${set.id}`] = sample.mastery[`${userId}_${set.id}`];
    return set;
  }));
}

export async function getUserSets(userId) {
  const data = load();
  const sets = Object.values(data.sets).filter((set) => set.userId === userId);
  sets.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return settle(sets);
}

export async function createSet(userId, setData) {
  return settle(update((data) => {
    const id = newId(data, 'set');
    const set = { ...setData, id, userId, cardCount: 0, createdAt: now(), updatedAt: now() };
    data.sets[id] = set;
    return set;
  }));
}

export async function updateSet(setId, updates) {
  update((data) => {
    if (data.sets[setId]) data.sets[setId] = { ...data.sets[setId], ...updates, updatedAt: now() };
  });
  return settle();
}

export async function deleteSet(setId) {
  update((data) => {
    delete data.sets[setId];
    Object.keys(data.cards).forEach((id) => {
      if (data.cards[id].setId === setId) delete data.cards[id];
    });
  });
  return settle();
}

export async function getSetById(setId) {
  const data = load();
  return settle(data.sets[setId] ? { ...data.sets[setId] } : null);
}

// Cards

export async function getSetCards(setId) {
  const data = load();
  const cards = Object.values(data.cards).filter((card) => card.setId === setId);
  cards.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  return settle(cards);
}

export async function addCardToSet(setId, userId, cardData) {
  return settle(update((data) => {
    const id = newId(data, 'card');
    const card = { ...cardData, id, setId, userId, createdAt: now(), updatedAt: now() };
    data.cards[id] = card;
    if (data.sets[setId]) {
      data.sets[setId].cardCount = (data.sets[setId].cardCount || 0) + 1;
      data.sets[setId].updatedAt = now();
    }
    return card;
  }));
}

export async function updateCard(cardId, updates) {
  update((data) => {
    if (data.cards[cardId]) data.cards[cardId] = { ...data.cards[cardId], ...updates, updatedAt: now() };
  });
  return settle();
}

export async function deleteCard(cardId, setId) {
  update((data) => {
    if (!data.cards[cardId]) return;
    delete data.cards[cardId];
    if (data.sets[setId]) {
      data.sets[setId].cardCount = Math.max(0, (data.sets[setId].cardCount || 1) - 1);
      data.sets[setId].updatedAt = now();
    }
  });
  return settle();
}

// Review schedule

export async function getSetMasteryStatus(userId, setId) {
  const data = load();
  const record = data.mastery[`${userId}_${setId}`];
  return settle(record ? record.cards || {} : {});
}

export async function getSetReviewSummary(userId, setId, cards, at = new Date()) {
  const records = await getSetMasteryStatus(userId, setId);
  return summarizeReviews(cards, records, at, 'forward');
}

// Same rules as masteryService.recordScheduledReview, without Firestore.
export async function recordScheduledReview(userId, setId, cardId, {
  direction,
  rating,
  reviewId,
  reviewedAt = new Date(),
  intervals = DEFAULT_INTERVALS_DAYS,
  againDays = DEFAULT_AGAIN_DAYS,
}) {
  return settle(update((data) => {
    const key = `${userId}_${setId}`;
    const base = data.mastery[key] || { userId, setId, cards: {} };
    const existingCard = base.cards[cardId] || {};
    const current = directionState(existingCard, direction);
    if (current && current.lastReviewId === reviewId) return current;
    const events = Array.isArray(existingCard.reviewEvents) ? existingCard.reviewEvents : [];
    if (events.some((event) => event.reviewId === reviewId)) return current;
    const result = nextReviewState(current, { rating, reviewId, reviewedAt, intervals, againDays });
    const reviews = { ...(existingCard.reviews || {}) };
    if (result.changed) reviews[direction] = result.state;
    base.cards[cardId] = {
      ...existingCard,
      reviews,
      reviewEvents: [...events, {
        rating,
        reviewedAt: new Date(reviewedAt).toISOString(),
        reviewId,
        direction,
      }],
    };
    data.mastery[key] = base;
    return result.changed ? result.state : current;
  }));
}

// Credits and AI usage

export async function getUserAICredits() {
  const { user } = load();
  return settle({
    remaining: user.aiCredits,
    textCredits: user.textCredits,
    isPremium: user.isPremium,
    lastCreditReset: null,
  });
}

function setCredit(field, credits) {
  update((data) => {
    const current = data.user[field];
    data.user[field] = credits < 0 ? Math.max(0, current + credits) : credits;
  });
  return settle(true);
}

export const updateUserAICredits = (userId, credits) => setCredit('aiCredits', credits);
export const updateUserTextCredits = (userId, credits) => setCredit('textCredits', credits);

export async function getSetAIUsage(setId) {
  const data = load();
  return settle(data.aiUsage[setId] || { used: false });
}

export async function updateSetAIUsage(setId, used) {
  update((data) => {
    data.aiUsage[setId] = { used, updatedAt: now() };
  });
  return settle(true);
}

// AI: canned answers. The real ones come from the Netlify OpenAI function.

// A few topics are recognised by keyword; anything else gets everyday words.
const TOPIC_CARDS = {
  kitchen: [
    ['der Löffel', 'the spoon', 'Gib mir bitte einen Löffel.', 'Please give me a spoon.'],
    ['die Gabel', 'the fork', 'Die Gabel liegt links vom Teller.', 'The fork is to the left of the plate.'],
    ['das Messer', 'the knife', 'Das Messer ist sehr scharf.', 'The knife is very sharp.'],
    ['der Teller', 'the plate', 'Stell den Teller in die Spülmaschine.', 'Put the plate in the dishwasher.'],
    ['die Schüssel', 'the bowl', 'Der Salat ist in der großen Schüssel.', 'The salad is in the big bowl.'],
    ['der Wasserkocher', 'the kettle', 'Der Wasserkocher ist gleich fertig.', 'The kettle is almost done.'],
    ['schälen', 'to peel', 'Kannst du die Kartoffeln schälen?', 'Can you peel the potatoes?'],
    ['der Kühlschrank', 'the fridge', 'Die Milch steht im Kühlschrank.', 'The milk is in the fridge.'],
  ],
  travel: [
    ['der Flughafen', 'the airport', 'Wir fahren um sechs zum Flughafen.', 'We leave for the airport at six.'],
    ['der Reisepass', 'the passport', 'Hast du deinen Reisepass dabei?', 'Do you have your passport with you?'],
    ['buchen', 'to book', 'Ich habe das Hotel schon gebucht.', 'I have already booked the hotel.'],
    ['der Koffer', 'the suitcase', 'Mein Koffer ist zu schwer.', 'My suitcase is too heavy.'],
    ['die Abfahrt', 'the departure', 'Die Abfahrt ist um 9:15 Uhr.', 'Departure is at 9:15.'],
    ['das Zimmer', 'the room', 'Das Zimmer hat einen Blick aufs Meer.', 'The room has a sea view.'],
    ['der Stadtplan', 'the city map', 'Am Bahnhof gibt es einen Stadtplan.', 'There is a city map at the station.'],
    ['die Sehenswürdigkeit', 'the sight', 'Der Dom ist die bekannteste Sehenswürdigkeit.', 'The cathedral is the best-known sight.'],
  ],
  body: [
    ['der Kopf', 'the head', 'Mir tut der Kopf weh.', 'My head hurts.'],
    ['die Schulter', 'the shoulder', 'Er klopft mir auf die Schulter.', 'He pats me on the shoulder.'],
    ['das Knie', 'the knee', 'Ich habe mir das Knie gestoßen.', 'I bumped my knee.'],
    ['der Rücken', 'the back', 'Nach dem Umzug tut mir der Rücken weh.', 'My back hurts after the move.'],
    ['die Hand', 'the hand', 'Gib mir deine Hand.', 'Give me your hand.'],
    ['der Fuß', 'the foot', 'Wir gehen zu Fuß.', 'We are going on foot.'],
    ['das Auge', 'the eye', 'Sie hat blaue Augen.', 'She has blue eyes.'],
    ['der Hals', 'the throat, the neck', 'Ich habe Halsschmerzen.', 'I have a sore throat.'],
  ],
  everyday: [
    ['das Frühstück', 'the breakfast', 'Das Frühstück ist um sieben fertig.', 'Breakfast is ready at seven.'],
    ['der Markt', 'the market', 'Samstags gehen wir auf den Markt.', 'On Saturdays we go to the market.'],
    ['bezahlen', 'to pay', 'Kann ich mit Karte bezahlen?', 'Can I pay by card?'],
    ['die Nachbarin', 'the neighbour', 'Unsere Nachbarin gießt die Blumen.', 'Our neighbour waters the flowers.'],
    ['der Schlüssel', 'the key', 'Ich finde meinen Schlüssel nicht.', 'I cannot find my key.'],
    ['spazieren gehen', 'to go for a walk', 'Nach dem Essen gehen wir spazieren.', 'After dinner we go for a walk.'],
    ['das Wetter', 'the weather', 'Das Wetter wird morgen besser.', 'The weather will be better tomorrow.'],
    ['die Wohnung', 'the flat', 'Die Wohnung hat einen Balkon.', 'The flat has a balcony.'],
  ],
};

const TOPIC_WORDS = [
  ['kitchen', /kitchen|cook|food|küche|kochen|mutfak|yemek/i],
  ['travel', /travel|trip|holiday|vacation|airport|hotel|reise|urlaub|seyahat|tatil/i],
  ['body', /body|health|doctor|körper|arzt|vücut|sağlık/i],
];

export async function generateFlashcards(prompt) {
  update((data) => {
    data.user.aiCredits = Math.max(0, data.user.aiCredits - 1);
  });
  const match = TOPIC_WORDS.find(([, pattern]) => pattern.test(String(prompt || '')));
  const rows = TOPIC_CARDS[match ? match[0] : 'everyday'];
  return new Promise((resolve) => setTimeout(() => resolve(rows.map(([word, english_translation, example_sentence_native, example_sentence_english]) => ({
    word,
    english_translation,
    example_sentence_native,
    example_sentence_english,
  }))), 900));
}

const DICTIONARY = {
  haus: ['das Haus', 'Haus', 'the house', 'noun'],
  zug: ['der Zug', 'Zug', 'the train', 'noun'],
  arbeit: ['die Arbeit', 'Arbeit', 'work', 'noun'],
  buch: ['das Buch', 'Buch', 'the book', 'noun'],
  stadt: ['die Stadt', 'Stadt', 'the city', 'noun'],
  zeit: ['die Zeit', 'Zeit', 'time', 'noun'],
  tag: ['der Tag', 'Tag', 'the day', 'noun'],
  freund: ['der Freund', 'Freund', 'the friend', 'noun'],
  kaffee: ['der Kaffee', 'Kaffee', 'the coffee', 'noun'],
  wasser: ['das Wasser', 'Wasser', 'the water', 'noun'],
  geht: ['gehen', 'gehen', 'to go', 'verb'],
  gehe: ['gehen', 'gehen', 'to go', 'verb'],
  kommt: ['kommen', 'kommen', 'to come', 'verb'],
  macht: ['machen', 'machen', 'to make, to do', 'verb'],
  sieht: ['sehen', 'sehen', 'to see', 'verb'],
  liest: ['lesen', 'lesen', 'to read', 'verb'],
  arbeitet: ['arbeiten', 'arbeiten', 'to work', 'verb'],
  kauft: ['kaufen', 'kaufen', 'to buy', 'verb'],
  schnell: ['schnell', 'schnell', 'fast', 'adjective'],
  heute: ['heute', 'heute', 'today', 'adverb'],
  morgen: ['morgen', 'morgen', 'tomorrow', 'adverb'],
  schön: ['schön', 'schön', 'beautiful, nice', 'adjective'],
};

export async function translateWordInContext(word, sentence) {
  const entry = DICTIONARY[String(word || '').toLowerCase()];
  const [shown, base, translation, partOfSpeech] = entry || [word, word, `${word} (demo translation)`, 'noun'];
  return new Promise((resolve) => setTimeout(() => resolve({
    word: shown,
    base_form: base,
    english_translation: translation,
    part_of_speech: partOfSpeech,
    verb_form: '',
    is_separable_verb: false,
    separable_prefix: '',
    example_sentence_native: sentence || '',
    example_sentence_english: 'Demo: the real app translates the sentence too.',
  }), 400));
}

// Reminders: the demo has no push server.

export async function currentPushEndpoint() {
  return null;
}

export async function enableReminders() {
  throw new Error('Reminders need the full app. The demo cannot send notifications.');
}

export async function disableReminders() {
  return settle();
}

export async function loadReminderQueue() {
  return settle([]);
}

export async function markReminderPresented() {
  return settle();
}
