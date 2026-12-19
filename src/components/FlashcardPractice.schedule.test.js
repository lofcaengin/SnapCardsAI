import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthProvider } from '../contexts/AuthContext';
import { TranslationProvider } from '../contexts/TranslationContext';
import FlashcardPractice from './FlashcardPractice';
import { MS_PER_DAY } from '../services/reviewSchedule';

function renderPractice(props) {
  global.__authUser = { uid: 'user-1', email: 'learner@example.com' };
  return render(
    <AuthProvider>
      <TranslationProvider>
        <FlashcardPractice
          setId="set-1"
          setName="Payments"
          setLanguage="German"
          {...props}
        />
      </TranslationProvider>
    </AuthProvider>
  );
}

function stored(cardId) {
  return global.__readDoc('card_mastery', 'user-1_set-1').cards[cardId];
}

async function rate(label) {
  fireEvent.click(await screen.findByRole('button', { name: 'Show Answer' }));
  fireEvent.click(await screen.findByRole('button', { name: label }));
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
});

describe('practice scheduling', () => {
  test('saves each rating before the session ends and leaves a retry unchanged', async () => {
    const onComplete = jest.fn();
    renderPractice({
      onComplete,
      cards: [
        { id: 'a', word: 'die Zahlung', english_translation: 'payment' },
        { id: 'b', word: 'die Rechnung', english_translation: 'invoice' },
        { id: 'c', word: 'das Konto', english_translation: 'account' },
      ],
    });

    expect(await screen.findByRole('heading', { name: 'die Zahlung' })).toBeInTheDocument();
    await rate('Missed');
    await waitFor(() => expect(stored('a').reviews.forward.lastRating).toBe('missed'));
    expect(onComplete).not.toHaveBeenCalled();
    const missed = stored('a').reviews.forward;
    expect(missed.step).toBe(0);
    expect(Date.parse(missed.dueAt) - Date.parse(missed.lastReviewedAt)).toBe(MS_PER_DAY);

    expect(await screen.findByRole('heading', { name: 'die Rechnung' })).toBeInTheDocument();
    await rate('Guessed');
    expect(await screen.findByRole('heading', { name: 'das Konto' })).toBeInTheDocument();
    await rate('Knew');
    expect(await screen.findByRole('heading', { name: 'die Zahlung' })).toBeInTheDocument();
    await rate('Knew');

    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(stored('a').reviews.forward).toEqual(missed);
    expect(stored('b').reviews.forward).toMatchObject({ lastRating: 'guessed', step: 0 });
    expect(stored('c').reviews.forward).toMatchObject({ lastRating: 'knew', step: 1 });
    expect(Date.parse(stored('b').reviews.forward.dueAt) - Date.parse(stored('b').reviews.forward.lastReviewedAt)).toBe(MS_PER_DAY);
    expect(Date.parse(stored('c').reviews.forward.dueAt) - Date.parse(stored('c').reviews.forward.lastReviewedAt)).toBe(MS_PER_DAY);
  });

  test('a second click does not submit another review', async () => {
    const onComplete = jest.fn();
    renderPractice({
      onComplete,
      cards: [{ id: 'a', word: 'die Zahlung', english_translation: 'payment' }],
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Show Answer' }));
    const knew = await screen.findByRole('button', { name: 'Knew' });
    fireEvent.click(knew);
    fireEvent.click(knew);
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(stored('a').reviews.forward.step).toBe(1);
    expect(onComplete.mock.calls[0][0].cardResults).toHaveLength(1);
  });

  test('practice all shows a future card and leaves its due date in place', async () => {
    global.__seedDoc('card_mastery', 'user-1_set-1', {
      cards: {
        later: {
          successCount: 2,
          reviews: {
            forward: {
              dueAt: '2099-01-01T00:00:00.000Z',
              step: 3,
              lastReviewedAt: '2026-01-01T00:00:00.000Z',
              lastRating: 'knew',
              lastReviewId: 'old',
            },
          },
        },
      },
    });
    const onComplete = jest.fn();
    renderPractice({
      onComplete,
      options: { practiceAll: true },
      cards: [
        { id: 'fresh', word: 'die Zahlung', english_translation: 'payment' },
        { id: 'later', word: 'die Rechnung', english_translation: 'invoice' },
      ],
    });
    expect(await screen.findByRole('heading', { name: 'die Zahlung' })).toBeInTheDocument();
    await rate('Knew');
    expect(await screen.findByRole('heading', { name: 'die Rechnung' })).toBeInTheDocument();
    await rate('Knew');
    await waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));
    expect(stored('later').successCount).toBe(2);
    expect(stored('later').reviews.forward).toMatchObject({
      dueAt: '2099-01-01T00:00:00.000Z',
      step: 3,
      lastReviewId: 'old',
    });
    expect(stored('fresh').reviews.forward.step).toBe(1);
  });

  test('swap languages writes the reverse schedule only', async () => {
    global.__seedDoc('card_mastery', 'user-1_set-1', {
      cards: {
        a: {
          successCount: 3,
          reviews: {
            forward: {
              dueAt: '2099-01-01T00:00:00.000Z',
              step: 2,
              lastReviewedAt: '2026-01-01T00:00:00.000Z',
              lastRating: 'knew',
              lastReviewId: 'fwd',
            },
          },
        },
      },
    });
    renderPractice({
      onComplete: jest.fn(),
      options: { swapLanguages: true },
      cards: [{ id: 'a', word: 'die Zahlung', english_translation: 'payment' }],
    });
    expect(await screen.findByRole('heading', { name: 'payment' })).toBeInTheDocument();
    await rate('Guessed');
    await waitFor(() => expect(stored('a').reviews.reverse.lastRating).toBe('guessed'));
    expect(stored('a').successCount).toBe(3);
    expect(stored('a').reviews.forward.lastReviewId).toBe('fwd');
    expect(stored('a').reviews.reverse.step).toBe(0);
  });

  test('a reminder opens that card with the prompt first', async () => {
    renderPractice({
      onComplete: jest.fn(),
      options: { focusCardId: 'b', swapLanguages: true },
      cards: [
        { id: 'a', word: 'die Zahlung', english_translation: 'payment' },
        { id: 'b', word: 'die Rechnung', english_translation: 'invoice' },
      ],
    });
    expect(await screen.findByRole('heading', { name: 'invoice' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'die Rechnung' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show Answer' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Knew' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show Answer' }));
    expect(await screen.findByRole('heading', { name: 'die Rechnung' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Knew' })).toBeInTheDocument();
  });

  test('an empty due queue explains that and can open practice all', async () => {
    global.__seedDoc('card_mastery', 'user-1_set-1', {
      cards: {
        a: {
          reviews: {
            forward: {
              dueAt: '2099-01-01T00:00:00.000Z',
              step: 1,
              lastReviewedAt: '2026-01-01T00:00:00.000Z',
              lastRating: 'knew',
              lastReviewId: 'old',
            },
          },
        },
      },
    });
    const onPracticeAll = jest.fn();
    renderPractice({
      onComplete: jest.fn(),
      onPracticeAll,
      cards: [{ id: 'a', word: 'die Zahlung', english_translation: 'payment' }],
    });
    expect(await screen.findByRole('heading', { name: 'Nothing due' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show Answer' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Practice all' }));
    expect(onPracticeAll).toHaveBeenCalledTimes(1);
  });
});
