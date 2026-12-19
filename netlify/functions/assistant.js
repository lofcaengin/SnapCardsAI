const { createFlashcardGenerationPrompt, createTranslationPrompt } = require('./prompts');

const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions';
const MODEL = 'deepseek-flash';

const ADDITIONAL_INSTRUCTIONS = `
    ⚠️ CRITICAL INSTRUCTIONS FOR LANGUAGE TRANSLATION - FOLLOW EXACTLY ⚠️
    
    1. FOR NOUNS - MANDATORY REQUIREMENTS:
       • MUST ALWAYS include the appropriate article (der/die/das in German, le/la in French, etc.)
       • Articles are REQUIRED in BOTH the "word" and "base_form" fields
       • EXAMPLE: "Tisch" → word: "der Tisch", base_form: "der Tisch"
    
    2. FOR VERBS - MANDATORY REQUIREMENTS:
       • MUST identify if the word is a verb in ANY form (infinitive, conjugated, participle, etc.)
       • MUST provide the infinitive/base form in both languages
       • MUST specify the exact verb form (infinitive, past participle, present tense, etc.)
       • EXAMPLE: "skaliert" → base_form: "skalieren", english_translation: "to scale"
    
    3. ‼️ FOR SEPARABLE VERBS - ABSOLUTELY CRITICAL:
       • MUST reconstruct the COMPLETE separable verb even when parts are separated in the sentence
       • MUST return the FULL verb as the base_form, NEVER just the stem
       • EXAMPLES:
         - In "Wir stimmen dem Vorschlag ZU" → base_form MUST be "zustimmen" (NOT "stimmen")
         - In "Wir HÖREN dir ZU" → base_form MUST be "zuhören" (NOT "hören")
         - In "Er RUFT seinen Freund AN" → base_form MUST be "anrufen" (NOT "rufen")
         - In "Sie DECKT das Thema AB" → base_form MUST be "abdecken" (NOT "decken")
       • SCAN the ENTIRE sentence for separated verb prefixes (ab-, an-, auf-, aus-, bei-, ein-, mit-, nach-, vor-, zu-, etc.)
    
    4. FORMAT REQUIREMENTS:
       • MUST follow the EXACT JSON format specified in the prompt
       • MUST include ALL fields exactly as shown
       • MUST NOT add any text outside the JSON structure
    
    EXAMPLE FOR SEPARABLE VERBS:
    {
      "word": "stimmen",
      "base_form": "zustimmen" <-- MUST BE FULL VERB, not just "stimmen",
      "english_translation": "to agree",
      "part_of_speech": "verb",
      "verb_form": "present tense",
      "is_separable_verb": true,
      "separable_prefix": "zu",
      "example_sentence_native": "Wir stimmen dem Vorschlag zu.",
      "example_sentence_english": "We agree with the proposal."
    }
    
    EXAMPLE FOR NOUNS:
    {
      "word": "der Tisch",
      "base_form": "der Tisch",
      "english_translation": "table",
      "part_of_speech": "noun",
      "verb_form": "",
      "is_separable_verb": false,
      "separable_prefix": "",
      "example_sentence_native": "Der Tisch ist aus Holz.",
      "example_sentence_english": "The table is made of wood."
    }
    
    FAILURE TO FOLLOW THESE INSTRUCTIONS WILL RESULT IN REJECTION OF YOUR RESPONSE.
    THIS IS CRITICAL FOR LANGUAGE LEARNERS.
`;

function timeoutError() {
  const error = new Error('AI request timed out');
  error.code = 'timeout';
  return error;
}

function configError() {
  const error = new Error('DEEPSEEK_API_KEY is not set');
  error.code = 'config';
  return error;
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(timeoutError());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(timeoutError());
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function complete(input, signal) {
  if (signal?.aborted) throw timeoutError();
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) throw configError();

  const response = await fetch(DEEPSEEK_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: 'system', content: ADDITIONAL_INSTRUCTIONS },
        { role: 'user', content: input },
      ],
      thinking: { type: 'disabled' },
      response_format: { type: 'json_object' },
    }),
    signal,
  });
  if (!response.ok) throw new Error(`DeepSeek request failed (${response.status})`);

  const payload = await response.json();
  const choice = payload && payload.choices && payload.choices[0];
  if (!choice) throw new Error('No choice in response');
  if (choice.finish_reason && choice.finish_reason !== 'stop') {
    throw new Error('Truncated response');
  }
  const text = choice.message && choice.message.content;
  if (!text || !String(text).trim()) throw new Error('No text in response');
  return String(text);
}

