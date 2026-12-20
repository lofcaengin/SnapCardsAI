import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../contexts/TranslationContext';
import { addCardToSet, getUserAICredits, getSetAIUsage } from '../services/firebaseService';
import PremiumModal from './PremiumModal';
import {
  ModalHeader,
  errorText,
  field,
  fieldLabel,
  meta,
  modalBackdrop,
  modalFooter,
  modalPanel,
  notice,
  primaryButton,
  secondaryButton,
} from './ModalParts';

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
      
      // The function checks the credit and the per-set limit, then calls the model.
      const generatedCards = await generateFlashcards(prompt, targetLanguage, setId);
      
      console.log(`Received ${generatedCards?.length || 0} cards from OpenAI`);
      
      if (!generatedCards || generatedCards.length === 0) {
        throw new Error('Failed to generate flashcards');
      }
      
      if (!isPremium) setRemainingCredits((current) => Math.max(0, (typeof current === 'number' ? current : 0) - 1));
      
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
    <div className={modalBackdrop}>
      <div className={`${modalPanel} max-w-md`}>
        <ModalHeader
          title={t('aiGenerate.title', { defaultValue: 'Generate Cards with AI' })}
          onClose={onClose}
          className="mb-2"
        />

        {/* Remaining Generations */}
        <div className="mb-6">
          <p className={meta}>
            {`AI generation credits remaining: ${typeof remainingCredits === 'number' ? remainingCredits : 0}`}
          </p>
          {setAlreadyUsed && (
            <p className={`${notice} mt-3`}>
              {t('aiGenerate.setAlreadyUsed', { 
                defaultValue: 'You have already used AI generation for this set'
              })}
            </p>
          )}
        </div>
        
        {/* Prompt Input */}
        <div>
          <label htmlFor="aiPrompt" className={fieldLabel}>
            {t('aiGenerate.promptLabel', { defaultValue: 'What would you like to generate?' })}
          </label>
          <input
            id="aiPrompt"
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={PLACEHOLDER_PROMPTS[placeholderIndex]}
            className={field}
            disabled={isGenerating || remainingCredits <= 0 || setAlreadyUsed}
          />
          <p className={`${meta} mt-1`}>
            {t('aiGenerate.promptHelp', { defaultValue: "For example: 'body parts', 'kitchen utensils', 'travel phrases'" })}
          </p>
        </div>
        
        {/* Error Message */}
        {error && (
          <p className={`${errorText} mt-4`} role="alert">
            {error}
          </p>
        )}
        
        {/* Action Buttons */}
        <div className={modalFooter}>
          <button type="button" onClick={onClose} className={secondaryButton}>
            {t('app.cancel', { defaultValue: 'Cancel' })}
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || remainingCredits <= 0 || setAlreadyUsed}
            className={primaryButton}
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
