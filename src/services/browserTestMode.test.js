import { browserTestMode, mockFlashcards, mockTranslation } from './browserTestMode';

describe('browser OpenAI fixtures', () => {
  test('production never enables the mock', () => {
    expect(browserTestMode({
      NODE_ENV: 'production',
      REACT_APP_MOCK_OPENAI: 'true',
    })).toBe(false);
  });

  test('fixtures are stable and do not need a network call', () => {
    const cards = mockFlashcards('generate cards for Küche');
    expect(cards).toHaveLength(20);
    expect(cards[0].english_translation).toBe('mock Küche 1');
    expect(mockTranslation('Tisch', 'Der Tisch ist neu.').word).toBe('der Tisch');
    expect(mockTranslation('geht', 'Er geht nach Hause.').base_form).toBe('gehen');
  });

  test('the service returns fixtures before creating an OpenAI client', async () => {
    process.env.REACT_APP_MOCK_OPENAI = 'true';
    try {
      let service;
      jest.isolateModules(() => {
        service = require('./openaiService');
      });
      const cards = await service.generateFlashcards('Küche', 'German');
      const translation = await service.translateWordInContext('geht', 'Er geht.', 'German', 'English');
      expect(cards).toHaveLength(20);
      expect(translation.base_form).toBe('gehen');
    } finally {
      delete process.env.REACT_APP_MOCK_OPENAI;
    }
  });
});
