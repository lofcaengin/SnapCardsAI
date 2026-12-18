import { render, screen, fireEvent } from '@testing-library/react';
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

  expect(await screen.findByRole('button', { name: 'Signup/Login' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'My Sets' })).not.toBeInTheDocument();
});

test('logging in opens the dashboard and shows the saved set', async () => {
  seedLearner();
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: 'Signup/Login' }));
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'learner@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret' } });
  fireEvent.click(screen.getByRole('button', { name: 'Log In' }));

  expect(await screen.findByRole('heading', { name: 'My Sets' })).toBeInTheDocument();
  expect(await screen.findByRole('heading', { name: 'Kitchen' })).toBeInTheDocument();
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

  fireEvent.click(await screen.findByRole('button', { name: 'Sign Out' }));

  expect(await screen.findByRole('button', { name: 'Signup/Login' })).toBeInTheDocument();
});
