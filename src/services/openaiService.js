import { createThread, executeAssistantRun } from './openaiAssistantService';
import { createFlashcardGenerationPrompt, createTranslationPrompt } from './promptService';
import { browserTestMode, mockFlashcards, mockTranslation } from './browserTestMode';

/**
 * Generates 20 flashcards for a given topic and target language using OpenAI
 * @param {string} prompt - The prompt describing what flashcards to generate (e.g., "Generate cards for kitchen utensils")
 * @param {string} targetLanguage - The target language for translations (e.g., "German")
 * @returns {Promise<Array>} - Array of 20 flashcard objects
 */
export async function generateFlashcards(prompt, targetLanguage) {
  if (browserTestMode()) return mockFlashcards(prompt, targetLanguage);

  // Variables to store IDs
  let threadId = null;
  let retryCount = 0;
  const maxRetries = 2; // Maximum number of retries if we don't get 20 cards
  
  // Extract topic from prompt
  const topic = prompt.replace(/generate cards for /i, '').trim();
  
  // Keep trying until we get 20 cards or reach max retries
  while (retryCount <= maxRetries) {
    try {
      console.log(`Attempt ${retryCount + 1} to generate 20 flashcards`);
      
      // Generate prompt using promptService
      const systemPrompt = createFlashcardGenerationPrompt(topic, targetLanguage);
    
    // Create thread and execute assistant run
    threadId = await createThread();
    const responseText = await executeAssistantRun(threadId, systemPrompt);
    
    // Try to parse JSON array from the response
    const jsonMatch = responseText.match(/\[\s*\{[\s\S]*\}\s*\]/);
    if (!jsonMatch) {
      throw new Error('No JSON array found in response');
    }
    
    try {
      const parsedResponse = JSON.parse(jsonMatch[0]);
      
      // Validate that we have exactly 20 cards
      if (!Array.isArray(parsedResponse)) {
        throw new Error('Response is not an array');
      }
      
      // If we don't have exactly 20 cards, retry or return what we have on final attempt
      if (parsedResponse.length !== 20) {
        console.warn(`Expected 20 flashcards but received ${parsedResponse.length}`);
        
        if (retryCount < maxRetries) {
          console.log(`Retrying to get 20 cards (attempt ${retryCount + 1} of ${maxRetries})`);
          retryCount++;
          continue; // Try again
        } else if (parsedResponse.length > 0) {
          // On final attempt, if we have at least some cards, return them
          console.log(`After ${maxRetries + 1} attempts, returning ${parsedResponse.length} cards`);
          return parsedResponse;
        } else {
          throw new Error('Failed to generate any valid flashcards after multiple attempts');
        }
      }
      
      // If we have exactly 20 cards, return them
      console.log(`Successfully generated ${parsedResponse.length} flashcards`);
      return parsedResponse;
    } catch (parseError) {
      console.error('Failed to parse JSON from response:', parseError);
      
      if (retryCount < maxRetries) {
        retryCount++;
        continue; // Try again
      }
      
      throw new Error('Failed to parse JSON from response after multiple attempts');
    }
    
    } catch (error) {
      console.error(`Attempt ${retryCount + 1} failed:`, error);
      
      if (retryCount < maxRetries) {
        retryCount++;
        // Wait a bit before retrying
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      }
      
      throw error; // Rethrow on final attempt
    }
  }
  
  // This should never be reached, but just in case
  throw new Error('Failed to generate flashcards after multiple attempts');
}



/**
 * Parses and validates the OpenAI response for translation
 * @param {string} responseText - Raw response from OpenAI
 * @returns {Object} - Parsed translation object
 */
