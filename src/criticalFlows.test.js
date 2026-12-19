import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { renderHook, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { TranslationProvider } from './contexts/TranslationContext';
import AIGenerateModal from './components/AIGenerateModal';
import SetView from './components/SetView';
import { useSetData } from './hooks/useSetData';
import { useCardManagement } from './hooks/useCardManagement';
import { usePracticeMode } from './hooks/usePracticeMode';
import { addCardToSet, deleteCard } from './services/cardService';
import { updateUserAICredits, updateUserTextCredits } from './services/userService';
import { handleAICardGeneration, handleWordsFromText, saveCard } from './utils/setViewHandlers';
import { generateFlashcards, translateWordInContext } from './services/openaiService';

jest.mock('./services/openaiService', () => ({
  generateFlashcards: jest.fn(),
  translateWordInContext: jest.fn(),
}));

jest.mock('./services/masteryService', () => ({
  getSetMasteryStatus: jest.fn(() => Promise.resolve({})),
  getSetReviewSummary: jest.fn(() => Promise.resolve({ due: 0, fresh: 0, scheduled: 0, total: 0 })),
  recordScheduledReview: jest.fn(() => Promise.resolve()),
}));

const t = (key, options = {}) => (options.defaultValue !== undefined ? options.defaultValue : key);

function recentReset() {
  return { toDate: () => new Date() };
}

function seedUser(credits = {}) {
  global.__seedDoc('users', 'user-1', {
    aiCredits: 3,
    textCredits: 3,
    isPremium: false,
    lastCreditReset: recentReset(),
    ...credits,
  });
}

function seedSet() {
  global.__seedDoc('flashcard_sets', 'set-1', {
    name: 'Kitchen',
    userId: 'user-1',
    language: 'German',
    cardCount: 0,
  });
}

describe('set loading', () => {
  test('loads the set, its cards, and the credit balance', async () => {
    seedUser();
    seedSet();
    global.__seedDoc('flashcards', 'card-1', {
      setId: 'set-1',
      word: 'der Tisch',
      english_translation: 'the table',
    });

    const { result } = renderHook(() => useSetData('set-1', 'user-1', t));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.set.name).toBe('Kitchen');
    expect(result.current.set.cardCount).toBe(1);
    expect(result.current.cards.map((card) => card.word)).toEqual(['der Tisch']);
    expect(result.current.aiCredits.remaining).toBe(3);
    expect(result.current.aiCredits.textCredits).toBe(3);
  });

  test('refresh replaces the visible cards, including after a set change', async () => {
    seedUser();
    seedSet();
    global.__seedDoc('flashcard_sets', 'set-2', {
      name: 'Travel',
      userId: 'user-1',
      language: 'German',
      cardCount: 0,
    });
    global.__seedDoc('flashcards', 'card-2', {
      setId: 'set-2',
      word: 'der Zug',
      english_translation: 'the train',
    });

    const { result, rerender } = renderHook(
      ({ setId }) => useSetData(setId, 'user-1', t),
      { initialProps: { setId: 'set-1' } }
    );
    await waitFor(() => expect(result.current.loading).toBe(false));

    await addCardToSet('set-1', 'user-1', { word: 'der Stuhl', english_translation: 'the chair' });
    await act(async () => {
      await result.current.refreshData();
    });
    await waitFor(() => expect(result.current.cards.map((card) => card.word)).toEqual(['der Stuhl']));

    rerender({ setId: 'set-2' });
    await waitFor(() => expect(result.current.cards.map((card) => card.word)).toEqual(['der Zug']));
    expect(result.current.set.name).toBe('Travel');
  });
});

