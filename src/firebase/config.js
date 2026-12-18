import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

// Production builds ignore the flag. A non-loopback host is a hard error.
export function resolveEmulatorConfig(env = process.env) {
  if (env.NODE_ENV === 'production') return null;
  if (env.REACT_APP_USE_FIREBASE_EMULATOR !== 'true') return null;

  const authHost = env.REACT_APP_FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
  const firestoreHost = env.REACT_APP_FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
  if (!/^127\.0\.0\.1:\d+$/.test(authHost) || !/^127\.0\.0\.1:\d+$/.test(firestoreHost)) {
    throw new Error('Firebase emulator mode only allows 127.0.0.1 hosts.');
  }

  return {
    authUrl: `http://${authHost}`,
    firestoreHost: '127.0.0.1',
    firestorePort: Number(firestoreHost.split(':')[1]),
  };
}

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

const emulator = resolveEmulatorConfig();
if (emulator) {
  try {
    connectAuthEmulator(auth, emulator.authUrl, { disableWarnings: true });
    connectFirestoreEmulator(db, emulator.firestoreHost, emulator.firestorePort);
  } catch (error) {
    if (!/already/i.test(error.message || '')) throw error;
  }
}

// A refused connection throws. There is no path from here back to production.
export async function assertEmulatorsReachable(fetchImpl = fetch) {
  const target = resolveEmulatorConfig();
  if (!target) return;

  const checks = [
    ['Auth', target.authUrl],
    ['Firestore', `http://${target.firestoreHost}:${target.firestorePort}`],
  ];
  for (const [name, url] of checks) {
    try {
      await fetchImpl(url, { mode: 'no-cors', signal: AbortSignal.timeout(2000) });
    } catch (error) {
      throw new Error(
        `${name} emulator at ${url} is not running. Refusing to continue. ${error.message}`
      );
    }
  }
}

export default app;
