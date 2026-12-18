import { updateSet, updateUserTextCredits, updateSetAIUsage, getSetAIUsage } from '../services/firebaseService';
import { translateWordInContext } from '../services/openaiService';

/**
 * Handle updating the set name
 * @param {string} setId - The set ID
 * @param {string} newName - The new name for the set
 * @param {Function} updateSetData - Function to update set data
 * @param {Function} t - Translation function
 */
export async function handleUpdateSetName(setId, newName, updateSetData, t) {
  const trimmedName = newName?.trim();
  if (!trimmedName) return;
  
  try {
    await updateSet(setId, { name: trimmedName });
    updateSetData({ name: trimmedName });
    console.log('Set name updated successfully to:', trimmedName);
  } catch (error) {
    console.error('Error updating set name:', error);
    alert(t('errors.updateFailed', { defaultValue: 'Failed to update set name' }));
  }
}

/**
 * Process selected words from text, translate them, and add as cards
 * @param {Array} selectedWords - Array of word objects with word and sentence
 * @param {Object} params - Parameters object
 * @returns {Object} Result with success status, cards added count, and message
 */
export async function handleWordsFromText(selectedWords, {
  setId,
  set,
  aiCredits,
  currentUser,
  handleAddCard,
  refreshData,
  language,
  t
}) {
  if (!selectedWords || !selectedWords.length) {
    return { success: false, cardsAdded: 0, message: 'No words selected' };
  }
  
  try {
    // Check premium status and credits for non-premium users
    const isPremium = aiCredits?.isPremium || false;
    
    if (!isPremium) {
      // Validate text credits availability
      const textCredits = aiCredits?.textCredits || 0;
      if (textCredits <= 0) {
        // Instead of just an alert, we should show the premium modal with the correct limit type
        // This would typically be handled by the component that calls this function
        alert(t('textWordSelector.noCredits', { defaultValue: 'You have no "Add from Text" credits remaining' }));
        return { 
          success: false, 
          cardsAdded: 0, 
          message: 'No "Add from Text" credits remaining',
          limitType: 'textCredits' // This will be used by the premium modal
        };
      }
      
      // Check word limit for standard users (30 words per set)
      if (selectedWords.length > 30) {
        alert(t('textWordSelector.wordLimitExceeded', { 
          defaultValue: 'Free users can only add up to 30 words from text per set. You selected {count} words.',
          count: selectedWords.length
        }));
        return { success: false, cardsAdded: 0, message: 'Word limit exceeded' };
      }
      
      // Check if this set has already used "Add from Text" (free tier limitation)
      const setUsage = await getSetAIUsage(setId);
      if (setUsage?.used) {
        alert(t('textWordSelector.setAlreadyUsedText', { 
          defaultValue: 'This set has already used "Add from Text". Upgrade to premium for unlimited usage.'
        }));
        return { 
          success: false, 
          cardsAdded: 0, 
          message: 'Set already used "Add from Text"',
          limitType: 'textSetUsage' // This will be used by the premium modal
        };
      }
    } else {
      // For premium users, check the 300 word limit
      if (selectedWords.length > 300) {
        alert(t('textWordSelector.premiumWordLimitExceeded', { 
          defaultValue: 'Premium users can add up to 300 words from text per batch. You selected {count} words.',
          count: selectedWords.length
        }));
        return { success: false, cardsAdded: 0, message: 'Word limit exceeded' };
      }
    }
    
    // Process words in batches to avoid overwhelming the API and prevent timeouts
    const newCards = [];
    let hasError = false;
    
    // Define batch size and prepare batches
    const BATCH_SIZE = 30; // Maximum 30 OpenAI requests per batch to avoid timeouts
    const wordBatches = [];
    
    // Split selected words into batches of 30
    for (let i = 0; i < selectedWords.length; i += BATCH_SIZE) {
      wordBatches.push(selectedWords.slice(i, i + BATCH_SIZE));
    }
    
    console.log(`Processing ${selectedWords.length} words in ${wordBatches.length} batches of up to ${BATCH_SIZE} words each`);
    
    // Process each batch
    for (let batchIndex = 0; batchIndex < wordBatches.length; batchIndex++) {
      const batch = wordBatches[batchIndex];
      console.log(`Processing batch ${batchIndex + 1} of ${wordBatches.length} (${batch.length} words)`);
      
      // Create an array of promises for this batch
      const batchPromises = batch.map(async (wordData) => {
        try {
          // Get translation with context
          const translationResult = await translateWordInContext(
            wordData.word,
            wordData.sentence,
            set?.language || 'German',
            language || 'English'
          );
          
          if (!translationResult) {
            throw new Error(`Failed to translate: ${wordData.word}`);
          }
          
          // Debug logging for character encoding
          console.log('Original word from selection:', wordData.word);
          console.log('Original word bytes:', new TextEncoder().encode(wordData.word));
          console.log('Translation result word:', translationResult.word);
          console.log('Translation result word bytes:', new TextEncoder().encode(translationResult.word || ''));
          
          // Create and add the new card
          // For verbs, use the base_form (infinitive) returned by OpenAI
          // For nouns, use the word field which should include the article
          const newCard = await handleAddCard({
            // Use the appropriate form based on part of speech
            word: translationResult.part_of_speech === 'verb' ? 
              translationResult.base_form : // Use base form for verbs (infinitive)
              translationResult.word,       // Use word with article for nouns
            english_translation: translationResult.english_translation,
            example_sentence_native: translationResult.example_sentence_native || wordData.sentence,
            example_sentence_english: translationResult.example_sentence_english || ''
          });
          
          // Debug the created card
          console.log('Created card word:', newCard.word);
          console.log('Created card word bytes:', new TextEncoder().encode(newCard.word || ''));
          
          return { success: true, card: newCard };
        } catch (wordError) {
          console.error(`Error processing word '${wordData.word}':`, wordError);
          hasError = true;
          return { success: false, word: wordData.word, error: wordError };
        }
      });
      
      // Wait for all promises in this batch to complete
      const batchResults = await Promise.all(batchPromises);
      
      // Add successful cards to our results
      batchResults.forEach(result => {
        if (result.success && result.card) {
          newCards.push(result.card);
        }
      });
      
      // If we have more batches to process, add a small delay to prevent rate limiting
      if (batchIndex < wordBatches.length - 1) {
        console.log('Pausing briefly between batches to prevent timeouts...');
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    // Handle results
    if (newCards.length > 0) {
      // For non-premium users, deduct text credits and mark set as used
      if (!aiCredits?.isPremium) {
        // Deduct 1 text credit (from the 3 available)
        await updateUserTextCredits(currentUser.uid, -1);
        // Mark this set as having used "Add from Text"
        await updateSetAIUsage(setId, true);
      }
      
      // Refresh data to update UI
      await refreshData();
      
      // Return success with appropriate message
      return {
        success: true,
        cardsAdded: newCards.length,
        message: hasError 
          ? t('textWordSelector.partialSuccess', { defaultValue: 'Some words could not be processed' })
          : t('textWordSelector.success', { defaultValue: 'Words added successfully' })
      };
    }
    
    // No cards were successfully added
    alert(t('textWordSelector.noWordsAdded', { defaultValue: 'Failed to translate words. Please try again later.' }));
    return { success: false, cardsAdded: 0, message: 'Failed to translate words' };
    
  } catch (error) {
    console.error('Error processing words from text:', error);
    alert(t('textWordSelector.generalError', { 
      defaultValue: 'An error occurred while processing your selected words. Please try again later.'
    }));
    return { success: false, cardsAdded: 0, message: 'Error processing words' };
  }
}

/**
 * Save a card, then refresh the visible list.
 * A failed refresh is not a failed save: the write already committed, so this
 * does not throw and the caller can close the editor. The saved card is folded
 * into the list the screen already has, and a retry is not a second create.
 */
export async function saveCard(cardData, {
  editingCard,
  addCard,
  updateCard,
  refreshData,
  updateCardsData,
  cards,
}) {
  let savedCard = editingCard ? { ...editingCard, ...cardData } : null;
  if (editingCard) {
    await updateCard(editingCard.id, cardData);
  } else {
    savedCard = await addCard(cardData);
  }

  try {
    await refreshData();
  } catch (refreshError) {
    console.error('Card saved, but the list did not refresh:', refreshError);
    const nextCards = editingCard
      ? cards.map((card) => (card.id === editingCard.id ? { ...card, ...cardData } : card))
      : [...cards, savedCard];
    updateCardsData(nextCards);
  }

  return savedCard;
}

/**
 * Handle AI card generation
 * @param {Array} newCards - Array of new cards from AI generation
 * @param {Function} refreshData - Function to refresh data
 */
export async function handleAICardGeneration(newCards, refreshData) {
  console.log(`SetView received ${newCards.length} new cards from AI generation`);
  await refreshData();
  console.log('Data refreshed after AI card generation');
}

/**
 * Handle card deletion with translation support
 * @param {string} cardId - The card ID to delete
 * @param {Function} handleDeleteCard - Function to delete a card
 * @param {Function} refreshData - Function to refresh data
 * @param {Function} t - Translation function
 */
export async function handleCardDelete(cardId, handleDeleteCard, refreshData, t) {
  try {
    await handleDeleteCard(cardId, true, () => t('cards.confirmDelete', { defaultValue: 'Are you sure you want to delete this card?' }));
    // Refresh data after successful deletion to update the UI and card count
    await refreshData();
  } catch (error) {
    console.error('Error during card deletion:', error);
  }
}
