// Same numbers the app already enforces: 3 free / 30 premium credits,
// 20 / 50 word prompts, 30 / 300 words per text import, one free use per set.
const STANDARD_CREDITS = 3;
const PREMIUM_CREDITS = 30;

function daysBetween(date1, date2) {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round(Math.abs((date2 - date1) / oneDay));
}

function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  return null;
}

function normalizeUser(user, now) {
  const isPremium = Boolean(user && user.isPremium);
  const allowance = isPremium ? PREMIUM_CREDITS : STANDARD_CREDITS;
  const lastReset = toDate(user && user.lastCreditReset);
  const aiCredits = user && typeof user.aiCredits === 'number' ? user.aiCredits : 3;
  const textCredits = user && typeof user.textCredits === 'number' ? user.textCredits : 3;
  if (!lastReset || daysBetween(lastReset, now) >= 30) {
    return {
      aiCredits: allowance,
      textCredits: allowance,
      isPremium,
      lastCreditReset: now,
      reset: true,
    };
  }
  return { aiCredits, textCredits, isPremium, lastCreditReset: lastReset, reset: false };
}

function wordCount(prompt) {
  return String(prompt || '').trim().split(/\s+/).filter(Boolean).length;
}

function applyGenerate({ user: rawUser, usage: rawUsage }, { prompt, now = new Date() }) {
  const normalized = normalizeUser(rawUser, now);
  const didReset = normalized.reset;
  delete normalized.reset;
  const premium = normalized.isPremium;
  const deny = (status, limitType, error) => ({
    ok: false,
    status,
    limitType,
    error,
    user: normalized,
    didReset,
    writeUser: didReset,
    writeUsage: false,
  });

  const words = wordCount(prompt);
  if (words === 0) return deny(400, 'prompt', 'Please enter a prompt');
  if (words > (premium ? 50 : 20)) return deny(403, 'promptLength', 'Prompt is too long');
  if (!premium && normalized.aiCredits <= 0) return deny(403, 'aiCredits', 'No AI credits remaining');
  if (!premium && rawUsage && rawUsage.used) {
    return deny(403, 'setUsage', 'You have already used AI generation for this set');
  }

  const user = { ...normalized };
  const usage = { ...(rawUsage || {}) };
  let refund = null;
  if (!premium) {
    refund = { aiCredits: normalized.aiCredits, used: Boolean(rawUsage && rawUsage.used) };
    user.aiCredits -= 1;
    usage.used = true;
  }
  return {
    ok: true,
    user,
    usage,
    refund,
    didReset,
    writeUser: didReset || !premium,
    writeUsage: !premium,
  };
}

function applyTranslate({ user: rawUser, usage: rawUsage }, { uid, now = new Date() }) {
  const normalized = normalizeUser(rawUser, now);
  const didReset = normalized.reset;
  delete normalized.reset;
  const premium = normalized.isPremium;
  const usage = { ...(rawUsage || {}) };
  const deny = (limitType, error) => ({
    ok: false,
    status: 403,
    limitType,
    error,
    user: normalized,
    didReset,
    writeUser: didReset,
    writeUsage: false,
  });

  const batchOpen = usage.textBatchUserId === uid && typeof usage.textWordsRemaining === 'number';
  if (batchOpen) {
    if (usage.textWordsRemaining <= 0) return deny('textWords', 'Word limit exceeded');
    const next = { ...usage, textWordsRemaining: usage.textWordsRemaining - 1 };
    if (next.textWordsRemaining <= 0) {
      delete next.textWordsRemaining;
      delete next.textBatchUserId;
    }
    return { ok: true, user: normalized, usage: next, didReset, writeUser: didReset, writeUsage: true };
  }

  if (!premium && usage.used) return deny('textSetUsage', 'This set has already used Add from Text');
  if (!premium && normalized.textCredits <= 0) return deny('textCredits', 'No text credits remaining');

  const user = { ...normalized };
  if (!premium) user.textCredits -= 1;
  const nextUsage = { ...usage, used: premium ? Boolean(usage.used) : true };
  const left = (premium ? 300 : 30) - 1;
  if (left > 0) {
    nextUsage.textWordsRemaining = left;
    nextUsage.textBatchUserId = uid;
  }
  return {
    ok: true,
    user,
    usage: nextUsage,
    didReset,
    writeUser: !premium || didReset,
    writeUsage: true,
  };
}

module.exports = { applyGenerate, applyTranslate };
