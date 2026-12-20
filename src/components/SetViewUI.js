import React from 'react';
import { useTransitionNavigate } from '../lib/pageTransition';
import FlashcardPractice from './FlashcardPractice';
import MasteryProgressBar from './MasteryProgressBar';
import CardList from './CardList';

/**
 * Loading state UI component
 */
export const LoadingState = ({ t }) => (
  <div className="min-h-screen bg-page flex items-center justify-center">
    <div className="text-center">
      <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-accent"></div>
      <p className="mt-4 text-muted">{t('common.loading', { defaultValue: 'Loading...' })}</p>
    </div>
  </div>
);

/**
 * Error state UI component
 */
export const ErrorState = ({ errorMessage, t }) => {
  const navigate = useTransitionNavigate();
  
  return (
    <div className="min-h-screen bg-page flex items-center justify-center">
      <div className="text-center p-6 max-w-md bg-card rounded-card border border-line">
        <h2 className="text-xl font-semibold text-missed mb-4">
          {t('errors.loadFailed', { defaultValue: 'Failed to load set' })}
        </h2>
        <p className="mb-6 text-muted">{errorMessage}</p>
        <button 
          onClick={() => navigate('/dashboard')} 
          className="min-h-12 rounded-control bg-accent px-6 font-semibold text-on-accent"
        >
          {t('common.backToDashboard', { defaultValue: 'Back to Dashboard' })}
        </button>
      </div>
    </div>
  );
};

/**
 * Practice mode component
 */
export const PracticeMode = ({ cards, onComplete, onPracticeAll, setId, setName, setLanguage, options }) => (
  <FlashcardPractice
    cards={cards}
    onComplete={onComplete}
    onPracticeAll={onPracticeAll}
    setId={setId}
    setName={setName}
    setLanguage={setLanguage}
    options={options}
  />
);

/**
 * Study mode component with mastery progress and card list
 */
export const StudyMode = ({ 
  setId, 
  cards, 
  masteryRefreshTrigger, 
  onEditCard, 
  onDeleteCard 
}) => (
  <>
    <div className="mt-8 mb-8">
      <MasteryProgressBar 
        setId={setId} 
        cards={cards}
        refreshTrigger={masteryRefreshTrigger}
      />
    </div>

    <CardList 
      cards={cards} 
      onEditCard={onEditCard} 
      onDeleteCard={onDeleteCard} 
    />
  </>
);
