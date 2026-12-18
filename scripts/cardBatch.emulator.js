/**
 * Runs card-count checks against a local Firestore emulator.
 * Refuses to continue unless Firestore is aimed at 127.0.0.1.
 *
 * Start the emulator first, then:
 *   FIRESTORE_EMULATOR_PORT=8080 node scripts/cardBatch.emulator.js
 */
const assert = require('assert');
const http = require('http');
const https = require('https');
const Module = require('module');
const path = require('path');

// The browser Firestore build reads with XMLHttpRequest. Node has none.
// shortcut: only the methods this script's transaction reads use.
class NodeXMLHttpRequest {
  constructor() {
    this.readyState = 0;
    this.status = 0;
    this.response = '';
    this.responseText = '';
    this.responseType = '';
    this._headers = {};
  }

  open(method, url) {
    this._method = method;
    this._url = url;
    this.readyState = 1;
  }

  setRequestHeader(name, value) {
    this._headers[name] = value;
  }

  getResponseHeader(name) {
    return this._responseHeaders ? this._responseHeaders[name.toLowerCase()] || null : null;
  }

  getAllResponseHeaders() {
    if (!this._responseHeaders) return '';
    return Object.entries(this._responseHeaders)
      .map(([name, value]) => `${name}: ${value}`)
      .join('\r\n');
  }

  abort() {
    if (this._req) this._req.destroy();
  }

  send(body) {
    const url = new URL(this._url);
    const lib = url.protocol === 'https:' ? https : http;
    this._req = lib.request(url, { method: this._method, headers: this._headers }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        this.status = res.statusCode;
        this._responseHeaders = {};
        Object.entries(res.headers).forEach(([name, value]) => {
          this._responseHeaders[name.toLowerCase()] = Array.isArray(value) ? value.join(', ') : value;
        });
        if (this.responseType === 'arraybuffer') {
          this.response = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
        } else {
          this.responseText = buf.toString('utf8');
          this.response = this.responseText;
        }
        this.readyState = 4;
        if (this.onreadystatechange) this.onreadystatechange();
        if (this.onload) this.onload();
      });
    });
    this._req.on('error', (error) => {
      if (this.onerror) this.onerror(error);
    });
    if (body) this._req.write(body);
    this._req.end();
  }
}

global.XMLHttpRequest = NodeXMLHttpRequest;

const browserFirestore = path.resolve(
  __dirname,
  '../node_modules/@firebase/firestore/dist/index.cjs.js'
);
const load = Module._load;
Module._load = function loadBrowserFirestore(request, parent, isMain) {
  if (request === '@firebase/firestore' || request === 'firebase/firestore') {
    return load.call(this, browserFirestore, parent, isMain);
  }
  return load.call(this, request, parent, isMain);
};

process.env.NODE_ENV = 'test';
process.env.REACT_APP_FIREBASE_API_KEY = 'AIza' + 'A'.repeat(35);
process.env.REACT_APP_FIREBASE_AUTH_DOMAIN = 'demo-cards.firebaseapp.com';
process.env.REACT_APP_FIREBASE_PROJECT_ID = 'demo-cards';
process.env.REACT_APP_FIREBASE_STORAGE_BUCKET = 'demo-cards.appspot.com';
process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID = '0';
process.env.REACT_APP_FIREBASE_APP_ID = '1:0:web:demo';
const port = Number(process.env.FIRESTORE_EMULATOR_PORT || 8080);

require('./loadApp');

const { getApp } = require('firebase/app');
const {
  connectFirestoreEmulator,
  doc,
  setDoc,
} = require('firebase/firestore');
const { db } = require('../src/firebase/config');
const { addCardToSet, deleteCard } = require('../src/services/cardService');

connectFirestoreEmulator(db, '127.0.0.1', port);

const settings = (db._delegate && db._delegate._settings) || db._settings;
const host = settings && settings.host;
if (!host || !String(host).startsWith('127.0.0.1') || settings.ssl !== false) {
  throw new Error('Refusing to run: Firestore host is not the local emulator');
}

const projectId = getApp().options.projectId;

