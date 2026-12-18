/**
 * Smart sentence detection utility
 * Handles common abbreviations and edge cases when splitting text into sentences
 */

/**
 * Common abbreviations that should not be treated as sentence endings
 * This is a small core list that covers the most common cases across languages
 */
const COMMON_ABBREVIATIONS = [
  // Titles
  'mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr',
  // Latin abbreviations
  'e.g', 'i.e', 'etc', 'vs', 'cf',
  // Units and measurements
  'kg', 'km', 'cm', 'mm', 'ft', 'in',
  // Time
  'a.m', 'p.m', 'am', 'pm',
  // German specific
  'z.b', 'u.a', 'u.s.w', 'bzw', 'ca', 'evtl', 'ggf', 'mio', 'mrd',
  // English specific
  'approx', 'dept', 'est', 'fig', 'inc', 'min', 'max', 'no', 'vol',
  // Days
  'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'
];

/**
 * Detects if a period is likely part of an abbreviation
 * @param {string} text - Text to check
 * @param {number} position - Position of the period in the text
 * @returns {boolean} True if the period is likely part of an abbreviation
 */
function isLikelyAbbreviation(text, position) {
  // Check if period is at the end of text
  if (position >= text.length - 1) return false;
  
  // Rule 1: No space after period (e.g., "e.g." or "Mr.")
  if (position < text.length - 1 && text[position + 1] !== ' ') {
    return true;
  }
  
  // Rule 2: Check for common abbreviations
  // Look back to find the start of the current word
  let wordStart = position;
  while (wordStart > 0 && text[wordStart - 1].match(/[a-zA-Z]/)) {
    wordStart--;
  }
  
  const word = text.substring(wordStart, position).toLowerCase();
  
  // Check if the word is in our abbreviations list
  if (COMMON_ABBREVIATIONS.includes(word)) {
    return true;
  }
  
  // Rule 3: Very short word (1-2 chars) followed by period is likely an abbreviation
  if (word.length <= 2) {
    return true;
  }
  
  // Rule 4: Check for ordinal numbers (1., 2., etc.)
  if (word.match(/^\d+$/)) {
    return true;
  }
  
  return false;
}

/**
 * Smart sentence detection that handles abbreviations
 * @param {string} text - Text to split into sentences
 * @returns {string[]} Array of sentences
 */
export function detectSentences(text) {
  if (!text || typeof text !== 'string') return [];
  
  const sentences = [];
  let currentSentence = '';
  let i = 0;
  
  while (i < text.length) {
    currentSentence += text[i];
    
    // Check for sentence endings
    if (text[i] === '.' || text[i] === '!' || text[i] === '?') {
      // For periods, check if it's likely part of an abbreviation
      if (text[i] === '.' && isLikelyAbbreviation(text, i)) {
        // This is likely an abbreviation, continue building the sentence
        i++;
        continue;
      }
      
      // Check if this is followed by a space and capital letter (strong sentence boundary)
      if (i + 2 < text.length && text[i + 1] === ' ' && text[i + 2].match(/[A-Z]/)) {
        sentences.push(currentSentence.trim());
        currentSentence = '';
      } 
      // Check if this is the end of the text
      else if (i === text.length - 1) {
        sentences.push(currentSentence.trim());
        currentSentence = '';
      }
      // For ! and ? we always treat as sentence endings
      else if (text[i] === '!' || text[i] === '?') {
        sentences.push(currentSentence.trim());
        currentSentence = '';
      }
    }
    
    // Check for line breaks as potential sentence boundaries
    if (text[i] === '\n' && currentSentence.trim().length > 0) {
      // If the current sentence doesn't end with a period, ! or ?, add it as a sentence
      if (!currentSentence.trim().match(/[.!?]$/)) {
        sentences.push(currentSentence.trim());
        currentSentence = '';
      }
    }
    
    i++;
  }
  
  // Add any remaining text as a sentence
  if (currentSentence.trim()) {
    sentences.push(currentSentence.trim());
  }
  
  return sentences.filter(s => s.trim().length > 0);
}
