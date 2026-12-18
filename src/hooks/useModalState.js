import { useState } from 'react';

/**
 * Custom hook to manage modal states in a centralized way
 * @returns {Object} Modal state management functions and states
 */
export function useModalState() {
  const [showCardEditor, setShowCardEditor] = useState(false);
  const [showTextSelector, setShowTextSelector] = useState(false);
  const [showProgressView, setShowProgressView] = useState(false);
  const [showAIGenerateModal, setShowAIGenerateModal] = useState(false);
  const [editingCard, setEditingCard] = useState(null);

  // Toggle functions with optional parameters
  const toggleCardEditor = (show = !showCardEditor, card = null) => {
    setShowCardEditor(show);
    if (card !== undefined) {
      setEditingCard(card);
    }
    if (!show) {
      setEditingCard(null);
    }
  };

  const toggleTextSelector = (show = !showTextSelector) => {
    setShowTextSelector(show);
  };

  const toggleProgressView = (show = !showProgressView) => {
    setShowProgressView(show);
  };

  const toggleAIGenerateModal = (show = !showAIGenerateModal) => {
    setShowAIGenerateModal(show);
  };

  return {
    // States
    showCardEditor,
    showTextSelector,
    showProgressView,
    showAIGenerateModal,
    editingCard,
    
    // Toggle functions
    toggleCardEditor,
    toggleTextSelector,
    toggleProgressView,
    toggleAIGenerateModal
  };
}
