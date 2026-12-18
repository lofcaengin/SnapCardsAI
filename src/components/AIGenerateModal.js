import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../contexts/TranslationContext';
import { addCardToSet, updateUserAICredits, getUserAICredits, getSetAIUsage, updateSetAIUsage } from '../services/firebaseService';
import PremiumModal from './PremiumModal';

const PLACEHOLDER_PROMPTS = [
  'Generate cards for body parts',
  'Generate cards for kitchen utensils',
  'Generate cards for auto parts',
  'Generate cards for office supplies',
  'Generate cards for travel phrases',
  'Generate cards for weather terms',
  'Generate cards for food and drinks',
  'Generate cards for emotions',
  'Generate cards for animals',
  'Generate cards for professions'
];

export default function AIGenerateModal({ setId, targetLanguage, onClose, onCardsGenerated }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [remainingCredits, setRemainingCredits] = useState(3);
  const [setAlreadyUsed, setSetAlreadyUsed] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [premiumLimitType, setPremiumLimitType] = useState(null);
  const [isPremium] = useState(false); // In a real implementation, this would come from user data
  
  // Rotate placeholder text every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prevIndex) => (prevIndex + 1) % PLACEHOLDER_PROMPTS.length);
    }, 3000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Check user's remaining AI credits and if this set already used AI generation
  useEffect(() => {
    const checkCredits = async () => {
      if (currentUser && setId) {
        try {
          // Get user's remaining AI credits
          const creditsData = await getUserAICredits(currentUser.uid);
          console.log('Credits data received:', creditsData);
          
          // Ensure we're using a number for credits
          const credits = typeof creditsData?.remaining === 'number' ? creditsData.remaining : 3;
          console.log('Setting remaining credits to:', credits);
          setRemainingCredits(credits);
          
          // Check if this set already used AI generation
          const setUsage = await getSetAIUsage(setId);
          console.log('Set usage data:', setUsage);
          setSetAlreadyUsed(setUsage?.used || false);
        } catch (error) {
          console.error('Error checking AI credits:', error);
          setRemainingCredits(3); // Default on error
        }
      }
    };
    
    checkCredits();
  }, [currentUser, setId]);
  
  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError(t('aiGenerate.emptyPromptError', { defaultValue: 'Please enter a prompt' }));
      return;
    }
    
    // Check word count limit (20 words for free, 50 for premium)
    const promptLengthLimit = isPremium ? 50 : 20;
    const wordCount = prompt.trim().split(/\s+/).length;
    if (wordCount > promptLengthLimit) {
      setError(t('aiGenerate.wordLimitError', { 
        defaultValue: 'Prompt is too long. Please limit to 20 words (current: {count})',
        count: wordCount
      }));
      
      if (!isPremium && wordCount > 20) {
        setPremiumLimitType('promptLength');
        setShowPremiumModal(true);
      }
      return;
    }
    
    // Check if user has enough credits
    if (remainingCredits <= 0 && !isPremium) {
      setError(t('aiGenerate.noCreditsError', { defaultValue: 'No AI credits remaining' }));
      setPremiumLimitType('credits');
      setShowPremiumModal(true);
      return;
    }
    
    // Check if this set has already used AI generation (only for free users)
    // Note: Even if they delete sets that were created with AI, no new credits are added
    if (!isPremium && setAlreadyUsed) {
      setError(t('aiGenerate.setAlreadyUsed', { defaultValue: 'You have already used AI generation for this set' }));
      setPremiumLimitType('setUsage');
      setShowPremiumModal(true);
      return;
    }
    
    try {
      setIsGenerating(true);
      setError('');
      
      console.log('Starting flashcard generation with OpenAI...');
      
      // Call the OpenAI API to generate flashcards
      // Import the generateFlashcards function from openaiService
      const { generateFlashcards } = await import('../services/openaiService');
      
      // Generate cards with OpenAI
      const generatedCards = await generateFlashcards(prompt, targetLanguage);
      
      console.log(`Received ${generatedCards?.length || 0} cards from OpenAI`);
      
      if (!generatedCards || generatedCards.length === 0) {
        throw new Error('Failed to generate flashcards');
      }
      
      // First, deduct credits before adding cards to ensure credits are deducted even if card addition fails
      if (!isPremium) {
        // Make sure remainingCredits is a number
        const currentCredits = typeof remainingCredits === 'number' ? remainingCredits : 0;
        console.log(`Deducting AI credit. Current: ${currentCredits}, New: ${currentCredits - 1}`);
        const newCredits = Math.max(0, currentCredits - 1); // Prevent negative credits
        
        try {
          // Update credits in database first - use negative value to deduct
          console.log('Calling updateUserAICredits with:', currentUser.uid, -1);
          const updateResult = await updateUserAICredits(currentUser.uid, -1);
          console.log('Update result:', updateResult);
          
          // Then update local state
          console.log('Setting remaining credits to:', newCredits);
          setRemainingCredits(newCredits);
        } catch (creditError) {
          console.error('Error updating AI credits:', creditError);
          // Continue with card generation even if credit update fails
        }
      }
      
      // Mark this set as having used AI generation
      await updateSetAIUsage(setId, true);
      
      // Add the generated cards to the set
      console.log(`Adding ${generatedCards.length} cards to set ${setId}...`);
      const addedCards = [];
      for (const cardData of generatedCards) {
        try {
          const newCard = await addCardToSet(setId, currentUser.uid, cardData);
          addedCards.push(newCard);
        } catch (cardError) {
          console.error('Error adding card:', cardError);
          // Continue with other cards even if one fails
        }
      }
      
      console.log(`Successfully added ${addedCards.length} cards to the database`);
      
      if (addedCards.length === 0) {
        throw new Error('Failed to add any cards to the set');
      }
      
      // Notify parent component with the added cards
      // This will trigger the UI refresh
      onCardsGenerated(addedCards);
      
      // Close the modal after everything is done
      onClose();
      
    } catch (error) {
      console.error('Error generating cards:', error);
      setError(t('aiGenerate.generationError', { defaultValue: 'Error generating cards' }));
    } finally {
      setIsGenerating(false);
    }
  };
  
  // through the generateFlashcards function in openaiService.js
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-polynesian_blue">
            {t('aiGenerate.title', { defaultValue: 'Generate Cards with AI' })}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {/* Remaining Generations */}
        <div className="mb-4">
          <div className="flex items-center">
            <p className="text-sm text-gray-600">
              {`AI generation credits remaining: ${typeof remainingCredits === 'number' ? remainingCredits : 0}`}
            </p>
          </div>
          {setAlreadyUsed && (
            <p className="text-sm text-amber-600 mt-1">
              {t('aiGenerate.setAlreadyUsed', { 
                defaultValue: 'You have already used AI generation for this set'
              })}
            </p>
          )}
        </div>
        
        {/* Prompt Input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('aiGenerate.promptLabel', { defaultValue: 'What would you like to generate?' })}
          </label>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={PLACEHOLDER_PROMPTS[placeholderIndex]}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-polynesian_blue focus:border-polynesian_blue"
            disabled={isGenerating || remainingCredits <= 0 || setAlreadyUsed}
          />
          <p className="mt-1 text-xs text-gray-500">
            {t('aiGenerate.promptHelp', { defaultValue: "For example: 'body parts', 'kitchen utensils', 'travel phrases'" })}
          </p>
        </div>
        
        {/* Error Message */}
        {error && (
          <div className="mb-4 p-2 bg-red-50 text-red-700 rounded-md text-sm">
            {error}
          </div>
        )}
        
        {/* Action Buttons */}
        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            {t('app.cancel', { defaultValue: 'Cancel' })}
          </button>
          <button
            onClick={handleGenerate}
            disabled={isGenerating || remainingCredits <= 0 || setAlreadyUsed}
            className={`px-4 py-2 text-white rounded-md ${
              isGenerating || remainingCredits <= 0 || setAlreadyUsed
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-polynesian_blue hover:bg-polynesian_blue-600'
            }`}
          >
            {isGenerating ? 
              t('aiGenerate.generating', { defaultValue: 'Generating...' }) : 
              t('aiGenerate.generate', { defaultValue: 'Generate' })
            }
          </button>
        </div>
      </div>
      
      {/* Premium Modal */}
      {showPremiumModal && (
        <PremiumModal 
          onClose={() => setShowPremiumModal(false)} 
          limitType={premiumLimitType} 
        />
      )}
    </div>
  );
}