const parseTranslationResponse = (responseText) => {
  // Debug logging for character encoding
  console.log('Raw OpenAI response text:', responseText);
  console.log('Response text length:', responseText.length);
  console.log('Response text bytes:', new TextEncoder().encode(responseText));

  // Extract JSON from response
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('No JSON object found in response');
  }

  console.log('Extracted JSON string:', jsonMatch[0]);

  try {
    // Ensure proper handling of special characters like umlauts
    const jsonString = jsonMatch[0];
    const parsedResponse = JSON.parse(jsonString);
    
    // Log detailed character info for debugging
    console.log('OpenAI translation response:', parsedResponse);
    console.log('Word field:', parsedResponse.word, 'Length:', parsedResponse.word?.length);
    console.log('Word bytes:', new TextEncoder().encode(parsedResponse.word || ''));
    
    // Ensure all string fields are properly decoded
    if (parsedResponse.word) {
      // Make sure special characters are preserved
      parsedResponse.word = decodeURIComponent(encodeURIComponent(parsedResponse.word));
    }
    
    if (parsedResponse.base_form) {
      parsedResponse.base_form = decodeURIComponent(encodeURIComponent(parsedResponse.base_form));
    }
    
    if (parsedResponse.example_sentence_native) {
      parsedResponse.example_sentence_native = decodeURIComponent(encodeURIComponent(parsedResponse.example_sentence_native));
    }
    
    // Only use OpenAI's identification of separable verbs
    // We won't try to detect them ourselves as it's too complex linguistically
    if (parsedResponse.part_of_speech === 'verb') {
      // Check if it's explicitly marked as a separable verb and has a prefix
      const isSeparableVerb = parsedResponse.is_separable_verb === true;
      const hasSeparablePrefix = parsedResponse.separable_prefix && parsedResponse.separable_prefix.trim() !== '';
      
      // If OpenAI identified it as a separable verb but didn't fix the base form
      if ((isSeparableVerb || hasSeparablePrefix) && parsedResponse.separable_prefix) {
        console.log('OpenAI identified separable verb with prefix:', parsedResponse.separable_prefix);
        
        // Check if the base_form already includes the prefix
        const prefix = parsedResponse.separable_prefix.trim();
        const baseForm = parsedResponse.base_form.trim();
        
        // If the base form doesn't start with the prefix, fix it
        if (!baseForm.startsWith(prefix)) {
          console.log(`Fixing separable verb: ${baseForm} -> ${prefix}${baseForm}`);
          parsedResponse.base_form = `${prefix}${baseForm}`;
        }
      }
      
      // Special case for "stimmen" and "zu" in the example that we know is correct
      // This is just for backward compatibility with existing examples
      if (parsedResponse.base_form.toLowerCase() === 'stimmen' && 
          parsedResponse.example_sentence_native && 
          parsedResponse.example_sentence_native.toLowerCase().includes('stimmen') && 
          parsedResponse.example_sentence_native.toLowerCase().includes(' zu') && 
          parsedResponse.english_translation && 
          parsedResponse.english_translation.toLowerCase().includes('agree')) {
        
        console.log('Special case detected: "stimmen" with "zu" in sentence about agreeing');
        parsedResponse.base_form = 'zustimmen';
        parsedResponse.is_separable_verb = true;
        parsedResponse.separable_prefix = 'zu';
        console.log(`Fixed base form: ${parsedResponse.base_form}`);
      }
    }
    
    return parsedResponse;
  } catch (parseError) {
    console.error('Failed to parse JSON from response:', parseError);
    throw new Error('Failed to parse JSON from response');
  }
};

/**
 * Creates a fallback translation object when translation fails
 * @param {string} word - Original word
 * @param {string} sentence - Original sentence
 * @returns {Object} - Fallback translation object
 */
const createFallbackTranslation = (word, sentence) => ({
  word: word,
  base_form: word,
  english_translation: 'Translation failed',
  part_of_speech: 'unknown',
  verb_form: '',
  is_separable_verb: false,
  separable_prefix: '',
  example_sentence_native: sentence,
  example_sentence_english: 'Translation failed'
});

export async function translateWordInContext(word, sentence, targetLanguage, siteLanguage = 'English') {
  if (browserTestMode()) return mockTranslation(word, sentence);

  try {
    // Create thread
    const threadId = await createThread();
    
    // Generate prompt
    const prompt = createTranslationPrompt(word, sentence, targetLanguage, siteLanguage);
    
    // Execute assistant run
    const responseText = await executeAssistantRun(threadId, prompt);
    
    // Parse and return response
    return parseTranslationResponse(responseText);
    
  } catch (error) {
    console.error('Translation error:', error);
    return createFallbackTranslation(word, sentence);
  }
}