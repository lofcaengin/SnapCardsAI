// Demo builds (REACT_APP_DEMO_MODE=true) run without Firebase or Netlify.
// Logging in opens a sample account whose data lives in this browser's
// localStorage. Used for the hosted preview, never for the real app.
export const DEMO_MODE = process.env.REACT_APP_DEMO_MODE === 'true';

export const DEMO_USER = Object.freeze({
  uid: 'demo-user',
  email: 'demo@example.com',
  displayName: 'Demo',
});

const SESSION_KEY = 'snapcards-demo-session';

export function demoSignedIn() {
  try {
    return window.localStorage.getItem(SESSION_KEY) === 'true';
  } catch (error) {
    return false;
  }
}

export function setDemoSignedIn(on) {
  try {
    if (on) window.localStorage.setItem(SESSION_KEY, 'true');
    else window.localStorage.removeItem(SESSION_KEY);
  } catch (error) {
    // Storage blocked: the session lasts until the page reloads.
  }
}
