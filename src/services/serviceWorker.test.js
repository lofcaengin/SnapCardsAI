const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadWorker() {
  const listeners = {};
  const shown = [];
  const opened = [];
  const context = {
    URL,
    self: {
      location: { origin: 'https://snapcardsai.netlify.app' },
      skipWaiting: jest.fn(),
      clients: {
        claim: jest.fn(() => Promise.resolve()),
        matchAll: jest.fn(() => Promise.resolve([])),
        openWindow: jest.fn((url) => {
          opened.push(url);
          return Promise.resolve({ focus: () => Promise.resolve() });
        }),
      },
      registration: {
        showNotification: jest.fn((title, options) => {
          shown.push({ title, options });
          return Promise.resolve();
        }),
      },
      addEventListener: (name, handler) => {
        listeners[name] = handler;
      },
    },
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../public/sw.js'), 'utf8'), context);
  return { listeners, shown, opened, context };
}

async function dispatch(handler, event) {
  const pending = [];
  handler({
    ...event,
    waitUntil: (promise) => pending.push(promise),
  });
  await Promise.all(pending);
}

test('a reminder push asks iOS to open /reminders and keeps that path for notification clicks', async () => {
  const worker = loadWorker();
  await dispatch(worker.listeners.push, {
    data: { json: () => ({ url: '/reminders' }) },
  });
  expect(worker.shown).toEqual([{
    title: 'Flash Cards',
    options: {
      body: 'A card is ready for review.',
      data: { url: '/reminders' },
      navigate: 'https://snapcardsai.netlify.app/reminders',
    },
  }]);

  await dispatch(worker.listeners.notificationclick, {
    notification: { close: () => {}, data: { url: '/reminders' } },
  });
  expect(worker.opened).toEqual(['https://snapcardsai.netlify.app/reminders']);
});

test('an unknown notification destination still opens My Sets', async () => {
  const worker = loadWorker();
  await dispatch(worker.listeners.push, {
    data: { json: () => ({ url: '/admin' }) },
  });
  expect(worker.shown[0].options.navigate).toBe('https://snapcardsai.netlify.app/dashboard');
  expect(worker.shown[0].options.data.url).toBe('/dashboard');
});
