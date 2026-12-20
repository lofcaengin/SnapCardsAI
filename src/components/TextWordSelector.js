import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import PremiumModal from './PremiumModal';
import HelpModal from './HelpModal';
import {
  ModalHeader,
  field,
  fieldLabel,
  modalActions,
  modalBackdrop,
  primaryButton,
  secondaryButton,
} from './ModalParts';
import { detectSentences } from '../utils/textUtils';

export default function TextWordSelector({ onClose, onSelectWords, targetLanguage, isPremium = false }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [selectedWords, setSelectedWords] = useState([]);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [tempMultiSelection, setTempMultiSelection] = useState([]);
  
  // Helper function to clean words - removes punctuation from beginning and end
  // Including German-style quotation marks
  const cleanWordText = useCallback((word) => {
    return word.trim()
      .replace(/^[.,!?;:"'()\[\]{}„"«»]+|[.,!?;:"'()\[\]{}„"«»]+$/g, '')
      .trim();
  }, []);
  
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Track command/ctrl key press for multi-select mode
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Meta' || e.key === 'Control') {
        setIsMultiSelectMode(true);
      }
    };
    
    const handleKeyUp = (e) => {
      if (e.key === 'Meta' || e.key === 'Control') {
        setIsMultiSelectMode(false);
        
        // If we have a temporary multi-selection, finalize it
        if (tempMultiSelection.length > 1) {
          // Check if we have common German separable verb prefixes
          const commonPrefixes = ['ab', 'an', 'auf', 'aus', 'bei', 'ein', 'mit', 'nach', 'vor', 'zu', 'zurück', 'zusammen', 'hin', 'her', 'weg', 'fort', 'fest', 'los', 'da'];
          
          // Sort words so that prefixes come first
          const sortedSelection = [...tempMultiSelection].sort((a, b) => {
            const aIsPrefix = commonPrefixes.some(prefix => a.word.toLowerCase() === prefix.toLowerCase());
            const bIsPrefix = commonPrefixes.some(prefix => b.word.toLowerCase() === prefix.toLowerCase());
            
            if (aIsPrefix && !bIsPrefix) return -1; // a is prefix, b is not, a comes first
            if (!aIsPrefix && bIsPrefix) return 1;  // b is prefix, a is not, b comes first
            return 0; // maintain original order if neither or both are prefixes
          });
          
          const combinedWord = sortedSelection.map(item => item.word).join('');
          const sentence = tempMultiSelection[0].sentence; // Use the sentence from the first word
          
          console.log('Creating combined word with sorted prefixes:', combinedWord);
          
          // Add the combined word to selections with a flag indicating it's a combined word
          handleAddCombinedWord(combinedWord, sentence, true);
          
          // Clear the temporary selection
          setTempMultiSelection([]);
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [tempMultiSelection]);
  
  // Function to add a combined word to selections
  function handleAddCombinedWord(combinedWord, sentence, isCombined = false) {
    console.log(`Adding combined word: ${combinedWord}`, isCombined ? '(combined from multiple words)' : '');
    const wordData = { 
      word: combinedWord, 
      sentence: sentence,
      isCombined: isCombined // Flag to indicate this was created by combining multiple words
    };
    
    setSelectedWords(prev => {
      const wordLimit = isPremium ? 300 : 30;
      if (prev.length >= wordLimit) {
        if (!isPremium && prev.length >= 30) {
          setShowPremiumModal(true);
        }
        return prev;
      }
      return [...prev, wordData];
    });
  }

  function handleTextChange(e) {
    setText(e.target.value);
    setSelectedWords([]); // Clear selections when text changes
    setTempMultiSelection([]); // Also clear multi-selections
  }

  function handleWordSelection(word, sentence) {
    // Clean and trim the word and sentence using our helper function
    const cleanWord = cleanWordText(word);
    const cleanSentence = sentence.trim();
    
    // Log word selection details
    console.log('Word selected:', {
      original: word,
      cleaned: cleanWord,
      charCodes: Array.from(cleanWord).map(c => c.charCodeAt(0)),
      containsInvalidChars: cleanWord.includes('\ufffd'),
      multiSelectMode: isMultiSelectMode
    });
    
    // If in multi-select mode, add to temporary selection
    if (isMultiSelectMode) {
      const wordData = { word: cleanWord, sentence: cleanSentence };
      
      setTempMultiSelection(prev => {
        // Check if this word is already in the temp selection
        const existingIndex = prev.findIndex(w => w.word === cleanWord);
        if (existingIndex >= 0) {
          // Remove it if already selected
          console.log('Removing word from multi-selection:', cleanWord);
          return prev.filter(w => w.word !== cleanWord);
        } else {
          // Add it to the temp selection
          console.log('Adding word to multi-selection:', cleanWord);
          return [...prev, wordData];
        }
      });
      
      return; // Don't add to regular selections yet
    }
    
    // Regular single-word selection logic
    console.log('Sentence context:', {
      original: sentence,
      cleaned: cleanSentence,
      length: cleanSentence.length,
      containsInvalidChars: cleanSentence.includes('\ufffd')
    });
    
    const wordData = { word: cleanWord, sentence: cleanSentence };
    
    setSelectedWords(prev => {
      const exists = prev.some(w => w.word === wordData.word && w.sentence === wordData.sentence);
      if (exists) {
        console.log('Removing word from selection:', wordData.word);
        return prev.filter(w => !(w.word === wordData.word && w.sentence === wordData.sentence));
      } else {
        // Check if we've already reached the word limit
        const wordLimit = isPremium ? 300 : 30;
        if (prev.length >= wordLimit) {
          console.log(`Word limit reached (${wordLimit} words maximum)`);
          if (!isPremium && prev.length >= 30) {
            setShowPremiumModal(true);
          }
          return prev; // Don't add more words
        }
        console.log('Adding word to selection:', wordData.word);
        return [...prev, wordData];
      }
    });
  }

  function isWordSelected(word, sentence) {
    // Apply the same cleaning logic using our helper function
    const cleanedWord = cleanWordText(word);
    const cleanedSentence = sentence.trim();
    return selectedWords.some(w => w.word === cleanedWord && w.sentence === cleanedSentence);
  }
  
  function isInMultiSelection(word) {
    const cleanedWord = cleanWordText(word);
    return tempMultiSelection.some(w => w.word === cleanedWord);
  }

  async function handleSubmit() {
    if (selectedWords.length === 0) return;
    
    setLoading(true);
    try {
      // Clean all selected words before submitting them
      const cleanedSelectedWords = selectedWords.map(wordData => ({
        word: cleanWordText(wordData.word),
        sentence: wordData.sentence
      }));
      
      // Process the cleaned selected words and get the result
      const result = await onSelectWords(cleanedSelectedWords);
      
      // If we have a successful result (at least one card added), close the modal automatically
      // The modal will remain open if there were errors and no cards were added
      if (result && result.success && result.cardsAdded > 0) {
        console.log(`TextWordSelector: ${result.cardsAdded} cards added successfully, closing modal automatically`);
        // Close the modal automatically after a short delay to allow the user to see the success message
        setTimeout(() => onClose(), 500);
      }
    } catch (error) {
      console.error('Error processing selected words:', error);
    } finally {
      setLoading(false);
    }
  }

  function renderTextWithSelection() {
    if (!text.trim()) return null;

    // Use the smart sentence detection algorithm instead of simple splitting
    const sentences = detectSentences(text);
    
    return sentences.map((sentence, sentenceIndex) => {
      const trimmedSentence = sentence.trim();
      if (!trimmedSentence) return null;

      const words = trimmedSentence.split(/\s+/);
      
      return (
        <div key={sentenceIndex} className="mb-3 rounded-control bg-page p-3 last:mb-0">
          <div className="flex flex-wrap gap-1">
            {words.map((word, wordIndex) => {
              // Use our helper function to clean the word
              const cleanWord = cleanWordText(word);
              const isSelected = isWordSelected(cleanWord, trimmedSentence);
              
              return (
                <button
                  key={`${sentenceIndex}-${wordIndex}`}
                  onClick={() => handleWordSelection(cleanWord, trimmedSentence)}
                  className={`rounded-lg px-2 py-1 text-base leading-[22px] transition-colors ${
                    isSelected
                      ? 'bg-mark text-white'
                      : isInMultiSelection(cleanWord)
                        ? 'bg-card text-mark ring-2 ring-inset ring-mark' // Words being combined
                        : isMultiSelectMode
                          ? 'text-ink hover:bg-mark-bg'
                          : 'text-ink hover:bg-track'
                  }`}
                  type="button"
                >
                  {word}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13px] leading-[18px] text-subtle">
            {t('textWordSelector.clickWordsToSelect')}
          </p>
        </div>
      );
    });
  }

  return (
    <div className={modalBackdrop}>
      <div className="flex max-h-[90vh] w-full max-w-[720px] flex-col overflow-hidden rounded-card border border-line bg-card">
        <div className="border-b border-line px-4 sm:px-6 py-4">
          <ModalHeader title={t('textWordSelector.title')} onClose={onClose} className="">
            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center text-subtle"
              title={t('textWordSelector.helpTooltip', { defaultValue: 'How it works' })}
              aria-label={t('textWordSelector.helpTooltip', { defaultValue: 'How it works' })}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M12 21a9 9 0 100-18 9 9 0 000 18z" />
              </svg>
            </button>
          </ModalHeader>
        </div>

        {/* Scrollable content area */}
        <div className="flex-grow space-y-6 overflow-y-auto p-4 sm:p-6">

          {/* Text Input */}
          <div>
            <label htmlFor="inputText" className={fieldLabel}>
              {t('textWordSelector.pasteText', { language: targetLanguage })}
            </label>
            <textarea
              id="inputText"
              value={text}
              onChange={handleTextChange}
              rows={6}
              className={field}
              placeholder={t('textWordSelector.textPlaceholder', { language: targetLanguage })}
            />
          </div>

          {/* Text with Word Selection */}
          {text.trim() && (
            <div>
              <h3 className={`${fieldLabel} mb-2`}>
                {t('textWordSelector.clickWordsToSelect')}:
              </h3>
              <div className="max-h-60 overflow-y-auto rounded-control border border-line p-3">
                {renderTextWithSelection()}
              </div>
            </div>
          )}
        </div>
        
        {/* Multi-select mode indicator */}
        {isMultiSelectMode && (
          <div className="border-t border-line bg-page px-4 sm:px-6 py-2">
            <p className="flex items-center text-[13px] leading-[18px] text-ink">
              <svg className="mr-2 h-5 w-5 shrink-0 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              {tempMultiSelection.length > 0 
                ? t('textWordSelector.combiningWords', { 
                    count: tempMultiSelection.length,
                    defaultValue: `Combining ${tempMultiSelection.length} words (release Cmd/Ctrl to finish)`
                  })
                : t('textWordSelector.multiSelectMode', {
                    defaultValue: 'Multi-select mode: Click multiple words to combine (e.g., separable verbs)'
                  })
              }
            </p>
          </div>
        )}
        
        {/* Selected Words Preview - Fixed position below scrollable content */}
        {selectedWords.length > 0 && (
          <div className="border-t border-line bg-card px-4 sm:px-6 py-3">
            <h3 className={fieldLabel}>
              {t('textWordSelector.selectedWordsPreview', { 
                count: selectedWords.length,
                limit: isPremium ? 300 : 30,
                defaultValue: `Selected words (${selectedWords.length}/${isPremium ? 300 : 30}):`
              })}
            </h3>
            <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto pb-2">
              {selectedWords.map((wordData, index) => {
                // For combined words (like separable verbs), we want to show them with a special style
                // and potentially highlight the prefix
                let displayWord = cleanWordText(wordData.word);
                
                // If this is a combined word, try to identify the prefix and stem
                if (wordData.isCombined) {
                  const commonPrefixes = ['ab', 'an', 'auf', 'aus', 'bei', 'ein', 'mit', 'nach', 'vor', 'zu', 'zurück', 'zusammen', 'hin', 'her', 'weg', 'fort', 'fest', 'los', 'da'];
                  
                  // Find if the word starts with any of our common prefixes
                  const matchedPrefix = commonPrefixes.find(prefix => 
                    displayWord.toLowerCase().startsWith(prefix.toLowerCase())
                  );
                  
                  if (matchedPrefix) {
                    // Get the length of the matched prefix to split the word
                    const prefixLength = matchedPrefix.length;
                    const prefix = displayWord.substring(0, prefixLength);
                    const stem = displayWord.substring(prefixLength);
                    
                    // Update the display word to show the prefix differently
                    displayWord = (
                      <>
                        <span className="font-bold">{prefix}</span>
                        <span>{stem}</span>
                      </>
                    );
                  }
                }
                
                return (
                  <span
                    key={index}
                    className={`flex items-center gap-1 rounded-full py-1 pl-3 pr-1 text-[13px] leading-[18px] ${
                      wordData.isCombined
                        ? 'border border-mark bg-card text-mark'
                        : 'bg-mark text-white'
                    }`}
                  >
                    <span className="flex items-center">
                      {wordData.isCombined && (
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      )}
                      {displayWord}
                    </span>
                    <button
                      onClick={() => handleWordSelection(wordData.word, wordData.sentence)}
                      type="button"
                      className="rounded-full p-1"
                    >
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
        )}
        
        {/* Processing Message - Shows between content and buttons when loading */}
        {loading && (
          <div className="border-t border-line bg-page px-4 sm:px-6 py-3">
            <p className="flex items-center text-[13px] leading-[18px] text-ink">
              <svg className="mr-2 h-5 w-5 shrink-0 animate-spin text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {t('textWordSelector.processing')}
            </p>
          </div>
        )}
        
        {/* Action Buttons - Sticky Footer */}
        <div className={`${modalActions} border-t border-line bg-card px-4 sm:px-6 py-4`}>
          <button type="button" onClick={onClose} className={secondaryButton}>
            {t('app.cancel')}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading || selectedWords.length === 0}
            className={primaryButton}
          >
            {loading ? t('textWordSelector.processingWords') : t('textWordSelector.addSelectedWords') + ` (${selectedWords.length}/${isPremium ? 300 : 30})`}
          </button>
        </div>
      </div>
      
      {/* Premium Modal */}
      {showPremiumModal && (
        <PremiumModal 
          onClose={() => setShowPremiumModal(false)} 
          limitType="wordSelection" 
        />
      )}
      
      {/* Help Modal */}
      {showHelpModal && (
        <HelpModal
          onClose={() => setShowHelpModal(false)}
          title={t('textWordSelector.helpTitle', { defaultValue: 'How to Add Words from Text' })}
        >
          <ol className="list-decimal space-y-3 pl-5">
            <li>{t('textWordSelector.step1', { language: targetLanguage, defaultValue: `Paste or type text in ${targetLanguage}` })}</li>
            <li>{t('textWordSelector.step2', { 
              defaultValue: isPremium 
                ? 'Click on words you want to add to your flashcard set (maximum 300 words for premium users)' 
                : 'Click on words you want to add to your flashcard set (maximum 30 words for free users)'
            })}</li>
            <li>{t('textWordSelector.multiSelectTip', { 
              defaultValue: 'Hold Cmd/Ctrl to select multiple words that should be combined (like separable verbs)'
            })}</li>
            <li>{t('textWordSelector.step3', { defaultValue: 'Selected words will be automatically translated using AI' })}</li>
            <li>{t('textWordSelector.step4', { defaultValue: 'Click "Add Selected Words" to create flashcards' })}</li>
          </ol>
        </HelpModal>
      )}
    </div>
  );
}
