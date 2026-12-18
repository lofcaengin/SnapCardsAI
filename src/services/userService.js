import { 
  doc, 
  getDoc, 
  updateDoc, 
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import { db } from '../firebase/config';

// Collections
const USERS_COLLECTION = 'users';

/**
 * Check if credits need to be reset (30 days have passed since last reset)
 * @param {string} userId - The user's ID
 * @param {Object} userData - User data from Firestore
 * @returns {Promise<Object>} Updated user data after potential reset
 */
async function checkAndResetCredits(userId, userData) {
  try {
    const now = new Date();
    const lastResetDate = userData.lastCreditReset ? new Date(userData.lastCreditReset.toDate()) : null;
    const isPremium = userData.isPremium || false;
    
    // If no last reset date or it's been more than 30 days, reset credits
    if (!lastResetDate || daysBetween(lastResetDate, now) >= 30) {
      console.log(`Resetting credits for user ${userId}. Last reset:`, lastResetDate);
      
      const standardCredits = 3;
      const premiumCredits = 30;
      
      const userDocRef = doc(db, USERS_COLLECTION, userId);
      const updateData = {
        aiCredits: isPremium ? premiumCredits : standardCredits,
        textCredits: isPremium ? premiumCredits : standardCredits,
        lastCreditReset: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      
      await updateDoc(userDocRef, updateData);
      console.log(`Credits reset for user ${userId}`);
      
      // Return updated data
      return {
        ...userData,
        aiCredits: isPremium ? premiumCredits : standardCredits,
        textCredits: isPremium ? premiumCredits : standardCredits,
        lastCreditReset: now
      };
    }
    
    // No reset needed
    return userData;
  } catch (error) {
    console.error('Error checking/resetting credits:', error);
    return userData; // Return original data on error
  }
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
  try {
    console.log('Getting AI credits for user:', userId);
    const userDocRef = doc(db, USERS_COLLECTION, userId);
    const userDoc = await getDoc(userDocRef);
    
    if (userDoc.exists()) {
      let userData = userDoc.data();
      console.log('User data from Firestore:', userData);
      
      // Check if credits need to be reset (30 days have passed)
      userData = await checkAndResetCredits(userId, userData);
      
      // Ensure aiCredits and textCredits are numbers
      const aiCredits = typeof userData.aiCredits === 'number' ? userData.aiCredits : 3;
      const textCredits = typeof userData.textCredits === 'number' ? userData.textCredits : 3;
      console.log('Parsed credits values - AI:', aiCredits, 'Text:', textCredits);
      
      return {
        remaining: aiCredits,
        textCredits: textCredits,
        isPremium: userData.isPremium || false,
        lastCreditReset: userData.lastCreditReset
      };
    } else {
      console.log('User document does not exist, creating default document');
      // Create user document with default values if it doesn't exist
      const now = new Date();
      await setDoc(userDocRef, {
        aiCredits: 3,
        textCredits: 3,
        isPremium: false,
        lastCreditReset: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp()
      });
      return {
        remaining: 3,
        textCredits: 3,
        isPremium: false,
        lastCreditReset: now
      };
    }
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
 * Set or update a user's premium status
 * @param {string} userId - The user's ID
 * @param {boolean} isPremium - Whether the user should have premium status
 * @param {number} aiCredits - Optional: AI credits to set (defaults to 30 for premium, unchanged for non-premium)
 * @returns {Promise<boolean>} Success status
 */
export async function updateUserPremiumStatus(userId, isPremium, aiCredits = null) {
  try {
    const userDocRef = doc(db, USERS_COLLECTION, userId);
    const userDoc = await getDoc(userDocRef);
    
    // Prepare update data
    const updateData = {
      isPremium: isPremium,
      updatedAt: serverTimestamp()
    };
    
    // Standard limits x 10 for premium users
    if (isPremium) {
      // For premium users, set to 30 credits (standard 3 x 10) by default
      updateData.aiCredits = aiCredits !== null ? aiCredits : 30;
      updateData.textCredits = 30; // Standard 3 x 10
      // Reset the credit reset date when upgrading to premium
      updateData.lastCreditReset = serverTimestamp();
    } else if (aiCredits !== null) {
      // For non-premium with specified credits
      updateData.aiCredits = aiCredits;
    } else if (userDoc.exists()) {
      // When downgrading from premium to standard, set standard credits
      // but only if not explicitly specified
      updateData.aiCredits = 3;
      updateData.textCredits = 3;
      // Reset the credit reset date when downgrading from premium
      updateData.lastCreditReset = serverTimestamp();
    }
    
    // If user document exists, update it
    if (userDoc.exists()) {
      await updateDoc(userDocRef, updateData);
    } else {
      // If user document doesn't exist, create it with default values
      updateData.createdAt = serverTimestamp();
      if (aiCredits === null && !isPremium) {
        updateData.aiCredits = 3; // Standard credits for non-premium
      }
      if (!updateData.hasOwnProperty('textCredits')) {
        updateData.textCredits = isPremium ? 30 : 3;
      }
      updateData.lastCreditReset = serverTimestamp(); // Initialize credit reset date
      await setDoc(userDocRef, updateData);
    }
    
    console.log(`Updated user ${userId} premium status to ${isPremium}`);
    return true;
  } catch (error) {
    console.error('Error updating user premium status:', error);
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
