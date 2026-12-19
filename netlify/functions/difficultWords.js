const crypto = require('crypto');

const RESERVATION_WINDOW_MS = 168 * 60 * 60 * 1000;
const RESERVATION_TTL_MS = 5 * 60 * 1000;
const MIN_MISSED_DAYS = 5;
const MIN_DAY_SPAN = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const NOTICE_TITLE = 'Flash Cards';
const NOTICE_BODY = 'A card is ready for review.';

function directionState(record, direction) {
  const reviews = record && record.reviews;
  if (!reviews || !reviews[direction]) return null;
  return reviews[direction];
}

function isDue(state, now) {
  if (!state) return false;
  if (!state.dueAt) return true;
  const time = Date.parse(state.dueAt);
  if (Number.isNaN(time)) return true;
  return time <= new Date(now).getTime();
}

function utcDay(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function daySpan(first, last) {
  return Math.round(
    (Date.parse(`${last}T00:00:00.000Z`) - Date.parse(`${first}T00:00:00.000Z`)) / MS_PER_DAY
  );
}

function windowStart(events, lastNotifiedAt) {
  let knewAt = null;
  events.forEach((event) => {
    if (event.rating !== 'knew') return;
    const time = Date.parse(event.reviewedAt);
    if (!Number.isNaN(time) && (knewAt === null || time > knewAt)) knewAt = time;
  });
  const notifiedAt = lastNotifiedAt ? Date.parse(lastNotifiedAt) : null;
  if (knewAt === null) return Number.isNaN(notifiedAt) ? null : notifiedAt;
  if (notifiedAt === null || Number.isNaN(notifiedAt)) return knewAt;
  return Math.max(knewAt, notifiedAt);
}

function evaluateEvents(events, lastNotifiedAt) {
  const start = windowStart(events, lastNotifiedAt);
  const counted = events
    .filter((event) => {
      const time = Date.parse(event.reviewedAt);
      return !Number.isNaN(time) && (start === null || time > start);
    })
    .sort((a, b) => Date.parse(a.reviewedAt) - Date.parse(b.reviewedAt) || String(a.reviewId).localeCompare(String(b.reviewId)));

  const missedDays = [];
  const seen = new Set();
  counted.forEach((event) => {
    if (event.rating !== 'missed') return;
    const day = utcDay(event.reviewedAt);
    if (!day || seen.has(day)) return;
    seen.add(day);
    missedDays.push(day);
  });

  const recent = counted.slice(-2);
  const streak = recent.length === 2 && recent.every((event) => event.rating === 'missed');
  const span = missedDays.length >= 2 ? daySpan(missedDays[0], missedDays[missedDays.length - 1]) : 0;
  return {
    eligible: missedDays.length >= MIN_MISSED_DAYS && span >= MIN_DAY_SPAN && streak,
    missedDays: missedDays.length,
  };
}

function rankDifficultWords(masteryDocs, sentAtByCard = {}, now = new Date()) {
  const candidates = [];
  masteryDocs.forEach((doc) => {
    Object.entries(doc.cards || {}).forEach(([cardId, card]) => {
      const events = Array.isArray(card.reviewEvents) ? card.reviewEvents : [];
      ['forward', 'reverse'].forEach((direction) => {
        const state = directionState(card, direction);
        if (!isDue(state, now)) return;
        const verdict = evaluateEvents(
          events.filter((event) => event.direction === direction),
          sentAtByCard[cardId]
        );
        if (!verdict.eligible) return;
        candidates.push({
          cardId,
          setId: doc.setId,
          direction,
          missedDays: verdict.missedDays,
          dueAt: state.dueAt,
        });
      });
    });
  });

  return candidates.sort((a, b) => {
    if (b.missedDays !== a.missedDays) return b.missedDays - a.missedDays;
    const due = Date.parse(a.dueAt) - Date.parse(b.dueAt);
    if (due !== 0) return due;
    if (a.cardId !== b.cardId) return a.cardId < b.cardId ? -1 : 1;
    return a.direction < b.direction ? -1 : 1;
  });
}

function selectDifficultWord(masteryDocs, sentAtByCard = {}, now = new Date()) {
  return rankDifficultWords(masteryDocs, sentAtByCard, now)[0] || null;
}

function withinWindow(iso, nowIso) {
  if (!iso) return false;
  return Date.parse(nowIso) - Date.parse(iso) < RESERVATION_WINDOW_MS;
}

function reservationHeld(notice, nowIso) {
  const reservation = notice && notice.reservation;
  if (!reservation || reservation.status === 'released' || reservation.status === 'sent') return false;
  if (reservation.status === 'unknown') return withinWindow(notice.lastUnknownAt, nowIso);
  const expires = Date.parse(reservation.expiresAt);
  return !Number.isNaN(expires) && Date.parse(nowIso) < expires;
}

function noticePayload() {
  return {
    title: NOTICE_TITLE,
    body: NOTICE_BODY,
    url: '/reminders',
  };
}

function classifyPush(result) {
  const status = result && (result.statusCode || result.status);
  if (status >= 200 && status < 300) return 'accepted';
  if (status === 404 || status === 410) return 'gone';
  if (status >= 400 && status < 500) return 'failed';
  return 'unknown';
}

async function loadMastery(tx, refs) {
  const docs = [];
  for (const ref of refs) {
    const snap = await tx.get(ref);
    if (snap.exists) docs.push(snap.data());
  }
  return docs;
}

async function reserveDifficultWord(db, userId, now = new Date()) {
  const nowIso = new Date(now).toISOString();
  const noticeRef = db.collection('difficult_word_notices').doc(userId);
  const mastery = await db.collection('card_mastery').where('userId', '==', userId).get();
  const refs = mastery.docs.map((doc) => doc.ref);

  return db.runTransaction(async (tx) => {
    const noticeSnap = await tx.get(noticeRef);
    const notice = noticeSnap.exists ? noticeSnap.data() : {};
    const docs = await loadMastery(tx, refs);
    if (withinWindow(notice.lastAcceptedAt, nowIso) || withinWindow(notice.lastUnknownAt, nowIso)) {
      return { reserved: false, reason: 'cap' };
    }
    if (reservationHeld(notice, nowIso)) return { reserved: false, reason: 'held' };
    const choice = selectDifficultWord(docs, notice.sentAtByCard || {}, nowIso);
    if (!choice) return { reserved: false, reason: 'none' };
    const reservation = {
      id: crypto.randomUUID(),
      ...choice,
      at: nowIso,
      expiresAt: new Date(Date.parse(nowIso) + RESERVATION_TTL_MS).toISOString(),
      status: 'held',
      sent: false,
    };
    tx.set(noticeRef, {
      userId,
      reservation,
      sentAtByCard: notice.sentAtByCard || {},
      lastAcceptedAt: notice.lastAcceptedAt || null,
      lastUnknownAt: notice.lastUnknownAt || null,
    });
    return { reserved: true, reservationId: reservation.id, ...choice };
  });
}

async function releaseReservation(db, userId, reservationId) {
  const noticeRef = db.collection('difficult_word_notices').doc(userId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(noticeRef);
    const data = snap.exists ? snap.data() : null;
    if (!data || !data.reservation || data.reservation.id !== reservationId) return { released: false };
    if (data.reservation.status === 'unknown' || data.reservation.sent) return { released: false };
    tx.set(noticeRef, {
      ...data,
      reservation: { ...data.reservation, status: 'released' },
    });
    return { released: true };
  });
}

