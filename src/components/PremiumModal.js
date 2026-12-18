import React, { useState } from 'react';
import { useTranslation } from '../contexts/TranslationContext';

/**
 * Modal component for premium upgrade and credit purchase
 * Shows premium features and provides call-to-action buttons
 */
const PremiumModal = ({ onClose, limitType }) => {
  const { t } = useTranslation();
  const [showThankYou, setShowThankYou] = useState(false);
  // purchaseType removed as it was unused

  // Track clicks for analytics purposes
  const handlePurchaseClick = (type) => {
    console.log(`Premium purchase click: ${type}`);
    setShowThankYou(true);
    
    // In a real implementation, this would redirect to payment processing
    // For now, we're just tracking the click
  };

  if (showThankYou) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg p-6 w-full max-w-md">
          <h2 className="text-2xl font-bold mb-4 text-center text-polynesian_blue-700">
            {t('premium.thankYou', { defaultValue: 'Thank you for your interest in Premium!' })}
          </h2>
          
          <p className="mb-6 text-center">
            {t('premium.demoMessage', { defaultValue: 'This is a demo. In the full version, this would process payment.' })}
          </p>
          
          <div className="flex justify-center">
            <button
              onClick={onClose}
              className="bg-polynesian_blue-600 text-white py-2 px-6 rounded-lg hover:bg-polynesian_blue-700 transition-colors"
            >
              {t('app.close', { defaultValue: 'Close' })}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Get the appropriate limit message based on the limit type
  const getLimitMessage = () => {
    switch (limitType) {
      case 'wordSelection':
        return t('premium.limitReached.wordSelection', { 
          defaultValue: "You've reached the maximum word selection limit (30 words) for free accounts."
        });
      case 'aiCredits':
        return t('premium.limitReached.aiCredits', { 
          defaultValue: "You've used all your AI generation credits. Standard users get 3 credits per month."
        });
      case 'promptLength':
        return t('premium.limitReached.promptLength', { 
          defaultValue: "Your prompt exceeds the maximum length (20 words) for free accounts."
        });
      case 'setUsage':
        return t('premium.limitReached.setUsage', { 
          defaultValue: "Free accounts can only use AI generation once per set."
        });
      case 'textCredits':
        return t('premium.limitReached.textCredits', { 
          defaultValue: "You've used all your 'Add from Text' credits. Standard users get 3 credits per month."
        });
      case 'textSetUsage':
        return t('premium.limitReached.textSetUsage', { 
          defaultValue: "Free accounts can only use 'Add from Text' once per set."
        });
      default:
        return '';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
        <h2 className="text-2xl font-bold mb-2 text-polynesian_blue-700">
          {t('premium.title', { defaultValue: 'Upgrade to Premium' })}
        </h2>
        
        {limitType && limitType !== 'upgrade' && (
          <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <h3 className="font-bold text-amber-700 mb-1">{t('premium.limitReached.title', { defaultValue: 'Limit Reached' })}</h3>
            <p>{getLimitMessage()}</p>
          </div>
        )}
        
        <p className="mb-4">
          {t('premium.description', { defaultValue: 'Get more features and higher limits with Premium membership' })}
        </p>
        
        <div className="mb-6 p-4 bg-polynesian_blue-50 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-lg">{t('premium.monthlyPrice', { defaultValue: '€4,99/month' })}</h3>
          </div>
          
          <ul className="space-y-2 mb-4">
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.aiCredits', { defaultValue: 'Generate perfect flashcards with AI in seconds (30 uses per month)' })}
            </li>
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.textCredits', { defaultValue: 'Create cards from your own texts 30 times per month (10x standard)' })}
            </li>
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.shuffleCards', { defaultValue: 'Shuffle cards during practice to improve memory retention' })}
            </li>
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.swapLanguages', { defaultValue: 'Swap languages to practice translation in both directions' })}
            </li>
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.creditReset', { defaultValue: 'All credits reset monthly - use them or lose them!' })}
            </li>
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.wordSelection', { defaultValue: 'Extract up to 300 words from a single text (10x more)' })}
            </li>
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.promptLength', { defaultValue: 'Create complex AI prompts up to 50 words for better results' })}
            </li>
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.multipleGenerations', { defaultValue: 'Use AI multiple times on the same set for perfect results' })}
            </li>
            <li className="flex items-start">
              <svg className="h-5 w-5 text-green-500 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
              {t('premium.features.prioritySupport', { defaultValue: 'Get priority support when you need help' })}
            </li>
          </ul>
          
          <button
            onClick={() => handlePurchaseClick('premium')}
            className="w-full bg-polynesian_blue-600 text-white py-3 px-4 rounded-lg hover:bg-polynesian_blue-700 transition-colors mb-4"
          >
            {t('premium.subscribe', { defaultValue: 'Subscribe Now' })}
          </button>
        </div>
        
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-800 transition-colors"
          >
            {t('premium.notNow', { defaultValue: 'Not Now' })}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PremiumModal;
