import { 
  collection, 
  doc, 
  getDocs, 
  updateDoc, 
  query, 
  where, 
  orderBy,
  serverTimestamp,
  writeBatch,
  runTransaction,
  increment
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { DEMO_MODE } from '../demo/demoMode';
import * as demo from '../demo/demoServices';

// Collections
const CARDS_COLLECTION = 'flashcards';
const SETS_COLLECTION = 'flashcard_sets';

/**
 * Get cards for a specific set
 * @param {string} setId - The set ID to get cards for
 * @returns {Promise<Array>} Array of card objects
 */
export async function getSetCards(setId) {
  if (DEMO_MODE) return demo.getSetCards(...arguments);
  try {
    console.log('Getting cards for set:', setId);
    let cards = [];
    
    try {
      // Try with ordering (requires composite index)
      const q = query(
        collection(db, CARDS_COLLECTION),
        where('setId', '==', setId),
        orderBy('createdAt')
      );
      
      const querySnapshot = await getDocs(q);
      cards = querySnapshot.docs.map(doc => {
        const cardData = { id: doc.id, ...doc.data() };
        
        // Debug logging for character encoding in loaded cards
        if (cardData.word && (cardData.word.includes('ä') || cardData.word.includes('ö') || cardData.word.includes('ü') || cardData.word.includes('ß'))) {
          console.log('Loaded card with special characters:', cardData.word);
          console.log('Card word bytes:', new TextEncoder().encode(cardData.word));
        }
        
        return cardData;
      });
    } catch (indexError) {
      console.warn('Index error for cards, falling back to simple query:', indexError.message);
      
      // Fallback to simple query without ordering
      const simpleQ = query(
        collection(db, CARDS_COLLECTION),
        where('setId', '==', setId)
      );
      
      const simpleSnapshot = await getDocs(simpleQ);
      cards = simpleSnapshot.docs.map(doc => {
        const cardData = { id: doc.id, ...doc.data() };
        
        // Debug logging for character encoding in loaded cards
        if (cardData.word && (cardData.word.includes('ä') || cardData.word.includes('ö') || cardData.word.includes('ü') || cardData.word.includes('ß'))) {
          console.log('Loaded card with special characters:', cardData.word);
          console.log('Card word bytes:', new TextEncoder().encode(cardData.word));
        }
        
        return cardData;
      });
      
      // Sort client-side
      cards.sort((a, b) => {
        const aTime = a.createdAt ? (a.createdAt.seconds || 0) : 0;
        const bTime = b.createdAt ? (b.createdAt.seconds || 0) : 0;
        return aTime - bTime; // Ascending order
      });
    }
    
    console.log(`Found ${cards.length} cards for set ${setId}`);
    return cards;
  } catch (error) {
    console.error('Error getting set cards:', error);
    throw error;
  }
}

/**
 * Add a card to a set
 * @param {string} setId - The set ID to add the card to
 * @param {string} userId - The user ID
 * @param {Object} cardData - The card data to add
 * @returns {Promise<Object>} The added card
 *
 * The card and the set's cardCount commit in one batch. Previously a missing
 * set still stored the card and skipped the count. A card is no longer written
 * unless that batch can update the parent set.
 */
export async function addCardToSet(setId, userId, cardData) {
  if (DEMO_MODE) return demo.addCardToSet(...arguments);
  try {
    // Create a sanitized copy of the card data to ensure special characters are preserved
    const sanitizedCardData = { ...cardData };
    
    // Ensure special characters like umlauts are properly preserved
    if (sanitizedCardData.word) {
      // This encoding/decoding trick ensures proper handling of special characters
      sanitizedCardData.word = decodeURIComponent(encodeURIComponent(sanitizedCardData.word));
    }
    
    if (sanitizedCardData.english_translation) {
      sanitizedCardData.english_translation = decodeURIComponent(encodeURIComponent(sanitizedCardData.english_translation));
    }
    
    if (sanitizedCardData.example_sentence_native) {
      sanitizedCardData.example_sentence_native = decodeURIComponent(encodeURIComponent(sanitizedCardData.example_sentence_native));
    }
    
    if (sanitizedCardData.example_sentence_english) {
      sanitizedCardData.example_sentence_english = decodeURIComponent(encodeURIComponent(sanitizedCardData.example_sentence_english));
    }
    
    // Debug logging for character encoding before saving
    if (sanitizedCardData.word && (sanitizedCardData.word.includes('ä') || sanitizedCardData.word.includes('ö') || 
        sanitizedCardData.word.includes('ü') || sanitizedCardData.word.includes('ß'))) {
      console.log('Saving card with special characters:', sanitizedCardData.word);
      console.log('Card word bytes before save:', new TextEncoder().encode(sanitizedCardData.word));
    }
    
    const newCard = {
      ...sanitizedCardData,
      setId: setId,
      userId: userId,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const setRef = doc(db, SETS_COLLECTION, setId);
    const cardRef = doc(collection(db, CARDS_COLLECTION));
    const batch = writeBatch(db);
    batch.set(cardRef, newCard);
    batch.update(setRef, {
      cardCount: increment(1),
      updatedAt: new Date()
    });
    await batch.commit();

    const savedCard = { id: cardRef.id, ...newCard };
    if (savedCard.word && (savedCard.word.includes('ä') || savedCard.word.includes('ö') || 
        savedCard.word.includes('ü') || savedCard.word.includes('ß'))) {
      console.log('Saved card with special characters:', savedCard.word);
      console.log('Card word bytes after save:', new TextEncoder().encode(savedCard.word));
    }

    return savedCard;
  } catch (error) {
    console.error('Error adding card:', error);
    throw error;
  }
}

/**
 * Update a card
 * @param {string} cardId - The card ID to update
 * @param {Object} updates - The updates to apply
 * @returns {Promise<void>}
 */
export async function updateCard(cardId, updates) {
  if (DEMO_MODE) return demo.updateCard(...arguments);
  const cardRef = doc(db, CARDS_COLLECTION, cardId);
  await updateDoc(cardRef, {
    ...updates,
    updatedAt: serverTimestamp()
  });
}

/**
 * Delete a card and decrement the set's cardCount in one transaction.
 * Recounting after the delete wrote an absolute count, which could replace
 * a concurrent increment. A second delete of a card already gone does nothing.
 * A missing set still drops the card and does not write a count.
 * @param {string} cardId - The card ID to delete
 * @param {string} setId - The set ID the card belongs to
 * @returns {Promise<void>}
 */
export async function deleteCard(cardId, setId) {
  if (DEMO_MODE) return demo.deleteCard(...arguments);
  const cardRef = doc(db, CARDS_COLLECTION, cardId);
  const setRef = doc(db, SETS_COLLECTION, setId);
  await runTransaction(db, async (transaction) => {
    const cardSnap = await transaction.get(cardRef);
    if (!cardSnap.exists()) return;
    const setSnap = await transaction.get(setRef);
    transaction.delete(cardRef);
    if (setSnap.exists()) {
      transaction.update(setRef, {
        cardCount: increment(-1),
        updatedAt: new Date()
      });
    }
  });
}
