import React, { useState } from 'react';
import { updateUserPremiumStatus } from '../services/firebaseService';

/**
 * Admin component to manage premium status for test users
 * This component is secured to only be accessible by admin users
 */
const AdminPremiumManager = ({ onClose }) => {
  const [userId, setUserId] = useState('');
  const [isPremium, setIsPremium] = useState(true);
  const [aiCredits, setAiCredits] = useState('15');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId) return;

    setIsLoading(true);
    setResult(null);

    try {
      // Convert aiCredits to number or null if empty
      const credits = aiCredits.trim() ? parseInt(aiCredits, 10) : null;
      
      const success = await updateUserPremiumStatus(userId, isPremium, credits);
      
      setResult({
        success,
        message: success 
          ? `Successfully ${isPremium ? 'granted' : 'revoked'} premium status for user ${userId}` 
          : `Failed to update premium status for user ${userId}`
      });
    } catch (error) {
      console.error('Error updating premium status:', error);
      setResult({
        success: false,
        message: `Error: ${error.message}`
      });
    } finally {
      setIsLoading(false);
    }
  };

  // This component is now controlled by the BackofficeLink

  return (
    <div className="fixed top-16 right-4 bg-white p-4 shadow-lg rounded-lg border border-gray-300 max-w-md z-50">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Premium Status Manager</h3>
        <button 
          onClick={onClose}
          className="text-gray-500 hover:text-gray-700"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">User ID</label>
          <input
            type="text"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Enter user ID"
            required
          />
          <p className="mt-1 text-xs text-gray-500">
            Find this in Firebase Authentication or from the console when a user logs in
          </p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700">Premium Status</label>
          <select
            value={isPremium.toString()}
            onChange={(e) => setIsPremium(e.target.value === 'true')}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="true">Premium</option>
            <option value="false">Standard (Free)</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700">AI Credits</label>
          <input
            type="number"
            value={aiCredits}
            onChange={(e) => setAiCredits(e.target.value)}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Leave empty to use defaults"
          />
          <p className="mt-1 text-xs text-gray-500">
            Default: 15 for Premium, 3 for Standard. Leave empty to use defaults.
          </p>
        </div>
        
        <div>
          <button
            type="submit"
            disabled={isLoading || !userId}
            className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${
              isLoading || !userId
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500'
            }`}
          >
            {isLoading ? 'Processing...' : 'Update Premium Status'}
          </button>
        </div>
      </form>
      
      {result && (
        <div className={`mt-4 p-3 rounded-md ${result.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {result.message}
        </div>
      )}
      
      <div className="mt-4 text-xs text-gray-500">
        <p><strong>Note:</strong> This admin tool is only accessible to authorized administrators.</p>
      </div>
    </div>
  );
};

export default AdminPremiumManager;
