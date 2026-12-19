/**
 * Service for generating prompts for AI interactions
 */

/**
 * Creates a flashcard generation prompt
 * @param {string} topic - The topic for flashcards
 * @param {string} targetLanguage - The target language for translations
 * @returns {string} - The formatted prompt
 */
const createFlashcardGenerationPrompt = (topic, targetLanguage) => {
  return `Please generate EXACTLY 20 flashcards for learning ${targetLanguage} vocabulary related to "${topic}". 

IMPORTANT INSTRUCTIONS:
1. YOU MUST GENERATE EXACTLY 20 UNIQUE WORDS OR PHRASES. THIS IS CRITICAL.
2. For each word, provide the ${targetLanguage} translation, an example sentence in ${targetLanguage}, and an English translation of that sentence.
3. Choose words that are commonly used and practical for language learners.
4. If the topic is very narrow and you cannot find 20 unique words, expand to closely related topics.
5. STRICTLY ADHERE to the JSON format below - do not add any explanations outside this format.
6. COUNT YOUR ENTRIES BEFORE SUBMITTING TO ENSURE THERE ARE EXACTLY 20.
7. ALWAYS INCLUDE APPROPRIATE ARTICLES with nouns if the language has grammatical articles (e.g., "le/la" in French, "der/die/das" in German, "el/la" in Spanish, etc.).
8. Unless specifically asked for "things" (like auto parts, body parts, kitchen utensils), include a diverse mix of word types: nouns, verbs, adjectives, adverbs, and useful phrases that best suit the prompt.
9. IMPORTANT: FAILURE TO FOLLOW ANY OF THE ABOVE RULES WILL BE CONSIDERED AN INCORRECT RESPONSE. Ensure every noun includes the correct article and every verb includes its base form and verb form.

Please respond with a JSON object in this exact format. The cards array must contain exactly 20 objects:
{
  "cards": [
    {
      "word": "${targetLanguage} word (with article if applicable)",
      "english_translation": "English translation",
      "example_sentence_native": "Example sentence in ${targetLanguage}",
      "example_sentence_english": "English translation of the example sentence"
    }
  ]
}`;
};

/**
 * Creates a translation prompt for word-in-context translation
 * @param {string} word - The word to translate
 * @param {string} sentence - The sentence containing the word
 * @param {string} targetLanguage - Source language of the word
 * @param {string} siteLanguage - Target language for translation
 * @returns {string} - The formatted prompt
 */
const createTranslationPrompt = (word, sentence, targetLanguage, siteLanguage) => {
  return `You are a specialized language translation assistant for language learners. Your task is to translate the word "${word}" from the sentence "${sentence}" to ${siteLanguage}. The source language is ${targetLanguage}.

⚠️ CRITICAL INSTRUCTIONS - FOLLOW EXACTLY OR RESPONSE WILL BE REJECTED ⚠️

1. 🚫 ONLY respond with the translation in the EXACT JSON format specified below. NO explanations, NO additional text.

2. 🔍 WORD ANALYSIS REQUIREMENTS:

   A. FOR VERBS - MANDATORY REQUIREMENTS:
      • MUST identify if the word is a verb in ANY form (infinitive, conjugated, participle, etc.)
      • MUST provide the infinitive/base form in both languages
      • MUST specify the exact verb form (infinitive, past participle, present tense, etc.)
      • EXAMPLE: "skaliert" → base_form: "skalieren", english_translation: "to scale"

   B. ‼️ FOR SEPARABLE VERBS - ABSOLUTELY CRITICAL:
      • MUST reconstruct the COMPLETE separable verb even when parts are separated in the sentence
      • MUST return the FULL verb as the base_form, NEVER just the stem
      • EXAMPLES:
        - In "Wir stimmen dem Vorschlag ZU" → base_form MUST be "zustimmen" (NOT "stimmen")
        - In "Wir HÖREN dir ZU" → base_form MUST be "zuhören" (NOT "hören")
        - In "Er RUFT seinen Freund AN" → base_form MUST be "anrufen" (NOT "rufen")
        - In "Sie DECKT das Thema AB" → base_form MUST be "abdecken" (NOT "decken")
      • SCAN the ENTIRE sentence for separated verb prefixes (ab-, an-, auf-, aus-, bei-, ein-, mit-, nach-, vor-, zu-, etc.)

   C. FOR NOUNS - MANDATORY REQUIREMENTS:
      • MUST ALWAYS include the appropriate article (der/die/das in German, le/la in French, etc.)
      • Articles are REQUIRED in BOTH the "word" and "base_form" fields
      • EXAMPLE: "Tisch" → word: "der Tisch", base_form: "der Tisch"

3. 📝 FORMAT REQUIREMENTS:
   • MUST follow the EXACT JSON format specified below
   • MUST include ALL fields exactly as shown
   • MUST NOT add any text outside the JSON structure

⚠️ FAILURE TO FOLLOW THESE INSTRUCTIONS WILL RESULT IN REJECTION OF YOUR RESPONSE AND NEGATIVE FEEDBACK. THIS IS CRITICAL FOR LANGUAGE LEARNERS. ⚠️

RESPOND ONLY WITH THIS EXACT JSON FORMAT:
{
  "word": "${word} (with article if it's a noun)",
  "base_form": "base form in source language (with article if it's a noun, FULL form for separable verbs)",
  "english_translation": "translated word (with article if applicable, infinitive if verb)",
  "part_of_speech": "verb/noun/adjective/etc.",
  "verb_form": "infinitive/past participle/present tense/etc. (only if it's a verb)",
  "is_separable_verb": true/false,
  "separable_prefix": "prefix if is_separable_verb is true (e.g., 'zu', 'ab', 'an', etc.)",
  "example_sentence_native": "${sentence}",
  "example_sentence_english": "translated sentence"
}

EXAMPLE FOR SEPARABLE VERBS:
{
  "word": "stimmen",
  "base_form": "zustimmen" <-- MUST BE FULL VERB (if applicable), not just "stimmen",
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
}`;
};

module.exports = { createFlashcardGenerationPrompt, createTranslationPrompt };
