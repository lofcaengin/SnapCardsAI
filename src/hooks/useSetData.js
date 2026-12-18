import { useState, useEffect, useCallback } from 'react';
import { getSetCards, getSetById, getUserAICredits } from '../services/firebaseService';
import { getDefaultLanguage } from '../utils/languageUtils';

/**
 * Custom hook to load and manage set data
 * @param {string} setId - The ID of the set to load
 * @param {string} userId - The current user's ID
 * @param {Function} t - Translation function
 * @returns {Object} Set data, loading state, and related functions
 */
export function useSetData(setId, userId, t) {
  const [set, setSet] = useState(null);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiCredits, setAiCredits] = useState(3);
  const [error, setError] = useState(null);

  /**
   * Load set data from Firebase
   */
  const loadSetData = useCallback(async () => {
    if (!setId || !userId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Add a small delay to ensure Firebase has time to respond
      // This helps with race conditions during quick navigation
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Get user's AI credits
      const credits = await getUserAICredits(userId);
      setAiCredits(credits);
      
      // Get set info first to fail fast if set doesn't exist
      const setData = await getSetById(setId);
      
      // If no set data found, handle error
      if (!setData) {
        throw new Error(t('errors.setNotFound'));
      }
      
      // Get cards only if set exists
      const cardsData = await getSetCards(setId);
      
      // Add default language if not present
      if (!setData.language) {
        setData.language = getDefaultLanguage();
      }
      
      // Update set with card count
      setSet({
        ...setData,
        cardCount: cardsData.length
      });
      
      // Update cards after set is confirmed to exist
      setCards(cardsData);
    } catch (err) {
      console.error('Error loading set data:', err);
      setError(err.message || 'Failed to load set data');
      // Reset set and cards on error to prevent stale data
      setSet(null);
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, [setId, userId, t]); // getDefaultLanguage removed as it's an outer scope value

  // Load set data when setId or userId changes
  useEffect(() => {
    if (setId && userId) {
      loadSetData();
      
      // Return cleanup function to prevent state updates on unmounted component
      return () => {
        // This ensures we don't try to update state after the component unmounts
        setLoading(true); // Reset loading state for next mount
        setError(null); // Clear any errors
      };
    }
  }, [setId, userId, loadSetData]);

  /**
   * Update the set data
   * @param {Object} newSetData - New set data to merge with existing data
   */
  const updateSetData = (newSetData) => {
    setSet(prevSet => ({
      ...prevSet,
      ...newSetData,
      cardCount: cards.length
    }));
  };

  /**
   * Update the cards data
   * @param {Array} newCards - New array of cards
   */
  const updateCardsData = (newCards) => {
    setCards(newCards);
    // Also update the card count in the set data
    if (set) {
      setSet(prevSet => ({
        ...prevSet,
        cardCount: newCards.length
      }));
    }
  };

  return {
    set,
    cards,
    loading,
    aiCredits,
    error,
    updateSetData,
    updateCardsData,
    refreshData: loadSetData
  };
}