describe('manual cards and card count', () => {
  test('creating and editing a card keeps the stored count in step', async () => {
    seedSet();
    const { result } = renderHook(() => useCardManagement('set-1', 'user-1'));

    let created;
    await act(async () => {
      created = await result.current.addCard({
        word: 'der Tisch',
        english_translation: 'the table',
      });
    });

    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(1);

    await act(async () => {
      await result.current.updateCardData(created.id, { english_translation: 'table' });
    });

    expect(global.__readDoc('flashcards', created.id).english_translation).toBe('table');
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(1);
    expect(result.current.error).toBeNull();
  });

  test('deleting a card decrements the stored count', async () => {
    seedSet();
    const first = await addCardToSet('set-1', 'user-1', { word: 'der Tisch' });
    await addCardToSet('set-1', 'user-1', { word: 'der Stuhl' });
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(2);

    const { result } = renderHook(() => useCardManagement('set-1', 'user-1'));
    jest.spyOn(window, 'confirm').mockReturnValue(true);

    await act(async () => {
      await result.current.deleteCardData(first.id, true, () => 'Delete this card?');
    });

    expect(global.__readDoc('flashcards', first.id)).toBeUndefined();
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(1);
  });

  test('a delete decrements a stale count and a second delete does not', async () => {
    seedSet();
    global.__store.set('flashcard_sets/set-1', {
      ...global.__readDoc('flashcard_sets', 'set-1'),
      cardCount: 7,
    });
    global.__seedDoc('flashcards', 'card-1', { setId: 'set-1', word: 'der Tisch' });

    await deleteCard('card-1', 'set-1');
    expect(global.__readDoc('flashcards', 'card-1')).toBeUndefined();
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(6);

    await deleteCard('card-1', 'set-1');
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(6);
  });

  test('deleting a card whose set is gone removes the card and writes no count', async () => {
    global.__seedDoc('flashcards', 'orphan', { setId: 'gone', word: 'x' });
    await deleteCard('orphan', 'gone');
    expect(global.__readDoc('flashcards', 'orphan')).toBeUndefined();
    expect(global.__readDoc('flashcard_sets', 'gone')).toBeUndefined();
  });

  test('cancelling the confirm leaves the card in place', async () => {
    seedSet();
    const card = await addCardToSet('set-1', 'user-1', { word: 'der Tisch' });
    const { result } = renderHook(() => useCardManagement('set-1', 'user-1'));
    jest.spyOn(window, 'confirm').mockReturnValue(false);

    await act(async () => {
      await result.current.deleteCardData(card.id);
    });

    expect(global.__readDoc('flashcards', card.id).word).toBe('der Tisch');
  });

  test('a failed add records the error and stores no card', async () => {
    const { result } = renderHook(() => useCardManagement('missing-set', 'user-1'));

    let thrown;
    await act(async () => {
      try {
        await result.current.addCard({ word: 'orphan' });
      } catch (err) {
        thrown = err;
      }
    });

    expect(thrown.message).toBe('No document to update');
    expect(result.current.error).toBe('No document to update');
    expect(result.current.isLoading).toBe(false);
    const cards = [...global.__store.keys()].filter((path) => path.startsWith('flashcards/'));
    expect(cards).toHaveLength(0);
  });

  test('each added card increases the stored count by one', async () => {
    seedSet();
    await addCardToSet('set-1', 'user-1', { word: 'eins' });
    await addCardToSet('set-1', 'user-1', { word: 'zwei' });
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(2);
  });

  test('concurrent adds each increase the stored count', async () => {
    seedSet();
    await Promise.all(
      Array.from({ length: 10 }, (_, index) => addCardToSet('set-1', 'user-1', { word: `w${index}` }))
    );
    const cards = [...global.__store.entries()].filter(([, doc]) => doc.setId === 'set-1' && doc.word);
    expect(cards).toHaveLength(10);
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(10);
  });

  test('a missing parent set rejects the batch and stores no card', async () => {
    await expect(addCardToSet('missing-set', 'user-1', { word: 'orphan' })).rejects.toThrow(
      'No document to update'
    );
    const cards = [...global.__store.keys()].filter((path) => path.startsWith('flashcards/'));
    expect(cards).toHaveLength(0);
    expect(global.__readDoc('flashcard_sets', 'missing-set')).toBeUndefined();
  });
});

