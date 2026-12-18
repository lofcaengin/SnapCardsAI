import React from 'react';
import CardEditor from './CardEditor';
import TextWordSelector from './TextWordSelector';
import ProgressView from './ProgressView';
import AIGenerateModal from './AIGenerateModal';
import PremiumModal from './PremiumModal';

/**
 * Component for rendering all the modals used in SetView
 */
const SetModals = ({
  showCardEditor,
  showTextSelector,
  showProgressView,
  showAIGenerateModal,
  editingCard,
  onCloseCardEditor,
  onSaveCard,
  onCloseTextSelector,
  onSelectWords,
  onCloseProgressView,
  onCloseAIGenerateModal,
  onCardsGenerated,
  setId,
  cards,
  targetLanguage,
  premiumModalType,
  onClosePremiumModal,
  aiCredits
}) => {
  return (
    <>
      {showCardEditor && (
        <CardEditor
          card={editingCard}
          onClose={onCloseCardEditor}
          onSave={onSaveCard}
        />
      )}

      {showTextSelector && (
        <TextWordSelector
          onClose={onCloseTextSelector}
          onSelectWords={onSelectWords}
          targetLanguage={targetLanguage}
          isPremium={aiCredits?.isPremium}
        />
      )}

      {showProgressView && (
        <ProgressView
          setId={setId}
          cards={cards}
          onClose={onCloseProgressView}
        />
      )}

      {showAIGenerateModal && (
        <AIGenerateModal
          setId={setId}
          targetLanguage={targetLanguage}
          onClose={onCloseAIGenerateModal}
          onCardsGenerated={onCardsGenerated}
        />
      )}
      
      {premiumModalType !== undefined && premiumModalType !== null && (
        <PremiumModal
          onClose={onClosePremiumModal}
          limitType={premiumModalType}
        />
      )}
      {/* Debug info */}
      <div style={{ display: 'none' }}>
        {console.log('SetModals rendering, premiumModalType:', premiumModalType)}
      </div>
    </>
  );
};

export default SetModals;
