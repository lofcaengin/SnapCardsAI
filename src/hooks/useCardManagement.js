import { useState } from 'react';
import { addCardToSet, updateCard, deleteCard } from '../services/firebaseService';

/**
 * Card writes for a set. The list on screen comes from useSetData.
 * @param {string} setId - The ID of the flashcard set
 * @param {string} userId - The current user's ID
 * @returns {Object} Card mutation functions and their loading or error state
 */
export function useCardManagement(setId, userId) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const addCard = async (cardData) => {
    setIsLoading(true);
    setError(null);

    try {
      return await addCardToSet(setId, userId, cardData);
    } catch (err) {
      console.error('Error adding card:', err);
      setError(err.message || 'Failed to add card');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateCardData = async (cardId, cardData) => {
    setIsLoading(true);
    setError(null);

    try {
      await updateCard(cardId, cardData);
    } catch (err) {
      console.error('Error updating card:', err);
      setError(err.message || 'Failed to update card');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteCardData = async (cardId, confirmDelete = true, confirmMessage = () => 'Are you sure you want to delete this card?') => {
    if (confirmDelete && !window.confirm(confirmMessage())) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await deleteCard(cardId, setId);
    } catch (err) {
      console.error('Error deleting card:', err);
      setError(err.message || 'Failed to delete card');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    error,
    addCard,
    updateCardData,
    deleteCardData
  };
}