describe('AI credits', () => {
  test('a negative amount deducts and stops at zero', async () => {
    seedUser({ aiCredits: 2, textCredits: 2 });

    await updateUserAICredits('user-1', -1);
    expect(global.__readDoc('users', 'user-1').aiCredits).toBe(1);

    await updateUserAICredits('user-1', -5);
    expect(global.__readDoc('users', 'user-1').aiCredits).toBe(0);
  });

  test('a positive amount replaces the balance', async () => {
    seedUser({ aiCredits: 1 });
    await updateUserAICredits('user-1', 7);
    expect(global.__readDoc('users', 'user-1').aiCredits).toBe(7);
  });

  test('text credits deduct the same way', async () => {
    seedUser({ textCredits: 3 });
    await updateUserTextCredits('user-1', -1);
    expect(global.__readDoc('users', 'user-1').textCredits).toBe(2);
  });
});

describe('AI flashcard generation', () => {
  function renderModal(onCardsGenerated = jest.fn()) {
    global.__authUser = { uid: 'user-1', email: 'learner@example.com' };
    return {
      onCardsGenerated,
      ...render(
        <AuthProvider>
          <TranslationProvider>
            <AIGenerateModal
              setId="set-1"
              targetLanguage="German"
              onClose={jest.fn()}
              onCardsGenerated={onCardsGenerated}
            />
          </TranslationProvider>
        </AuthProvider>
      ),
    };
  }

  test('stores every generated card', async () => {
    seedUser();
    seedSet();
    generateFlashcards.mockResolvedValue([
      { word: 'der Tisch', english_translation: 'the table' },
      { word: 'der Stuhl', english_translation: 'the chair' },
    ]);

    const { onCardsGenerated } = renderModal();
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'kitchen utensils' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));

    await waitFor(() => expect(onCardsGenerated).toHaveBeenCalled());
    expect(generateFlashcards).toHaveBeenCalledWith('kitchen utensils', 'German', 'set-1');
    expect(onCardsGenerated.mock.calls[0][0]).toHaveLength(2);
    expect(global.__readDoc('users', 'user-1').aiCredits).toBe(3);
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(2);
    expect(global.__readDoc('ai_usage', 'set-1')).toBeUndefined();
  });

  test('does not call the model when the set has already used its free generation', async () => {
    seedUser();
    seedSet();
    global.__seedDoc('ai_usage', 'set-1', { used: true });
    renderModal();

    await waitFor(() => expect(screen.getByRole('button', { name: 'Generate' })).toBeDisabled());
    expect(generateFlashcards).not.toHaveBeenCalled();
    expect(global.__readDoc('users', 'user-1').aiCredits).toBe(3);
  });

  test('a failed list refresh after a successful add is not a failed save', async () => {
    const cards = [{ id: 'existing', word: 'alt' }];
    const updateCardsData = jest.fn();
    const addCard = jest.fn().mockResolvedValue({ id: 'new', word: 'der Tisch' });
    const refreshData = jest.fn().mockRejectedValue(new Error('load failed'));

    const saved = await saveCard(
      { word: 'der Tisch' },
      { editingCard: null, addCard, updateCard: jest.fn(), refreshData, updateCardsData, cards }
    );

    expect(saved).toEqual({ id: 'new', word: 'der Tisch' });
    expect(addCard).toHaveBeenCalledTimes(1);
    expect(updateCardsData).toHaveBeenCalledWith([...cards, saved]);
  });

  test('a failed write still fails and does not touch the list', async () => {
    const updateCardsData = jest.fn();
    const refreshData = jest.fn();
    const addCard = jest.fn().mockRejectedValue(new Error('No document to update'));

    await expect(saveCard(
      { word: 'orphan' },
      { editingCard: null, addCard, updateCard: jest.fn(), refreshData, updateCardsData, cards: [] }
    )).rejects.toThrow('No document to update');

    expect(refreshData).not.toHaveBeenCalled();
    expect(updateCardsData).not.toHaveBeenCalled();
  });

  test('a failed list refresh after an edit keeps the edited card', async () => {
    const cards = [{ id: 'card-1', word: 'der Tisch', english_translation: 'the table' }];
    const updateCardsData = jest.fn();
    const updateCard = jest.fn().mockResolvedValue(undefined);
    const refreshData = jest.fn().mockRejectedValue(new Error('load failed'));

    await saveCard(
      { word: 'der Tisch', english_translation: 'table' },
      { editingCard: cards[0], addCard: jest.fn(), updateCard, refreshData, updateCardsData, cards }
    );

    expect(updateCard).toHaveBeenCalledTimes(1);
    expect(updateCardsData).toHaveBeenCalledWith([
      { id: 'card-1', word: 'der Tisch', english_translation: 'table' },
    ]);
  });

  test('reloads the set after cards have been stored', async () => {
    const refreshData = jest.fn();
    await handleAICardGeneration([{ word: 'der Tisch' }], refreshData);
    expect(refreshData).toHaveBeenCalledTimes(1);
  });
});

