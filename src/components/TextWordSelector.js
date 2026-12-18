import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import PremiumModal from './PremiumModal';
import HelpModal from './HelpModal';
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
        <div key={sentenceIndex} className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex flex-wrap gap-1">
            {words.map((word, wordIndex) => {
              // Use our helper function to clean the word
              const cleanWord = cleanWordText(word);
              const isSelected = isWordSelected(cleanWord, trimmedSentence);
              
              return (
                <button
                  key={`${sentenceIndex}-${wordIndex}`}
                  onClick={() => handleWordSelection(cleanWord, trimmedSentence)}
                  className={`px-2 py-1 rounded text-sm transition-colors ${
                    isSelected
                      ? 'bg-moonstone text-white'
                      : isInMultiSelection(cleanWord)
                        ? 'bg-amber-500 text-white' // Amber color for multi-selection
                        : isMultiSelectMode
                          ? 'hover:bg-amber-200 text-gray-700' // Amber hover in multi-select mode
                          : 'hover:bg-gray-200 text-gray-700'
                  }`}
                  type="button"
                >
                  {word}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-gray-500 mt-2 italic">
            {t('textWordSelector.clickWordsToSelect')}
          </p>
        </div>
      );
    });
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
        <div className="p-6 border-b">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <h2 className="text-xl font-semibold text-gray-800">{t('textWordSelector.title')}</h2>
              <button
                onClick={() => setShowHelpModal(true)}
                className="ml-2 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100"
                title={t('textWordSelector.helpTooltip', { defaultValue: 'How it works' })}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M12 21a9 9 0 100-18 9 9 0 000 18z" />
                </svg>
              </button>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Scrollable content area */}
        <div className="p-6 overflow-y-auto flex-grow space-y-6">

          {/* Text Input */}
          <div>
            <label htmlFor="inputText" className="block text-sm font-medium text-gray-700 mb-2">
              {t('textWordSelector.pasteText', { language: targetLanguage })}
            </label>
            <textarea
              id="inputText"
              value={text}
              onChange={handleTextChange}
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-polynesian_blue"
              placeholder={t('textWordSelector.textPlaceholder', { language: targetLanguage })}
            />
          </div>

          {/* Text with Word Selection */}
          {text.trim() && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                {t('textWordSelector.clickWordsToSelect')}:
              </h3>
              <div className="border border-gray-200 rounded-lg p-4 max-h-60 overflow-y-auto">
                {renderTextWithSelection()}
              </div>
            </div>
          )}
        </div>
        
        {/* Multi-select mode indicator */}
        {isMultiSelectMode && (
          <div className="px-6 py-2 bg-amber-100 border-t border-amber-200">
            <p className="text-sm text-amber-800 flex items-center">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
          <div className="px-6 py-3 border-t bg-white">
            <h3 className="text-sm font-medium text-gray-700 mb-2">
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
                    className={`${wordData.isCombined ? 'bg-amber-600' : 'bg-moonstone'} text-white px-3 py-1 rounded-full text-sm flex items-center space-x-2`}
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
                      className={`hover:${wordData.isCombined ? 'bg-amber-700' : 'bg-moonstone-700'} rounded-full p-1`}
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
          <div className="px-6 py-3 bg-amber-50 border-t border-amber-200">
            <p className="text-sm text-amber-800 flex items-center">
              <svg className="w-5 h-5 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              {t('textWordSelector.processing')}
            </p>
          </div>
        )}
        
        {/* Action Buttons - Sticky Footer */}
        <div className="p-6 border-t bg-white flex space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            {t('app.cancel')}
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || selectedWords.length === 0}
            className="flex-1 px-4 py-2 bg-polynesian_blue text-white rounded-md hover:bg-polynesian_blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
          <ol className="space-y-3 list-decimal pl-5">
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
