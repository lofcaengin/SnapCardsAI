import '@testing-library/jest-dom';
const { TextEncoder, TextDecoder } = require('util');

global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
window.alert = () => {};

// Jest 27 does not read the "exports" map used by Firebase 11.
// These stand in for the real SDK so tests never touch a Firebase project.
global.__store = new Map();
global.__seq = 1;
global.__authUser = null;
global.__authListeners = new Set();

global.__seedDoc = (collectionName, id, data) => {
  global.__store.set(`${collectionName}/${id}`, { ...data });
};

global.__readDoc = (collectionName, id) => global.__store.get(`${collectionName}/${id}`);

jest.mock('firebase/app', () => ({
  __esModule: true,
  initializeApp: () => ({ name: 'test-app' }),
}), { virtual: true });

jest.mock('firebase/auth', () => ({
  __esModule: true,
  getAuth: () => ({}),
  onAuthStateChanged: (_auth, callback) => {
    global.__authListeners.add(callback);
    callback(global.__authUser || null);
    return () => global.__authListeners.delete(callback);
  },
  signInWithEmailAndPassword: async () => {
    const user = global.__authUser || { uid: 'user-1', email: 'learner@example.com' };
    global.__authUser = user;
    global.__authListeners.forEach((callback) => callback(user));
    return { user };
  },
  createUserWithEmailAndPassword: async () => {
    const user = { uid: 'user-1', email: 'learner@example.com' };
    global.__authUser = user;
    global.__authListeners.forEach((callback) => callback(user));
    return { user };
  },
  signOut: async () => {
    global.__authUser = null;
    global.__authListeners.forEach((callback) => callback(null));
  },
}), { virtual: true });

jest.mock('firebase/firestore', () => {
  function applyFields(current, data) {
    const next = { ...current };
    Object.entries(data).forEach(([key, value]) => {
      if (value && value.__increment) {
        next[key] = (next[key] || 0) + value.__increment;
      } else {
        next[key] = value;
      }
    });
    return next;
  }

  function applyOps(ops) {
    ops.forEach((op) => {
      if (op.op === 'update' && global.__store.get(op.ref.path) === undefined) {
        const error = new Error('No document to update');
        error.code = 'not-found';
        throw error;
      }
    });
    ops.forEach((op) => {
      if (op.op === 'delete') {
        global.__store.delete(op.ref.path);
      } else if (op.op === 'set') {
        global.__store.set(op.ref.path, { ...op.data });
      } else {
        global.__store.set(op.ref.path, applyFields(global.__store.get(op.ref.path), op.data));
      }
    });
  }

  return {
  __esModule: true,
  getFirestore: () => ({}),
  serverTimestamp: () => ({ seconds: 1 }),
  collection: (_db, name) => ({ col: name }),
  doc: (dbOrCol, name, id) => {
    if (name === undefined) {
      const newId = `id-${global.__seq++}`;
      return { path: `${dbOrCol.col}/${newId}`, id: newId, col: dbOrCol.col };
    }
    return { path: `${name}/${id}`, id, col: name };
  },
  increment: (amount) => ({ __increment: amount }),
  writeBatch: () => {
    const ops = [];
    return {
      set(ref, data) { ops.push({ op: 'set', ref, data }); },
      update(ref, data) { ops.push({ op: 'update', ref, data }); },
      async commit() {
        applyOps(ops);
      },
    };
  },
  runTransaction: async (_db, updateFunction) => {
    const ops = [];
    const transaction = {
      async get(ref) {
        const data = global.__store.get(ref.path);
        return {
          id: ref.id,
          exists: () => data !== undefined,
          data: () => data,
        };
      },
      delete(ref) { ops.push({ op: 'delete', ref }); },
      update(ref, data) { ops.push({ op: 'update', ref, data }); },
      set(ref, data) { ops.push({ op: 'set', ref, data }); },
    };
    const result = await updateFunction(transaction);
    applyOps(ops);
    return result;
  },
  getDoc: async (docRef) => {
    const data = global.__store.get(docRef.path);
    return {
      id: docRef.id,
      exists: () => data !== undefined,
      data: () => data,
    };
  },
  setDoc: async (docRef, data) => {
    global.__store.set(docRef.path, { ...data });
  },
  updateDoc: async (docRef, data) => {
    const current = global.__store.get(docRef.path);
    if (current === undefined) {
      const error = new Error('not found');
      error.code = 'not-found';
      throw error;
    }
    global.__store.set(docRef.path, { ...current, ...data });
  },
  addDoc: async (colRef, data) => {
    const id = `id-${global.__seq++}`;
    global.__store.set(`${colRef.col}/${id}`, { ...data });
    return { id };
  },
  deleteDoc: async (docRef) => {
    global.__store.delete(docRef.path);
  },
  query: (colRef, ...constraints) => ({ col: colRef.col, constraints }),
  where: (field, op, value) => ({ type: 'where', field, op, value }),
  orderBy: (field, direction) => ({ type: 'orderBy', field, direction }),
  getDocs: async (queryRef) => {
    let rows = [...global.__store.entries()]
      .filter(([path]) => path.startsWith(`${queryRef.col}/`))
      .map(([path, data]) => ({
        id: path.slice(queryRef.col.length + 1),
        data: () => data,
      }));

    (queryRef.constraints || []).forEach((constraint) => {
      if (constraint.type === 'where' && constraint.op === '==') {
        rows = rows.filter((row) => row.data()[constraint.field] === constraint.value);
      }
    });

    return { docs: rows };
  },
  };
}, { virtual: true });

beforeEach(() => {
  global.__store = new Map();
  global.__seq = 1;
  global.__authUser = null;
  global.__authListeners = new Set();
  window.history.pushState({}, '', '/');
  localStorage.clear();
});
