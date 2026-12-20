import { auth } from '../firebase/config';
import { browserTestMode, mockFlashcards, mockTranslation } from './browserTestMode';
import { DEMO_MODE } from '../demo/demoMode';
import * as demo from '../demo/demoServices';

function createFallbackTranslation(word, sentence) {
  return {
    word,
    base_form: word,
    english_translation: 'Translation failed',
    part_of_speech: 'unknown',
    verb_form: '',
    is_separable_verb: false,
    separable_prefix: '',
    example_sentence_native: sentence,
    example_sentence_english: 'Translation failed',
  };
}

async function callOpenAI(body) {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required');
  const token = await user.getIdToken();
  const response = await fetch('/.netlify/functions/openai', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  let payload = {};
  try {
    payload = await response.json();
  } catch (error) {
    payload = {};
  }

  if (!response.ok) {
    const failure = new Error(payload.error || 'AI request failed');
    failure.status = response.status;
    failure.limitType = payload.limitType;
    throw failure;
  }
  return payload;
}

/**
 * Generates flashcards for a topic. The Netlify function calls the model.
 * @param {string} prompt
 * @param {string} targetLanguage
 * @param {string} setId
 * @returns {Promise<Array>}
 */
export async function generateFlashcards(prompt, targetLanguage, setId) {
  if (DEMO_MODE) return demo.generateFlashcards(...arguments);
  if (browserTestMode()) return mockFlashcards(prompt, targetLanguage);
  const payload = await callOpenAI({
    operation: 'generate',
    prompt,
    targetLanguage,
    setId,
  });
  return payload.cards;
}

export async function translateWordInContext(word, sentence, targetLanguage, siteLanguage = 'English', setId) {
  if (DEMO_MODE) return demo.translateWordInContext(...arguments);
  if (browserTestMode()) return mockTranslation(word, sentence);
  try {
    const payload = await callOpenAI({
      operation: 'translate',
      word,
      sentence,
      targetLanguage,
      siteLanguage,
      setId,
    });
    return payload.translation;
  } catch (error) {
    // A rejected limit must not become a card. A down function still does.
    if (error.status && error.status < 500) throw error;
    console.error('Translation error:', error);
    return createFallbackTranslation(word, sentence);
  }
}
