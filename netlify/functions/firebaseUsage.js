const { applyGenerate, applyTranslate } = require('./usageLimits');

function privateKey() {
  let key = process.env.FIREBASE_PRIVATE_KEY || '';
  if ((key.startsWith('"') && key.endsWith('"')) || (key.startsWith("'") && key.endsWith("'"))) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, '\n');
}

function adminApp() {
  const admin = require('firebase-admin');
  if (!admin.apps.length) {
    const usingEmulator = process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST;
    if (usingEmulator) {
      admin.initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID });
    } else {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: privateKey(),
        }),
      });
    }
  }
  return admin;
}

function writeUser(tx, admin, ref, user, existed) {
  const payload = {
    aiCredits: user.aiCredits,
    textCredits: user.textCredits,
    isPremium: Boolean(user.isPremium),
    lastCreditReset: user.lastCreditReset,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  if (!existed) payload.createdAt = admin.firestore.FieldValue.serverTimestamp();
  tx.set(ref, payload, { merge: true });
}

function writeUsage(tx, admin, ref, usage, existed) {
  const payload = {
    used: Boolean(usage.used),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  if (typeof usage.textWordsRemaining === 'number') {
    payload.textWordsRemaining = usage.textWordsRemaining;
    payload.textBatchUserId = usage.textBatchUserId;
  } else if (existed) {
    payload.textWordsRemaining = admin.firestore.FieldValue.delete();
    payload.textBatchUserId = admin.firestore.FieldValue.delete();
  }
  tx.set(ref, payload, { merge: true });
}

function createStore() {
  const admin = adminApp();
  const db = admin.firestore();

  async function reserve(uid, setId, apply) {
    const setRef = db.collection('flashcard_sets').doc(setId);
    const userRef = db.collection('users').doc(uid);
    const usageRef = db.collection('ai_usage').doc(setId);
    return db.runTransaction(async (tx) => {
      const setSnap = await tx.get(setRef);
      const userSnap = await tx.get(userRef);
      const usageSnap = await tx.get(usageRef);
      if (!setSnap.exists || setSnap.data().userId !== uid) {
        return { ok: false, status: 403, error: 'You cannot use this set', limitType: 'set' };
      }
      const decision = apply({
        user: userSnap.exists ? userSnap.data() : null,
        usage: usageSnap.exists ? usageSnap.data() : {},
      });
      if (decision.writeUser) writeUser(tx, admin, userRef, decision.user, userSnap.exists);
      if (decision.writeUsage) writeUsage(tx, admin, usageRef, decision.usage, usageSnap.exists);
      if (!decision.ok) {
        return {
          ok: false,
          status: decision.status || 403,
          error: decision.error,
          limitType: decision.limitType,
        };
      }
      return { ok: true, refund: decision.refund || null };
    });
  }

  return {
    verifyIdToken: async (token) => {
      const decoded = await admin.auth().verifyIdToken(token);
      return decoded.uid;
    },
    reserveGenerate: (uid, input) => reserve(uid, input.setId, (state) => (
      applyGenerate(state, { prompt: input.prompt, now: new Date() })
    )),
    reserveTranslate: (uid, input) => reserve(uid, input.setId, (state) => (
      applyTranslate(state, { uid, now: new Date() })
    )),
    refundGenerate: async (uid, setId, refund) => {
      const userRef = db.collection('users').doc(uid);
      const usageRef = db.collection('ai_usage').doc(setId);
      await db.runTransaction(async (tx) => {
        tx.set(userRef, {
          aiCredits: refund.aiCredits,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
        tx.set(usageRef, {
          used: Boolean(refund.used),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
      });
    },
  };
}

async function setPremium(uid, isPremium, aiCredits = null) {
  if (typeof uid !== 'string' || !uid || uid.length > 200 || /[./]/.test(uid)) {
    throw new Error('Invalid user id');
  }
  const admin = adminApp();
  const ref = admin.firestore().collection('users').doc(uid);
  const snap = await ref.get();
  const premium = Boolean(isPremium);
  const credits = aiCredits === null || aiCredits === undefined ? null : Number(aiCredits);
  if (credits !== null && !Number.isFinite(credits)) throw new Error('Invalid credits');

  const now = admin.firestore.FieldValue.serverTimestamp();
  const update = { isPremium: premium, updatedAt: now };
  if (premium) {
    update.aiCredits = credits === null ? 30 : credits;
    update.textCredits = 30;
    update.lastCreditReset = now;
  } else if (credits !== null) {
    update.aiCredits = credits;
  } else {
    update.aiCredits = 3;
    update.textCredits = 3;
    update.lastCreditReset = now;
  }
  if (!snap.exists) {
    update.createdAt = now;
    if (update.textCredits === undefined) update.textCredits = premium ? 30 : 3;
  }
  await ref.set(update, { merge: true });
}

module.exports = { createStore, setPremium };