async function clearAll() {
  const response = await fetch(
    `http://127.0.0.1:${port}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
    { method: 'DELETE' }
  );
  if (!response.ok) {
    throw new Error(`Could not clear the emulator (${response.status})`);
  }
}

async function seedSet(setId) {
  await setDoc(doc(db, 'flashcard_sets', setId), {
    name: 'Kitchen',
    userId: 'user-1',
    language: 'German',
    cardCount: 0,
  });
}

async function storedCount(setId) {
  const response = await fetch(
    `http://127.0.0.1:${port}/v1/projects/${projectId}/databases/(default)/documents/flashcard_sets/${setId}`
  );
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`Could not read set ${setId} (${response.status})`);
  const body = await response.json();
  const value = body.fields && body.fields.cardCount;
  return value ? Number(value.integerValue) : undefined;
}

async function actualCount(setId) {
  const response = await fetch(
    `http://127.0.0.1:${port}/v1/projects/${projectId}/databases/(default)/documents:runQuery`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'flashcards' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'setId' },
              op: 'EQUAL',
              value: { stringValue: setId },
            },
          },
        },
      }),
    }
  );
  if (!response.ok) throw new Error(`Could not query cards (${response.status})`);
  const rows = await response.json();
  return rows.filter((row) => row.document).length;
}

async function sequentialAdds() {
  await clearAll();
  await seedSet('seq');
  await addCardToSet('seq', 'user-1', { word: 'eins' });
  await addCardToSet('seq', 'user-1', { word: 'zwei' });
  await addCardToSet('seq', 'user-1', { word: 'drei' });
  assert.strictEqual(await storedCount('seq'), 3);
  assert.strictEqual(await actualCount('seq'), 3);
}

async function concurrentAdds() {
  await clearAll();
  await seedSet('concurrent');
  await Promise.all(
    Array.from({ length: 20 }, (_, index) => (
      addCardToSet('concurrent', 'user-1', { word: `w${index}` })
    ))
  );
  assert.strictEqual(await storedCount('concurrent'), 20);
  assert.strictEqual(await actualCount('concurrent'), 20);
}

async function missingParent() {
  await clearAll();
  await assert.rejects(() => addCardToSet('missing', 'user-1', { word: 'orphan' }));
  assert.strictEqual(await actualCount('missing'), 0);
  assert.strictEqual(await storedCount('missing'), undefined);
}

async function deleteDecrements() {
  await clearAll();
  await seedSet('delete');
  const first = await addCardToSet('delete', 'user-1', { word: 'eins' });
  await addCardToSet('delete', 'user-1', { word: 'zwei' });
  await addCardToSet('delete', 'user-1', { word: 'drei' });
  await deleteCard(first.id, 'delete');
  assert.strictEqual(await storedCount('delete'), 2);
  assert.strictEqual(await actualCount('delete'), 2);

  await setDoc(doc(db, 'flashcard_sets', 'stale'), {
    name: 'Stale',
    userId: 'user-1',
    cardCount: 7,
  });
  await setDoc(doc(db, 'flashcards', 'stale-card'), {
    setId: 'stale',
    word: 'eins',
  });
  await deleteCard('stale-card', 'stale');
  assert.strictEqual(await storedCount('stale'), 6);
  assert.strictEqual(await actualCount('stale'), 0);
  await deleteCard('stale-card', 'stale');
  assert.strictEqual(await storedCount('stale'), 6);
}

async function concurrentAddAndDelete() {
  const mismatches = [];
  for (let trial = 0; trial < 25; trial += 1) {
    await clearAll();
    await seedSet('race');
    const created = [];
    for (let index = 0; index < 6; index += 1) {
      created.push(await addCardToSet('race', 'user-1', { word: `base-${index}` }));
    }
    await Promise.all([
      ...created.slice(0, 3).map((card) => deleteCard(card.id, 'race')),
      ...Array.from({ length: 8 }, (_, index) => addCardToSet('race', 'user-1', { word: `extra-${trial}-${index}` })),
    ]);
    const stored = await storedCount('race');
    const actual = await actualCount('race');
    if (stored !== actual) {
      mismatches.push({ trial, stored, actual });
    }
  }
  return mismatches;
}

async function main() {
  await sequentialAdds();
  await concurrentAdds();
  await deleteDecrements();
  const mismatches = await concurrentAddAndDelete();
  await missingParent();
  console.log(JSON.stringify({
    emulator: host,
    projectId,
    concurrentAddAndDeleteMismatches: mismatches,
  }));
  if (mismatches.length > 0) {
    process.exitCode = 2;
  }
}

main()
  .then(() => process.exit(process.exitCode || 0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
