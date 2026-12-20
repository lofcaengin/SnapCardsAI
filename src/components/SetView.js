import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTransitionNavigate } from '../lib/pageTransition';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../contexts/TranslationContext';
import { useModalState } from '../hooks/useModalState';
import { useCardManagement } from '../hooks/useCardManagement';
import { useSetData } from '../hooks/useSetData';
import { usePracticeMode } from '../hooks/usePracticeMode';
import SetHeader from './SetHeader';
import SetActionButtons from './SetActionButtons';
import SetModals from './SetModals';
import { LoadingState, ErrorState, PracticeMode, StudyMode } from './SetViewUI';
import { 
  handleUpdateSetName, 
  handleWordsFromText, 
  handleAICardGeneration, 
  handleCardDelete,
  saveCard
} from '../utils/setViewHandlers';
import './FlashcardPractice.css';

/**
 * SetView component - Displays and manages a flashcard set
 * Handles practice mode, card management, and set data
 */
export default function SetView() {
  const { setId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useTransitionNavigate();
  const { currentUser } = useAuth();
  const { t, language } = useTranslation();
  
  // Custom hooks for state management
  const { 
    showCardEditor, 
    showTextSelector, 
    showProgressView, 
    showAIGenerateModal, 
    editingCard,
    toggleCardEditor,
    toggleTextSelector,
    toggleProgressView,
    toggleAIGenerateModal
  } = useModalState();
  
  const {
    set,
    cards,
    loading,
    error,
    aiCredits,
    updateSetData,
    updateCardsData,
    refreshData
  } = useSetData(setId, currentUser?.uid, t);
  
  const {
    isPracticeMode,
    masteryRefreshTrigger,
    practiceOptions,
    startPracticeMode,
    handlePracticeComplete
  } = usePracticeMode(currentUser?.uid, setId);
  
  // State for premium modal
  const [premiumModalType, setPremiumModalType] = useState(null);
  const openedReminder = useRef(null);
  
  // Reset premium modal when navigating to a different set
  useEffect(() => {
    // Reset premium modal state when setId changes
    setPremiumModalType(null);
  }, [setId]);
  
  const {
    addCard: handleAddCard,
    updateCardData: handleUpdateCard,
    deleteCardData: handleDeleteCard
  } = useCardManagement(setId, currentUser?.uid);

  // Define word selection limit based on premium status
  const wordSelectionLimit = useMemo(() => {
    return aiCredits?.isPremium ? 300 : 30; // Standard limits x 10 for premium
  }, [aiCredits?.isPremium]);

  // Handle navigation when set data fails to load
  useEffect(() => {
    if (!loading && !set && setId) {
      console.error('Failed to load set data for ID:', setId);
      navigate('/dashboard');
    }
  }, [setId, loading, set, navigate]);

  useEffect(() => {
    const cardId = searchParams.get('card');
    const direction = searchParams.get('direction');
    if (!cardId || loading || !cards.some((card) => card.id === cardId)) return;
    const key = `${setId}:${cardId}:${direction || 'forward'}`;
    if (openedReminder.current === key) return;
    openedReminder.current = key;
    startPracticeMode({
      swapLanguages: direction === 'reverse',
      focusCardId: cardId,
    });
  }, [searchParams, loading, cards, setId, startPracticeMode]);

  // Handler functions using extracted utilities
  const onUpdateSetName = (newName) => 
    handleUpdateSetName(setId, newName, updateSetData, t);

  const onWordsFromText = async (selectedWords) => {
    const result = await handleWordsFromText(selectedWords, {
      setId,
      set,
      aiCredits,
      currentUser,
      handleAddCard,
      refreshData,
      language,
      t
    });
    
    // If there's a limit type returned, show the premium modal
    if (result && !result.success && result.limitType) {
      setPremiumModalType(result.limitType);
    }
    
    return result;
  };

  const onCardDelete = (cardId) => 
    handleCardDelete(cardId, handleDeleteCard, refreshData, t);

  const onAICardGeneration = (newCards) =>
    handleAICardGeneration(newCards, refreshData);

  // Close the editor after the write. A failed refresh still closes it.
  const handleSaveCard = async (cardData) => {
    await saveCard(cardData, {
      editingCard,
      addCard: handleAddCard,
      updateCard: handleUpdateCard,
      refreshData,
      updateCardsData,
      cards,
    });
    toggleCardEditor(false);
  };

  // Action button props
  const actionButtonProps = {
    onStartPractice: startPracticeMode,
    onAddCard: () => toggleCardEditor(true),
    onShowProgress: () => toggleProgressView(true),
    onShowAIGenerate: () => toggleAIGenerateModal(true),
    onShowTextSelector: () => toggleTextSelector(true),
    onOpenPremiumModal: () => {
      console.log('SetView: Opening premium modal');
      // Use a special string value that won't match any limit types in PremiumModal
      setPremiumModalType('upgrade');
    },
    aiCredits,
    wordSelectionLimit,
    t
  };

  // Modal props
  const modalProps = {
    showCardEditor,
    showTextSelector,
    showProgressView,
    showAIGenerateModal,
    editingCard,
    onCloseCardEditor: () => toggleCardEditor(false),
    onSaveCard: handleSaveCard,
    onCloseTextSelector: () => toggleTextSelector(false),
    onSelectWords: onWordsFromText,
    onCloseProgressView: () => toggleProgressView(false),
    onCloseAIGenerateModal: () => toggleAIGenerateModal(false),
    onCardsGenerated: onAICardGeneration,
    setId,
    cards,
    targetLanguage: set?.language || 'German',
    premiumModalType,
    onClosePremiumModal: () => {
      console.log('SetView: Closing premium modal');
      setPremiumModalType(null); // Reset to null to close the modal
    },
    aiCredits
  };

  // Show loading or error states when appropriate
  if (loading) return <LoadingState t={t} />;
  if (error) return <ErrorState errorMessage={error} t={t} />;

  // Main content when data is loaded
  return (
    <div className="min-h-screen bg-page">
      {isPracticeMode ? (
        <div className="mx-auto w-full max-w-[480px] px-4 py-4 md:px-8 md:py-8">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mb-3 text-[13px] font-semibold leading-[18px] text-accent"
          >
            {t('app.back')}
          </button>
          <PracticeMode
            cards={cards}
            onComplete={handlePracticeComplete}
            onPracticeAll={() => startPracticeMode({ ...practiceOptions, practiceAll: true })}
            setId={setId}
            setName={set?.name}
            setLanguage={set?.language}
            options={practiceOptions}
          />
        </div>
      ) : (
        <>
          <SetHeader
            set={set}
            onUpdateSetName={onUpdateSetName}
            cardCount={cards.length}
          />
          <div className="mx-auto w-full max-w-[720px] px-4 py-6 md:px-8">
            <SetActionButtons {...actionButtonProps} />
            <StudyMode
              setId={setId}
              cards={cards}
              masteryRefreshTrigger={masteryRefreshTrigger}
              onEditCard={(card) => toggleCardEditor(true, card)}
              onDeleteCard={onCardDelete}
            />
          </div>
        </>
      )}

      {/* Modals */}
      <SetModals {...modalProps} />
    </div>
  );
}
