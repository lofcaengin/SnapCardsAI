import React, { useState, useRef, useEffect } from 'react';
import PracticeOptions from './PracticeOptions';

/**
 * Component for rendering the action buttons in the SetView
 */
const SetActionButtons = ({ 
  onStartPractice, 
  onAddCard, 
  onShowProgress, 
  onShowAIGenerate, 
  onShowTextSelector,
  onOpenPremiumModal,
  aiCredits,
  wordSelectionLimit,
  t 
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="mb-4 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
      {/* Practice Options Dropdown */}
      <PracticeOptions 
        onStartPractice={onStartPractice}
        t={t}
        className="w-full md:w-auto"
        aiCredits={aiCredits}
        onOpenPremiumModal={onOpenPremiumModal}
      />
      
      {/* Add Card Dropdown for Mobile */}
      <div className="relative" ref={dropdownRef}>
        {/* Desktop: Show all buttons separately */}
        <div className="hidden md:flex md:gap-3">
          {/* Add Card Button */}
          <button
            onClick={onAddCard}
            className="flex min-h-11 items-center gap-2 bg-transparent px-0 text-[15px] font-semibold text-accent"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>{t('cards.addCard')}</span>
          </button>
          
          {/* Generate with AI Button */}
          <button
            onClick={onShowAIGenerate}
            className="flex min-h-11 items-center gap-2 bg-transparent px-0 text-[15px] font-semibold text-accent"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span>{t('aiGenerate.buttonText', { defaultValue: 'Generate with AI' })}</span>
            <span className="ml-1 text-sm font-medium">
              {`(${aiCredits?.isPremium ? aiCredits?.remaining || 30 : aiCredits?.remaining || 0})`}
            </span>
          </button>
          
          {/* Add from Text Button */}
          <button
            onClick={onShowTextSelector}
            className="flex min-h-11 items-center gap-2 bg-transparent px-0 text-[15px] font-semibold text-accent"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>{t('sets.addFromText')}</span>
            <span className="ml-1 text-sm font-medium">
              {`(${aiCredits?.isPremium ? aiCredits?.textCredits || 30 : aiCredits?.textCredits || 0})`}
            </span>
          </button>
        </div>
        
        {/* Mobile: Show dropdown */}
        <div className="md:hidden">
          {/* Dropdown Toggle Button */}
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex min-h-11 items-center gap-2 bg-transparent px-0 text-[15px] font-semibold text-accent"
            aria-expanded={dropdownOpen}
            aria-haspopup="true"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>{t('cards.addCard')}</span>
            <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute left-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
              <div className="py-1" role="menu" aria-orientation="vertical">
                {/* Manual Add Option */}
                <button
                  onClick={() => {
                    onAddCard();
                    setDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                  role="menuitem"
                >
                  <div className="w-2 h-2 rounded-full bg-moonstone"></div>
                  <span>{t('cards.manual', { defaultValue: 'Manual' })}</span>
                </button>
                
                {/* Generate with AI Option */}
                <button
                  onClick={() => {
                    onShowAIGenerate();
                    setDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                  role="menuitem"
                >
                  <div className="w-2 h-2 rounded-full bg-purple-600"></div>
                  <span>{t('aiGenerate.buttonText', { defaultValue: 'Generate with AI' })}</span>
                  <span className="ml-1 text-xs font-medium">
                    {`(${aiCredits?.isPremium ? aiCredits?.remaining || 30 : aiCredits?.remaining || 0})`}
                  </span>
                </button>
                
                {/* Add from Text Option */}
                <button
                  onClick={() => {
                    onShowTextSelector();
                    setDropdownOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center space-x-2"
                  role="menuitem"
                >
                  <div className="w-2 h-2 rounded-full bg-tekhelet"></div>
                  <span>{t('sets.addFromText')}</span>
                  <span className="ml-1 text-xs font-medium">
                    {`(${aiCredits?.isPremium ? aiCredits?.textCredits || 30 : aiCredits?.textCredits || 0})`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Progress Button - Icon only on mobile */}
      <button
        onClick={onShowProgress}
        className="flex min-h-11 items-center gap-2 bg-transparent px-0 text-[15px] font-semibold text-accent"
        title={t('progress.title', { defaultValue: 'Progress' })}
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="hidden md:inline">{t('progress.title', { defaultValue: 'Progress' })}</span>
      </button>
    </div>
  );
};

export default SetActionButtons;
