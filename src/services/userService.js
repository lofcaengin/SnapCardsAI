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
const USERS_COLLECTION = 'users';

// Display only. The OpenAI function is what persists a due reset.
function previewCredits(userData) {
  const lastResetDate = userData.lastCreditReset && userData.lastCreditReset.toDate
    ? userData.lastCreditReset.toDate()
    : null;
  const isPremium = Boolean(userData.isPremium);
  const allowance = isPremium ? 30 : 3;
  if (!lastResetDate || daysBetween(lastResetDate, new Date()) >= 30) {
    return {
      remaining: allowance,
      textCredits: allowance,
      isPremium,
      lastCreditReset: userData.lastCreditReset || null,
    };
  }
  return {
    remaining: typeof userData.aiCredits === 'number' ? userData.aiCredits : allowance,
    textCredits: typeof userData.textCredits === 'number' ? userData.textCredits : allowance,
    isPremium,
    lastCreditReset: userData.lastCreditReset,
  };
}

/**
 * Calculate days between two dates
 * @param {Date} date1 - First date
 * @param {Date} date2 - Second date
 * @returns {number} Number of days between dates
 */
function daysBetween(date1, date2) {
  const oneDay = 24 * 60 * 60 * 1000; // hours*minutes*seconds*milliseconds
  const diffDays = Math.round(Math.abs((date2 - date1) / oneDay));
  return diffDays;
}

/**
 * Get user's remaining AI generation credits and premium status
 * @param {string} userId - The user's ID
 * @returns {Object} Object containing remaining credits and premium status
 */
export async function getUserAICredits(userId) {
  if (DEMO_MODE) return demo.getUserAICredits(...arguments);
  try {
    console.log('Getting AI credits for user:', userId);
    const userDocRef = doc(db, USERS_COLLECTION, userId);
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      console.log('User data from Firestore:', userData);
      const credits = previewCredits(userData);
      console.log('Parsed credits values - AI:', credits.remaining, 'Text:', credits.textCredits);
      return credits;
    }
    console.log('User document does not exist; the server grants credits on the first AI call');
    return {
      remaining: 3,
      textCredits: 3,
      isPremium: false,
      lastCreditReset: null,
    };
  } catch (error) {
    console.error('Error getting user AI credits:', error);
    return {
      remaining: 3,
      textCredits: 3,
      isPremium: false
    }; // Default values on error
  }
}

/**
 * Update user's remaining AI generation credits
 * @param {string} userId - The user's ID
 * @param {number} credits - Credits to set or adjust (negative to deduct)
 * @returns {Promise<boolean>} Success status
 */
export async function updateUserAICredits(userId, credits) {
  if (DEMO_MODE) return demo.updateUserAICredits(...arguments);
  try {
    const userDocRef = doc(db, USERS_COLLECTION, userId);
    
    // Check if user document exists first
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      // Ensure we're working with a number
      const currentCredits = typeof userData.aiCredits === 'number' ? userData.aiCredits : 0;
      
      // If credits is a negative number, we're deducting credits
      // If it's positive, we're setting the exact value (not adding)
      const newCredits = credits < 0 ? Math.max(0, currentCredits + credits) : credits;
      
      console.log(`Updating user ${userId} AI credits from ${currentCredits} to ${newCredits}`);
      
      await updateDoc(userDocRef, {
        aiCredits: newCredits,
        updatedAt: serverTimestamp()
      });
    } else {
      console.log('User document does not exist, creating with credits');
      const newCredits = credits < 0 ? Math.max(0, 3 + credits) : credits;
      await setDoc(userDocRef, {
        aiCredits: newCredits,
        textCredits: 3, // Default text credits
        isPremium: false,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp()
      });
    }
    
    // Verify the update
    const updatedDoc = await getDoc(userDocRef);
    const updatedData = updatedDoc.data();
    console.log('Updated user data:', updatedData);
    
    return true;
  } catch (error) {
    console.error('Error updating user AI credits:', error);
    return false;
  }
}

/**
 * Update user's text credits
 * @param {string} userId - The user's ID
 * @param {number} credits - Credits to set or adjust (negative to deduct)
 * @returns {Promise<boolean>} Success status
 */
export async function updateUserTextCredits(userId, credits) {
  if (DEMO_MODE) return demo.updateUserTextCredits(...arguments);
  try {
    const userDocRef = doc(db, USERS_COLLECTION, userId);
    
    // Check if user document exists first
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      // Ensure we're working with a number
      const currentCredits = typeof userData.textCredits === 'number' ? userData.textCredits : 3;
      
      // If credits is a negative number, we're deducting credits
      // If it's positive, we're setting the exact value (not adding)
      const newCredits = credits < 0 ? Math.max(0, currentCredits + credits) : credits;
      
      console.log(`Updating user ${userId} text credits from ${currentCredits} to ${newCredits}`);
      
      await updateDoc(userDocRef, {
        textCredits: newCredits,
        updatedAt: serverTimestamp()
      });
    } else {
      console.log('User document does not exist, creating with text credits');
      const newCredits = credits < 0 ? Math.max(0, 3 + credits) : credits;
      await setDoc(userDocRef, {
        aiCredits: 3, // Default AI credits
        textCredits: newCredits,
        isPremium: false,
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp()
      });
    }
    
    // Verify the update
    const updatedDoc = await getDoc(userDocRef);
    const updatedData = updatedDoc.data();
    console.log('Updated user data:', updatedData);
    
    return true;
  } catch (error) {
    console.error('Error updating user text credits:', error);
    return false;
  }
}
