import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { getRandomWordsForUser } from '../utils/sampleData';
import { DEMO_MODE } from '../demo/demoMode';
import * as demo from '../demo/demoServices';

// Collections
const SETS_COLLECTION = 'flashcard_sets';
const CARDS_COLLECTION = 'flashcards';

/**
 * Create default set for new users
 * @param {string} userId - The user ID to create the set for
 * @returns {Promise<Object>} The created set
 */
export async function createDefaultSet(userId) {
  if (DEMO_MODE) return demo.createDefaultSet(...arguments);
  console.log("Creating default set for user:", userId);
  const randomWords = getRandomWordsForUser(userId);
  console.log("Random words selected:", randomWords.length);
  
  try {
    const setData = {
      name: 'Sample Set',
      language: 'German',
      userId: userId,
      cardCount: randomWords.length,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    console.log("Set data prepared:", setData);

    const setRef = await addDoc(collection(db, SETS_COLLECTION), setData);
    console.log("Set created with ID:", setRef.id);
    
    // Add cards to the set
    console.log("Adding cards to set...");
    const cardPromises = randomWords.map(word => 
      addDoc(collection(db, CARDS_COLLECTION), {
        ...word,
        setId: setRef.id,
        userId: userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
    );
    
    await Promise.all(cardPromises);
    console.log("All cards added successfully");
    
    return {
      id: setRef.id,
      ...setData
    };
  } catch (error) {
    console.error("Error in createDefaultSet:", error);
    throw error;
  }
}

/**
 * Get all sets for a user
 * @param {string} userId - The user ID to get sets for
 * @returns {Promise<Array>} Array of set objects
 */
export async function getUserSets(userId) {
  if (DEMO_MODE) return demo.getUserSets(...arguments);
  try {
    let sets = [];
    
    try {
      // Try with ordering (requires composite index)
      const q = query(
        collection(db, SETS_COLLECTION),
        where('userId', '==', userId),
        orderBy('updatedAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      sets = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
    } catch (indexError) {
      console.warn('Index error, falling back to simple query:', indexError.message);
      
      // Fallback to simple query without ordering (no index required)
      const simpleQ = query(
        collection(db, SETS_COLLECTION),
        where('userId', '==', userId)
      );
      const simpleSnapshot = await getDocs(simpleQ);
      sets = simpleSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      }));
      
      // Sort client-side instead
      sets.sort((a, b) => {
        // Handle serverTimestamp objects or missing updatedAt
        const aTime = a.updatedAt ? (a.updatedAt.seconds || 0) : 0;
        const bTime = b.updatedAt ? (b.updatedAt.seconds || 0) : 0;
        return bTime - aTime; // Descending order
      });
    }
    
    return sets;
  } catch (error) {
    console.error('Error getting user sets:', error);
    throw error;
  }
}

/**
 * Create a new set
 * @param {string} userId - The user ID to create the set for
 * @param {Object} setData - The set data to create
 * @returns {Promise<Object>} The created set
 */
export async function createSet(userId, setData) {
  if (DEMO_MODE) return demo.createSet(...arguments);
  try {
    const newSet = {
      ...setData,
      userId: userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      cardCount: 0
    };
    
    const setRef = await addDoc(collection(db, SETS_COLLECTION), newSet);
    return { id: setRef.id, ...newSet };
  } catch (error) {
    console.error('Error creating set:', error);
    throw error;
  }
}

/**
 * Update a set's information
 * @param {string} setId - The set ID to update
 * @param {Object} updates - The updates to apply
 * @returns {Promise<void>}
 */
export async function updateSet(setId, updates) {
  if (DEMO_MODE) return demo.updateSet(...arguments);
  const setRef = doc(db, SETS_COLLECTION, setId);
  await updateDoc(setRef, {
    ...updates,
    updatedAt: serverTimestamp()
  });
}

/**
 * Delete a set and all its cards
 * @param {string} setId - The set ID to delete
 * @returns {Promise<void>}
 */
export async function deleteSet(setId) {
  if (DEMO_MODE) return demo.deleteSet(...arguments);
  try {
    // Delete all cards in the set
    const cardsQuery = query(
      collection(db, CARDS_COLLECTION),
      where('setId', '==', setId)
    );
    
    const cardsSnapshot = await getDocs(cardsQuery);
    const deletePromises = cardsSnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
    
    // Delete the set
    await deleteDoc(doc(db, SETS_COLLECTION, setId));
  } catch (error) {
    console.error('Error deleting set:', error);
    throw error;
  }
}

/**
 * Get a specific set by ID
 * @param {string} setId - The set ID to get
 * @returns {Promise<Object|null>} The set object or null if not found
 */
export async function getSetById(setId) {
  if (DEMO_MODE) return demo.getSetById(...arguments);
  try {
    console.log('Getting set by ID:', setId);
    const setRef = doc(db, SETS_COLLECTION, setId);
    const setSnap = await getDoc(setRef);
    
    if (setSnap.exists()) {
      const setData = { id: setSnap.id, ...setSnap.data() };
      console.log('Found set:', setData);
      return setData;
    } else {
      console.log('No set found with ID:', setId);
      return null;
    }
  } catch (error) {
    console.error('Error getting set by ID:', error);
    throw error;
  }
}
