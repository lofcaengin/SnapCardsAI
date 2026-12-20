import { 
  doc, 
  getDoc, 
  updateDoc, 
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { DEMO_MODE } from '../demo/demoMode';
import * as demo from '../demo/demoServices';

// Collections
const AI_USAGE_COLLECTION = 'ai_usage';

/**
 * Check if a set has already used AI generation
 * @param {string} setId - The set ID to check
 * @returns {Object} Object containing usage status
 */
export async function getSetAIUsage(setId) {
  if (DEMO_MODE) return demo.getSetAIUsage(...arguments);
  try {
    const usageDocRef = doc(db, AI_USAGE_COLLECTION, setId);
    const usageDoc = await getDoc(usageDocRef);
    
    if (usageDoc.exists()) {
      return usageDoc.data();
    } else {
      return { used: false };
    }
  } catch (error) {
    console.error('Error checking set AI usage:', error);
    return { used: false }; // Default to not used on error
  }
}

/**
 * Update a set's AI usage status
 * @param {string} setId - The set ID to update
 * @param {boolean} used - Whether AI has been used for this set
 * @returns {Promise<boolean>} Success status
 */
export async function updateSetAIUsage(setId, used) {
  if (DEMO_MODE) return demo.updateSetAIUsage(...arguments);
  try {
    const usageDocRef = doc(db, AI_USAGE_COLLECTION, setId);
    await updateDoc(usageDocRef, {
      used: used,
      updatedAt: serverTimestamp()
    });
    return true;
  } catch (error) {
    // If document doesn't exist, create it
    if (error.code === 'not-found') {
      try {
        const newUsageDocRef = doc(db, AI_USAGE_COLLECTION, setId);
        await setDoc(newUsageDocRef, {
          used: used,
          updatedAt: serverTimestamp(),
          createdAt: serverTimestamp()
        });
        return true;
      } catch (innerError) {
        console.error('Error creating set AI usage:', innerError);
        return false;
      }
    }
    console.error('Error updating set AI usage:', error);
    return false;
  }
}
