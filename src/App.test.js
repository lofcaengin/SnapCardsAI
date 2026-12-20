import { render, screen, fireEvent, within } from '@testing-library/react';
import App from './App';

function recentReset() {
  return { toDate: () => new Date() };
}

function seedLearner() {
  global.__seedDoc('users', 'user-1', {
    aiCredits: 3,
    textCredits: 3,
    isPremium: false,
    lastCreditReset: recentReset(),
  });
  global.__seedDoc('flashcard_sets', 'set-1', {
    name: 'Kitchen',
    userId: 'user-1',
    language: 'German',
    cardCount: 1,
    updatedAt: recentReset(),
  });
}

test('guest sees the landing page and cannot open the dashboard', async () => {
  window.history.pushState({}, '', '/dashboard');
  render(<App />);

  expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'My Sets' })).not.toBeInTheDocument();
});

test('logging in opens the dashboard and shows the saved set', async () => {
  seedLearner();
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: 'Log in' }));
  const dialog = screen.getByRole('dialog', { name: 'Log in' });
  fireEvent.change(within(dialog).getByLabelText('Email'), { target: { value: 'learner@example.com' } });
  fireEvent.change(within(dialog).getByLabelText('Password'), { target: { value: 'secret' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Log in' }));

  expect(await screen.findByRole('heading', { name: 'My Sets' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Kitchen' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Backoffice' })).not.toBeInTheDocument();
});

test('the admin account can open the backoffice', async () => {
  global.__authUser = { uid: 'foeOfqLP9FgBUZp27RxeWM429xf1', email: 'admin@example.com' };
  global.__seedDoc('users', 'foeOfqLP9FgBUZp27RxeWM429xf1', {
    aiCredits: 3,
    textCredits: 3,
    isPremium: false,
    lastCreditReset: recentReset(),
  });
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: 'Backoffice' }));
  expect(screen.getByRole('dialog', { name: 'Premium Status Manager' })).toBeInTheDocument();
});

test('a signed-in visit to the home page goes to the dashboard', async () => {
  global.__authUser = { uid: 'user-1', email: 'learner@example.com' };
  seedLearner();
  render(<App />);

  expect(await screen.findByRole('heading', { name: 'My Sets' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Kitchen' })).toBeInTheDocument();
});

test('signing out returns to the landing page', async () => {
  global.__authUser = { uid: 'user-1', email: 'learner@example.com' };
  seedLearner();
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: 'Account' }));
  fireEvent.click(screen.getByRole('menuitem', { name: 'Sign Out' }));

  expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument();
});