async function markUnknown(db, userId, reservationId, now = new Date()) {
  const nowIso = new Date(now).toISOString();
  const noticeRef = db.collection('difficult_word_notices').doc(userId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(noticeRef);
    const data = snap.exists ? snap.data() : null;
    if (!data || !data.reservation || data.reservation.id !== reservationId) return { unknown: false };
    if (data.reservation.sent) return { unknown: false };
    tx.set(noticeRef, {
      ...data,
      lastUnknownAt: nowIso,
      reservation: { ...data.reservation, status: 'unknown' },
    });
    return { unknown: true };
  });
}

async function recordNotificationSent(db, userId, now = new Date(), reservationId) {
  const nowIso = new Date(now).toISOString();
  const noticeRef = db.collection('difficult_word_notices').doc(userId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(noticeRef);
    const data = snap.exists ? snap.data() : null;
    if (!data || !data.reservation || data.reservation.sent) return { sent: false };
    if (reservationId && data.reservation.id !== reservationId) return { sent: false };
    tx.set(noticeRef, {
      ...data,
      lastAcceptedAt: nowIso,
      lastUnknownAt: null,
      reservation: { ...data.reservation, sent: true, sentAt: nowIso, status: 'sent' },
      sentAtByCard: data.sentAtByCard || {},
    });
    return { sent: true, cardId: data.reservation.cardId || null };
  });
}

