import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';
import { TranslationProvider } from '../contexts/TranslationContext';
import ReminderPractice from './ReminderPractice';
import { loadReminderQueue, markReminderPresented } from '../services/reminderClient';

jest.mock('../services/reminderClient', () => ({
  loadReminderQueue: jest.fn(),
  markReminderPresented: jest.fn(async () => {}),
}));

function renderReminders() {
  global.__authUser = { uid: 'user-1', email: 'learner@example.com' };
  return render(
    <AuthProvider>
      <TranslationProvider>
        <MemoryRouter initialEntries={['/reminders']}>
          <Routes>
            <Route path="/reminders" element={<ReminderPractice />} />
            <Route path="/dashboard" element={<div>My Sets page</div>} />
          </Routes>
        </MemoryRouter>
      </TranslationProvider>
    </AuthProvider>
  );
}

beforeEach(() => {
  window.matchMedia = (query) => ({
    matches: true,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  loadReminderQueue.mockReset();
  markReminderPresented.mockClear();
});

const twoSets = [
  {
    setId: 'set-a',
    cardId: 'card-a',
    direction: 'forward',
    setName: 'Set A',
    setLanguage: 'German',
    card: { id: 'card-a', word: 'eins', english_translation: 'one' },
  },
  {
    setId: 'set-b',
    cardId: 'card-b',
    direction: 'reverse',
    setName: 'Set B',
    setLanguage: 'German',
    card: { id: 'card-b', word: 'zwei', english_translation: 'two' },
  },
];

test('a reminder tap opens eligible words from two sets and saves each original direction', async () => {
  loadReminderQueue.mockResolvedValue(twoSets);
  renderReminders();
  expect(await screen.findByRole('heading', { name: 'eins' })).toBeInTheDocument();
  expect(markReminderPresented).toHaveBeenCalledWith('card-a');
  expect(markReminderPresented).not.toHaveBeenCalledWith('card-b');
  fireEvent.click(screen.getByRole('button', { name: 'Show Answer' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Knew' }));
  await waitFor(() => expect(global.__readDoc('card_mastery', 'user-1_set-a').cards['card-a'].reviews.forward.lastRating).toBe('knew'));
  expect(await screen.findByRole('heading', { name: 'two' })).toBeInTheDocument();
  expect(markReminderPresented).toHaveBeenCalledWith('card-b');
  fireEvent.click(screen.getByRole('button', { name: 'Show Answer' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Knew' }));
  await waitFor(() => expect(global.__readDoc('card_mastery', 'user-1_set-b').cards['card-b'].reviews.reverse.lastRating).toBe('knew'));
});

test('leaving after the first card does not mark a word that was never shown', async () => {
  loadReminderQueue.mockResolvedValue(twoSets);
  const view = renderReminders();
  expect(await screen.findByRole('heading', { name: 'eins' })).toBeInTheDocument();
  view.unmount();
  expect(markReminderPresented.mock.calls.map((call) => call[0])).toEqual(['card-a']);
});

test('an empty reminder queue explains that the words are no longer due', async () => {
  loadReminderQueue.mockResolvedValue([]);
  renderReminders();
  expect(await screen.findByRole('heading', { name: 'These words are no longer due' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'My Sets' }));
  expect(await screen.findByText('My Sets page')).toBeInTheDocument();
});