describe('add from text', () => {
  beforeEach(() => {
    translateWordInContext.mockImplementation(async (word, sentence) => {
      if (word === 'geht') {
        return {
          word: 'geht',
          base_form: 'gehen',
          english_translation: 'to go',
          part_of_speech: 'verb',
          example_sentence_native: sentence,
          example_sentence_english: 'he goes',
        };
      }
      return {
        word: `der ${word}`,
        base_form: word,
        english_translation: 'the table',
        part_of_speech: 'noun',
        example_sentence_native: sentence,
        example_sentence_english: 'the table',
      };
    });
  });

  test('translates each word in its sentence', async () => {
    seedUser();
    seedSet();
    const refreshData = jest.fn();

    const result = await handleWordsFromText(
      [
        { word: 'Tisch', sentence: 'Der Tisch ist neu.' },
        { word: 'geht', sentence: 'Er geht nach Hause.' },
      ],
      {
        setId: 'set-1',
        set: { language: 'German' },
        aiCredits: { isPremium: false, textCredits: 3 },
        currentUser: { uid: 'user-1' },
        handleAddCard: (card) => addCardToSet('set-1', 'user-1', card),
        refreshData,
        language: 'English',
        t,
      }
    );

    expect(result.success).toBe(true);
    expect(result.cardsAdded).toBe(2);
    expect(translateWordInContext).toHaveBeenCalledWith('Tisch', 'Der Tisch ist neu.', 'German', 'English', 'set-1');
    expect(translateWordInContext).toHaveBeenCalledWith('geht', 'Er geht nach Hause.', 'German', 'English', 'set-1');
    const words = [...global.__store.values()].filter((doc) => doc.setId === 'set-1').map((doc) => doc.word);
    expect(words).toEqual(expect.arrayContaining(['der Tisch', 'gehen']));
    expect(global.__readDoc('users', 'user-1').textCredits).toBe(3);
    expect(global.__readDoc('users', 'user-1').aiCredits).toBe(3);
    expect(global.__readDoc('ai_usage', 'set-1')).toBeUndefined();
    expect(refreshData).toHaveBeenCalled();
  });

  test('a free account cannot submit more than 30 words', async () => {
    const words = Array.from({ length: 31 }, (_, index) => ({ word: `w${index}`, sentence: 'Satz.' }));
    const result = await handleWordsFromText(words, {
      setId: 'set-1',
      set: { language: 'German' },
      aiCredits: { isPremium: false, textCredits: 3 },
      currentUser: { uid: 'user-1' },
      handleAddCard: jest.fn(),
      refreshData: jest.fn(),
      language: 'English',
      t,
    });

    expect(result.success).toBe(false);
    expect(translateWordInContext).not.toHaveBeenCalled();
  });
});

