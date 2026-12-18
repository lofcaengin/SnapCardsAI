import React, { useState, useRef, useEffect } from 'react';

/**
 * Practice options dropdown component
 * Provides options for customizing flashcard practice experience
 */
const PracticeOptions = ({ 
  onStartPractice, 
  t,
  className = "",
  aiCredits = {},
  onOpenPremiumModal
}) => {
  // Debug log when component mounts
  console.log('PracticeOptions rendered with props:', { 
    hasStartPractice: !!onStartPractice, 
    hasTranslation: !!t, 
    isPremium: aiCredits?.isPremium,
    hasOpenPremiumModal: !!onOpenPremiumModal 
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  
  // Practice options state
  const [shuffleCards, setShuffleCards] = useState(false);
  const [swapLanguages, setSwapLanguages] = useState(false);
  const [practiceAll, setPracticeAll] = useState(false);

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

  // Start practice with selected options
  const handleStartPractice = () => {
    onStartPractice({
      practiceAll,
      // Only apply options if user is premium
      shuffleCards: aiCredits?.isPremium ? shuffleCards : false,
      swapLanguages: aiCredits?.isPremium ? swapLanguages : false
    });
    setDropdownOpen(false);
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Practice Button */}
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 font-semibold text-on-accent active:bg-accent-pressed md:w-auto"
        title={t('practice.startPractice')}
        aria-expanded={dropdownOpen}
        aria-haspopup="true"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>
          {/* Show "Practice" on mobile, full text on desktop */}
          <span className="md:hidden">{t('practice.practice', { defaultValue: 'Practice' })}</span>
          <span className="hidden md:inline">{t('practice.startPractice', { defaultValue: 'Practice Cards' })}</span>
        </span>
        <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {/* Practice Options Dropdown */}
      {dropdownOpen && (
        <div className="absolute left-0 mt-2 w-64 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-10">
          <div className="py-3 px-4" role="menu" aria-orientation="vertical">
            <h3 className="text-sm font-medium text-gray-700 mb-3 border-b pb-2">
              {t('practice.options', { defaultValue: 'Practice Options' })}
            </h3>

            <div className="border-b pb-2 mb-1">
              <div className="flex items-center justify-between py-2">
                <label htmlFor="practice-all-toggle" className="text-sm text-gray-700 cursor-pointer">
                  {t('practice.practiceAll', { defaultValue: 'Practice all' })}
                </label>
                <div className="relative inline-block w-10 align-middle select-none">
                  <input
                    type="checkbox"
                    id="practice-all-toggle"
                    name="practice-all-toggle"
                    className="opacity-0 absolute h-0 w-0"
                    checked={practiceAll}
                    onChange={() => setPracticeAll(!practiceAll)}
                  />
                  <label
                    htmlFor="practice-all-toggle"
                    className={`block overflow-hidden h-6 rounded-full cursor-pointer transition-colors duration-200 ease-in-out ${practiceAll ? 'bg-polynesian_blue' : 'bg-gray-300'}`}
                  >
                    <span
                      className={`block h-6 w-6 rounded-full bg-white shadow transform transition-transform duration-200 ease-in-out ${practiceAll ? 'translate-x-4' : 'translate-x-0'}`}
                    ></span>
                  </label>
                </div>
              </div>
              <p className="pb-2 text-xs text-gray-500">
                {t('practice.practiceAllHelp', { defaultValue: 'Cards that are not due keep their date.' })}
              </p>
            </div>

            {/* Shuffle Cards Toggle */}
            <div className="flex items-center justify-between py-2">
              <label 
                htmlFor="shuffle-toggle" 
                className="text-sm text-gray-700 flex items-center cursor-pointer"
                onClick={(e) => {
                  // Prevent event bubbling
                  e.stopPropagation();
                  console.log('Shuffle label clicked, isPremium:', aiCredits?.isPremium);
                  console.log('onOpenPremiumModal exists:', !!onOpenPremiumModal);
                  if (!aiCredits?.isPremium && onOpenPremiumModal) {
                    console.log('Opening premium modal from shuffle label');
                    onOpenPremiumModal();
                  }
                }}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>
                  {t('practice.shuffleCards', { defaultValue: 'Shuffle Cards' })}
                  {!aiCredits?.isPremium && (
                    <span className="ml-1 text-xs text-purple-600 font-medium">
                      ({t('common.premiumFeature', { defaultValue: 'Premium' })})
                    </span>
                  )}
                </span>
              </label>
              <div 
                className="relative inline-block w-10 align-middle select-none"
                onClick={() => !aiCredits?.isPremium && onOpenPremiumModal && onOpenPremiumModal()}
              >
                <input 
                  type="checkbox" 
                  id="shuffle-toggle" 
                  name="shuffle-toggle" 
                  className="opacity-0 absolute h-0 w-0"
                  checked={shuffleCards}
                  onChange={(e) => {
                    console.log('Shuffle toggle changed, isPremium:', aiCredits?.isPremium);
                    if (aiCredits?.isPremium) {
                      setShuffleCards(!shuffleCards);
                    } else if (onOpenPremiumModal) {
                      console.log('Opening premium modal from shuffle toggle change');
                      onOpenPremiumModal();
                    }
                  }}
                  disabled={!aiCredits?.isPremium}
                />
                <label 
                  htmlFor="shuffle-toggle" 
                  className={`block overflow-hidden h-6 rounded-full cursor-pointer transition-colors duration-200 ease-in-out ${shuffleCards && aiCredits?.isPremium ? 'bg-polynesian_blue' : 'bg-gray-300'}`}
                >
                  <span 
                    className={`block h-6 w-6 rounded-full bg-white shadow transform transition-transform duration-200 ease-in-out ${shuffleCards && aiCredits?.isPremium ? 'translate-x-4' : 'translate-x-0'}`}
                  ></span>
                </label>
              </div>
            </div>
            
            {/* Swap Languages Toggle */}
            <div className="flex items-center justify-between py-2">
              <label 
                htmlFor="swap-toggle" 
                className="text-sm text-gray-700 flex items-center cursor-pointer"
                onClick={() => !aiCredits?.isPremium && onOpenPremiumModal && onOpenPremiumModal()}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                </svg>
                <span>
                  {t('practice.swapLanguages', { defaultValue: 'Swap Languages' })}
                  {!aiCredits?.isPremium && (
                    <span className="ml-1 text-xs text-purple-600 font-medium">
                      ({t('common.premiumFeature', { defaultValue: 'Premium' })})
                    </span>
                  )}
                </span>
              </label>
              <div 
                className="relative inline-block w-10 align-middle select-none"
                onClick={() => !aiCredits?.isPremium && onOpenPremiumModal && onOpenPremiumModal()}
              >
                <input 
                  type="checkbox" 
                  id="swap-toggle" 
                  name="swap-toggle" 
                  className="opacity-0 absolute h-0 w-0"
                  checked={swapLanguages}
                  onChange={() => aiCredits?.isPremium ? setSwapLanguages(!swapLanguages) : onOpenPremiumModal && onOpenPremiumModal()}
                  disabled={!aiCredits?.isPremium}
                />
                <label 
                  htmlFor="swap-toggle" 
                  className={`block overflow-hidden h-6 rounded-full cursor-pointer transition-colors duration-200 ease-in-out ${swapLanguages && aiCredits?.isPremium ? 'bg-polynesian_blue' : 'bg-gray-300'}`}
                >
                  <span 
                    className={`block h-6 w-6 rounded-full bg-white shadow transform transition-transform duration-200 ease-in-out ${swapLanguages && aiCredits?.isPremium ? 'translate-x-4' : 'translate-x-0'}`}
                  ></span>
                </label>
              </div>
            </div>
            
            {/* Premium upgrade message if not premium */}
            {!aiCredits?.isPremium && (
              <div 
                className="mt-2 p-2 bg-purple-50 text-xs text-purple-700 rounded-md cursor-pointer hover:bg-purple-100 transition-colors"
                onClick={(e) => {
                  // Prevent event bubbling
                  e.stopPropagation();
                  console.log('Premium message clicked');
                  console.log('onOpenPremiumModal exists:', !!onOpenPremiumModal);
                  if (onOpenPremiumModal) {
                    console.log('Opening premium modal from premium message');
                    onOpenPremiumModal();
                  } else {
                    console.log('onOpenPremiumModal is not defined');
                  }
                }}
              >
                <p className="flex items-center">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  {t('premium.upgradeForFeatures', { defaultValue: 'Upgrade to Premium to unlock these practice features' })}
                </p>
              </div>
            )}
            
            {/* Start Practice Button */}
            <button
              onClick={handleStartPractice}
              className="mt-3 min-h-12 w-full rounded-full bg-accent px-4 font-semibold text-on-accent active:bg-accent-pressed"
            >
              {t('practice.startWithOptions', { defaultValue: 'Start Practice' })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PracticeOptions;