async function ownedSets(db, userId) {
  const snap = await db.collection('flashcard_sets').where('userId', '==', userId).get();
  const sets = {};
  snap.docs.forEach((doc) => {
    sets[doc.id] = doc.data() || {};
  });
  return sets;
}

async function listEligibleReminders(db, userId, now = new Date()) {
  const sets = await ownedSets(db, userId);
  const mastery = await db.collection('card_mastery').where('userId', '==', userId).get();
  const docs = mastery.docs
    .map((doc) => doc.data())
    .filter((doc) => doc && sets[doc.setId] && (!doc.userId || doc.userId === userId));
  const noticeSnap = await db.collection('difficult_word_notices').doc(userId).get();
  const notice = noticeSnap.exists ? noticeSnap.data() : {};
  const ranked = rankDifficultWords(docs, notice.sentAtByCard || {}, now);
  const queue = [];
  for (const item of ranked) {
    if (!sets[item.setId]) continue;
    const cardSnap = await db.collection('flashcards').doc(item.cardId).get();
    if (!cardSnap.exists) continue;
    const card = cardSnap.data() || {};
    if (card.setId !== item.setId) continue;
    if (card.userId && card.userId !== userId) continue;
    queue.push({
      setId: item.setId,
      cardId: item.cardId,
      direction: item.direction,
      setName: sets[item.setId].name || '',
      setLanguage: sets[item.setId].language || '',
      card: {
        id: item.cardId,
        word: card.word || '',
        english_translation: card.english_translation || '',
        example_sentence_native: card.example_sentence_native || '',
        example_sentence_english: card.example_sentence_english || '',
      },
    });
  }
  return queue;
}

async function markCardPresented(db, userId, cardId, now = new Date()) {
  if (!cardId || typeof cardId !== 'string') return { marked: false };
  const cardSnap = await db.collection('flashcards').doc(cardId).get();
  if (!cardSnap.exists) return { marked: false };
  const card = cardSnap.data() || {};
  if (!card.setId) return { marked: false };
  const setSnap = await db.collection('flashcard_sets').doc(card.setId).get();
  if (!setSnap.exists || setSnap.data().userId !== userId) return { marked: false };
  if (card.userId && card.userId !== userId) return { marked: false };
  const nowIso = new Date(now).toISOString();
  const noticeRef = db.collection('difficult_word_notices').doc(userId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(noticeRef);
    const data = snap.exists ? snap.data() : { userId };
    tx.set(noticeRef, {
      ...data,
      userId,
      sentAtByCard: { ...(data.sentAtByCard || {}), [cardId]: nowIso },
    });
  });
  return { marked: true };
}

async function recheckChoice(db, userId, choice, now = new Date()) {
  const setSnap = await db.collection('flashcard_sets').doc(choice.setId).get();
  if (!setSnap.exists || setSnap.data().userId !== userId) return false;
  const cardSnap = await db.collection('flashcards').doc(choice.cardId).get();
  if (!cardSnap.exists) return false;
  const card = cardSnap.data();
  if (card.setId !== choice.setId) return false;
  if (card.userId && card.userId !== userId) return false;

  const noticeSnap = await db.collection('difficult_word_notices').doc(userId).get();
  const notice = noticeSnap.exists ? noticeSnap.data() : {};
  const masterySnap = await db.collection('card_mastery').doc(`${userId}_${choice.setId}`).get();
  if (!masterySnap.exists) return false;
  const mastery = masterySnap.data();
  if (mastery.userId && mastery.userId !== userId) return false;
  const record = (mastery.cards || {})[choice.cardId];
  if (!record) return false;
  const state = directionState(record, choice.direction);
  if (!isDue(state, now)) return false;
  const events = Array.isArray(record.reviewEvents) ? record.reviewEvents : [];
  return evaluateEvents(
    events.filter((event) => event.direction === choice.direction),
    (notice.sentAtByCard || {})[choice.cardId]
  ).eligible;
}