describe('set screen', () => {
  function renderSet() {
    global.__authUser = { uid: 'user-1', email: 'learner@example.com' };
    return render(
      <MemoryRouter initialEntries={['/set/set-1']}>
        <AuthProvider>
          <TranslationProvider>
            <Routes>
              <Route path="/set/:setId" element={<SetView />} />
            </Routes>
          </TranslationProvider>
        </AuthProvider>
      </MemoryRouter>
    );
  }

  test('a saved card shows in the list, can be edited, and is what practice uses', async () => {
    seedUser();
    seedSet();
    renderSet();

    expect(await screen.findByRole('heading', { name: 'Kitchen' })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Add Card' })[0]);
    fireEvent.change(screen.getByLabelText('Word *'), { target: { value: 'der Tisch' } });
    fireEvent.change(screen.getByLabelText('Translation *'), { target: { value: 'the table' } });
    const addButtons = screen.getAllByRole('button', { name: 'Add Card' });
    fireEvent.click(addButtons[addButtons.length - 1]);

    const cardHeading = await screen.findByRole('heading', { name: 'der Tisch' });
    fireEvent.click(cardHeading.closest('.relative').querySelector('button'));
    fireEvent.change(screen.getByLabelText('Translation *'), { target: { value: 'table' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Card' }));

    expect(await screen.findByText('table')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /Practice Set/ })[0]);
    fireEvent.click(await screen.findByRole('button', { name: /Start Practice/ }));
    expect(await screen.findByText('der Tisch')).toBeInTheDocument();
  });

  test('deleting a card removes it from the list and decrements the set', async () => {
    seedUser();
    seedSet();
    global.__store.set('flashcard_sets/set-1', {
      ...global.__readDoc('flashcard_sets', 'set-1'),
      cardCount: 1,
    });
    global.__seedDoc('flashcards', 'card-1', {
      setId: 'set-1',
      word: 'der Tisch',
      english_translation: 'the table',
    });
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    renderSet();

    const heading = await screen.findByRole('heading', { name: 'der Tisch' });
    const buttons = heading.closest('.relative').querySelectorAll('button');
    fireEvent.click(buttons[1]);

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'der Tisch' })).not.toBeInTheDocument());
    expect(global.__readDoc('flashcard_sets', 'set-1').cardCount).toBe(0);
  });

  test('a failed save leaves the editor open and stores no card', async () => {
    seedUser();
    seedSet();
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    renderSet();
    expect(await screen.findByRole('heading', { name: 'Kitchen' })).toBeInTheDocument();
    global.__store.delete('flashcard_sets/set-1');

    fireEvent.click(screen.getAllByRole('button', { name: 'Add Card' })[0]);
    fireEvent.change(screen.getByLabelText('Word *'), { target: { value: 'orphan' } });
    fireEvent.change(screen.getByLabelText('Translation *'), { target: { value: 'none' } });
    const addButtons = screen.getAllByRole('button', { name: 'Add Card' });
    fireEvent.click(addButtons[addButtons.length - 1]);

    await waitFor(() => expect(errors).toHaveBeenCalled());
    expect(screen.getByRole('heading', { name: 'Add Card' })).toBeInTheDocument();
    const cards = [...global.__store.keys()].filter((path) => path.startsWith('flashcards/'));
    expect(cards).toHaveLength(0);
  });
});

describe('practice mode', () => {
  test('stores the chosen options and refreshes review status when practice ends', async () => {
    const { result } = renderHook(() => usePracticeMode('user-1', 'set-1'));

    act(() => {
      result.current.startPracticeMode({ shuffleCards: true, swapLanguages: true });
    });
    expect(result.current.isPracticeMode).toBe(true);
    expect(result.current.practiceOptions).toEqual({
      shuffleCards: true,
      swapLanguages: true,
      practiceAll: false,
      focusCardId: null,
    });

    const cardResults = [{ cardId: 'card-1', response: 'knew' }];
    await act(async () => {
      await result.current.handlePracticeComplete({ cardResults });
    });

    expect(result.current.isPracticeMode).toBe(false);
    expect(result.current.masteryRefreshTrigger).toBe(1);
  });

  test('an empty session does not refresh review status', async () => {
    const { result } = renderHook(() => usePracticeMode('user-1', 'set-1'));

    await act(async () => {
      await result.current.handlePracticeComplete({ cardResults: [] });
    });

    expect(result.current.masteryRefreshTrigger).toBe(0);
  });
});
