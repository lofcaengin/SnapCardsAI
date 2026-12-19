const PRODUCTION_PROJECT = 'web-flash-cards-app';

function requireSmokeProject() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('FIREBASE_PROJECT_ID is required');
  if (projectId === PRODUCTION_PROJECT) {
    throw new Error('Refusing to use the production Firebase project web-flash-cards-app');
  }
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Unset FIRESTORE_EMULATOR_HOST for the preview smoke test');
  }
  return projectId;
}

function smokeDb() {
  const projectId = requireSmokeProject();
  require('../netlify/functions/firebaseUsage').createStore();
  return { projectId, db: require('firebase-admin').firestore() };
}

module.exports = { PRODUCTION_PROJECT, requireSmokeProject, smokeDb };