async function removeEndpoints(db, userId, endpoints) {
  if (!endpoints.length) return;
  const ref = db.collection('push_subscriptions').doc(userId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    const data = snap.data();
    const subscriptions = (data.subscriptions || []).filter((item) => !endpoints.includes(item.endpoint));
    tx.set(ref, {
      ...data,
      subscriptions,
      optedIn: subscriptions.length > 0 && data.optedIn !== false,
    });
  });
}

async function sendReservedDifficultWord(db, userId, reserved, { now = new Date(), sendPush } = {}) {
  if (typeof sendPush !== 'function') throw new Error('Push sender is required');
  const subSnap = await db.collection('push_subscriptions').doc(userId).get();
  const sub = subSnap.exists ? subSnap.data() : null;
  if (!sub || sub.userId !== userId || !sub.optedIn || !Array.isArray(sub.subscriptions) || !sub.subscriptions.length) {
    await releaseReservation(db, userId, reserved.reservationId);
    return { sent: false, reason: 'opted-out' };
  }

  const stillValid = (await listEligibleReminders(db, userId, now)).length > 0;
  if (!stillValid) {
    await releaseReservation(db, userId, reserved.reservationId);
    return { sent: false, reason: 'stale' };
  }

  const payload = noticePayload(reserved);
  const gone = [];
  let accepted = 0;
  let unknown = 0;
  let failed = 0;
  for (const subscription of sub.subscriptions) {
    let outcome = 'unknown';
    try {
      outcome = classifyPush(await sendPush(subscription, payload));
    } catch (error) {
      outcome = classifyPush(error);
    }
    if (outcome === 'accepted') accepted += 1;
    else if (outcome === 'gone') {
      gone.push(subscription.endpoint);
      failed += 1;
    } else if (outcome === 'failed') failed += 1;
    else unknown += 1;
  }
  await removeEndpoints(db, userId, gone);

  if (accepted) {
    const marked = await recordNotificationSent(db, userId, now, reserved.reservationId);
    if (!marked.sent) {
      await markUnknown(db, userId, reserved.reservationId, now);
      return { sent: false, reason: 'unknown', reservationId: reserved.reservationId };
    }
    return { sent: true, ...reserved, payload };
  }
  if (unknown) {
    await markUnknown(db, userId, reserved.reservationId, now);
    return { sent: false, reason: 'unknown', reservationId: reserved.reservationId };
  }
  await releaseReservation(db, userId, reserved.reservationId);
  return { sent: false, reason: failed ? 'failed' : 'none', reservationId: reserved.reservationId };
}

async function deliverDifficultWord(db, userId, { now = new Date(), sendPush } = {}) {
  const subSnap = await db.collection('push_subscriptions').doc(userId).get();
  const sub = subSnap.exists ? subSnap.data() : null;
  if (!sub || sub.userId !== userId || !sub.optedIn || !Array.isArray(sub.subscriptions) || !sub.subscriptions.length) {
    return { sent: false, reason: 'opted-out' };
  }
  const reserved = await reserveDifficultWord(db, userId, now);
  if (!reserved.reserved) return { sent: false, reason: reserved.reason };
  return sendReservedDifficultWord(db, userId, reserved, { now, sendPush });
}

module.exports = {
  RESERVATION_WINDOW_MS,
  RESERVATION_TTL_MS,
  NOTICE_TITLE,
  NOTICE_BODY,
  evaluateEvents,
  rankDifficultWords,
  selectDifficultWord,
  listEligibleReminders,
  markCardPresented,
  reserveDifficultWord,
  releaseReservation,
  recordNotificationSent,
  recheckChoice,
  deliverDifficultWord,
  sendReservedDifficultWord,
  noticePayload,
};
