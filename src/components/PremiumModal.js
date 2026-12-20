import React, { useState } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import {
  modalBackdrop,
  modalPanel,
  modalTitle,
  notice,
  primaryButton,
  textButton,
} from './ModalParts';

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
      <div className={modalBackdrop}>
        <div className={`${modalPanel} max-w-md text-center`}>
          <h2 className={`${modalTitle} mb-2`}>
            {t('premium.thankYou', { defaultValue: 'Thank you for your interest in Premium!' })}
          </h2>
          
          <p className="mb-6 text-[15px] leading-[22px] text-muted">
            {t('premium.demoMessage', { defaultValue: 'This is a demo. In the full version, this would process payment.' })}
          </p>
          
          <button type="button" onClick={onClose} className={`${primaryButton} w-full sm:w-auto`}>
            {t('app.close', { defaultValue: 'Close' })}
          </button>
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

  const features = [
    t('premium.features.aiCredits', { defaultValue: 'Generate perfect flashcards with AI in seconds (30 uses per month)' }),
    t('premium.features.textCredits', { defaultValue: 'Create cards from your own texts 30 times per month (10x standard)' }),
    t('premium.features.shuffleCards', { defaultValue: 'Shuffle cards during practice to improve memory retention' }),
    t('premium.features.swapLanguages', { defaultValue: 'Swap languages to practice translation in both directions' }),
    t('premium.features.creditReset', { defaultValue: 'All credits reset monthly - use them or lose them!' }),
    t('premium.features.wordSelection', { defaultValue: 'Extract up to 300 words from a single text (10x more)' }),
    t('premium.features.promptLength', { defaultValue: 'Create complex AI prompts up to 50 words for better results' }),
    t('premium.features.multipleGenerations', { defaultValue: 'Use AI multiple times on the same set for perfect results' }),
    t('premium.features.prioritySupport', { defaultValue: 'Get priority support when you need help' }),
  ];

  return (
    <div className={modalBackdrop}>
      <div className={`${modalPanel} max-w-md`}>
        <h2 className={`${modalTitle} mb-1`}>
          {t('premium.title', { defaultValue: 'Upgrade to Premium' })}
        </h2>
        <p className="mb-4 text-[15px] leading-[22px] text-muted">
          {t('premium.description', { defaultValue: 'Get more features and higher limits with Premium membership' })}
        </p>
        
        {limitType && limitType !== 'upgrade' && (
          <div className={`${notice} mb-4`}>
            <h3 className="mb-1 font-semibold">{t('premium.limitReached.title', { defaultValue: 'Limit Reached' })}</h3>
            <p className="text-muted">{getLimitMessage()}</p>
          </div>
        )}
        
        <div className="rounded-card border border-line bg-page p-4">
          <h3 className="mb-3 font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">
            {t('premium.monthlyPrice', { defaultValue: '€4,99/month' })}
          </h3>
          
          <ul className="mb-4 space-y-2">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-[15px] leading-[22px] text-ink">
                <svg className="mt-0.5 h-5 w-5 shrink-0 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
                </svg>
                {feature}
              </li>
            ))}
          </ul>
          
          <button
            type="button"
            onClick={() => handlePurchaseClick('premium')}
            className={`${primaryButton} w-full`}
          >
            {t('premium.subscribe', { defaultValue: 'Subscribe Now' })}
          </button>
        </div>
        
        <div className="mt-2 flex justify-center">
          <button type="button" onClick={onClose} className={textButton}>
            {t('premium.notNow', { defaultValue: 'Not Now' })}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PremiumModal;
