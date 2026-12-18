// Opt-in fixtures for the local browser. Production builds never take this path.
export function browserTestMode(env = process.env) {
  return env.NODE_ENV !== 'production' && env.REACT_APP_MOCK_OPENAI === 'true';
}

export function mockFlashcards(prompt) {
  const topic = String(prompt || 'Wort').replace(/generate cards for /i, '').trim() || 'Wort';
  return Array.from({ length: 20 }, (_, index) => {
    const number = index + 1;
    return {
      word: `das Wort ${number}`,
      english_translation: `mock ${topic} ${number}`,
      example_sentence_native: `Das ist Wort ${number}.`,
      example_sentence_english: `This is mock word ${number}.`,
    };
  });
}

const KNOWN_WORDS = {
  tisch: {
    word: 'der Tisch',
    base_form: 'Tisch',
    english_translation: 'the table',
    part_of_speech: 'noun',
  },
  geht: {
    word: 'geht',
    base_form: 'gehen',
    english_translation: 'goes',
    part_of_speech: 'verb',
    verb_form: 'third person singular',
  },
};

export function mockTranslation(word, sentence) {
  const known = KNOWN_WORDS[String(word || '').toLowerCase()] || {};
  return {
    word: known.word || word,
    base_form: known.base_form || word,
    english_translation: known.english_translation || `mock translation of ${word}`,
    part_of_speech: known.part_of_speech || 'noun',
    verb_form: known.verb_form || '',
    is_separable_verb: false,
    separable_prefix: '',
    example_sentence_native: sentence || '',
    example_sentence_english: 'Mock sentence.',
  };
}