function parseJsonObject(text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Response is not a JSON object');
  }
  return parsed;
}

function validCard(card) {
  return card && typeof card === 'object'
    && typeof card.word === 'string' && card.word.trim()
    && typeof card.english_translation === 'string'
    && typeof card.example_sentence_native === 'string'
    && typeof card.example_sentence_english === 'string';
}

const TRANSLATION_STRINGS = [
  'word',
  'base_form',
  'english_translation',
  'part_of_speech',
  'verb_form',
  'separable_prefix',
  'example_sentence_native',
  'example_sentence_english',
];

const parseTranslationResponse = (responseText) => {
  // Debug logging for character encoding
  console.log('Raw OpenAI response text:', responseText);
  console.log('Response text length:', responseText.length);
  console.log('Response text bytes:', new TextEncoder().encode(responseText));

  try {
    // JSON mode returns the object itself. Keep the existing field fixes below.
    const parsedResponse = parseJsonObject(responseText);
    if (TRANSLATION_STRINGS.some((field) => typeof parsedResponse[field] !== 'string')
      || typeof parsedResponse.is_separable_verb !== 'boolean') {
      throw new Error('Translation is missing required fields');
    }
    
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

async function runGenerate(prompt, targetLanguage, signal) {
  let retryCount = 0;
  const maxRetries = 2;
  const topic = String(prompt).replace(/generate cards for /i, '').trim();

  while (retryCount <= maxRetries) {
    try {
      console.log('Attempt ' + (retryCount + 1) + ' to generate 20 flashcards');
      const systemPrompt = createFlashcardGenerationPrompt(topic, targetLanguage);
      const responseText = await complete(systemPrompt, signal);
      let parsedResponse;
      try {
        const parsed = parseJsonObject(responseText);
        parsedResponse = parsed.cards;
        if (!Array.isArray(parsedResponse) || !parsedResponse.every(validCard)) {
          throw new Error('Response cards are invalid');
        }
      } catch (parseError) {
        console.error('Failed to parse JSON from response:', parseError);
        if (retryCount < maxRetries) {
          retryCount += 1;
          continue;
        }
        throw new Error('Failed to parse JSON from response after multiple attempts');
      }

      if (parsedResponse.length !== 20) {
        console.warn('Expected 20 flashcards but received ' + parsedResponse.length);
        if (retryCount < maxRetries) {
          console.log('Retrying to get 20 cards (attempt ' + (retryCount + 1) + ' of ' + maxRetries + ')');
          retryCount += 1;
          continue;
        }
        if (parsedResponse.length > 0) {
          console.log('After ' + (maxRetries + 1) + ' attempts, returning ' + parsedResponse.length + ' cards');
          return parsedResponse;
        }
        throw new Error('Failed to generate any valid flashcards after multiple attempts');
      }

      console.log('Successfully generated ' + parsedResponse.length + ' flashcards');
      return parsedResponse;
    } catch (error) {
      console.error('Attempt ' + (retryCount + 1) + ' failed:', error);
      if (error.code === 'config' || signal?.aborted || error.code === 'timeout' || error.name === 'AbortError') throw error;
      if (retryCount < maxRetries) {
        retryCount += 1;
        await sleep(2000, signal);
        continue;
      }
      throw error;
    }
  }

  throw new Error('Failed to generate flashcards after multiple attempts');
}

async function runTranslate(word, sentence, targetLanguage, siteLanguage) {
  try {
    const prompt = createTranslationPrompt(word, sentence, targetLanguage, siteLanguage || 'English');
    const responseText = await complete(prompt);
    return parseTranslationResponse(responseText);
  } catch (error) {
    console.error('Translation error:', error);
    return createFallbackTranslation(word, sentence);
  }
}

module.exports = { runGenerate, runTranslate };
