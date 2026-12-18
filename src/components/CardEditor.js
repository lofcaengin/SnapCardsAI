import React, { useState, useEffect } from 'react';
import { useTranslation } from '../contexts/TranslationContext';

export default function CardEditor({ card, onClose, onSave }) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    word: '',
    english_translation: '',
    example_sentence_native: '',
    example_sentence_english: ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (card) {
      setFormData({
        word: card.word || '',
        english_translation: card.english_translation || '',
        example_sentence_native: card.example_sentence_native || '',
        example_sentence_english: card.example_sentence_english || ''
      });
    }
  }, [card]);

  function handleChange(field, value) {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    
    if (!formData.word.trim() || !formData.english_translation.trim()) {
      return;
    }
    
    setLoading(true);
    
    try {
      await onSave(formData);
    } catch (error) {
      console.error('Error saving card:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-polynesian_blue">
            {card ? t('cards.editCard') : t('cards.addCard')}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="word" className="block text-sm font-medium text-gray-700 mb-1">
                {t('cards.word')} *
              </label>
              <input
                type="text"
                id="word"
                value={formData.word}
                onChange={(e) => handleChange('word', e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-polynesian_blue"
                placeholder={t('cards.wordPlaceholder', { defaultValue: 'Enter the word or phrase' })}
              />
            </div>

            <div>
              <label htmlFor="translation" className="block text-sm font-medium text-gray-700 mb-1">
                {t('cards.translation')} *
              </label>
              <input
                type="text"
                id="translation"
                value={formData.english_translation}
                onChange={(e) => handleChange('english_translation', e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-polynesian_blue"
                placeholder={t('cards.translationPlaceholder', { defaultValue: 'Enter translation' })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="nativeSentence" className="block text-sm font-medium text-gray-700 mb-1">
              {t('cards.exampleSentence')}
            </label>
            <textarea
              id="nativeSentence"
              value={formData.example_sentence_native}
              onChange={(e) => handleChange('example_sentence_native', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-polynesian_blue"
              placeholder={t('cards.exampleSentencePlaceholder', { defaultValue: 'Enter example sentence in the target language' })}
            />
          </div>

          <div>
            <label htmlFor="englishSentence" className="block text-sm font-medium text-gray-700 mb-1">
              {t('cards.exampleTranslation')}
            </label>
            <textarea
              id="englishSentence"
              value={formData.example_sentence_english}
              onChange={(e) => handleChange('example_sentence_english', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-polynesian_blue"
              placeholder={t('cards.exampleTranslationPlaceholder', { defaultValue: 'Enter translation of the example sentence' })}
            />
          </div>



          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
            >
              {t('app.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading || !formData.word.trim() || !formData.english_translation.trim()}
              className="flex-1 px-4 py-2 bg-polynesian_blue text-white rounded-md hover:bg-polynesian_blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? t('app.saving', { defaultValue: 'Saving...' }) : (card ? t('cards.updateCard', { defaultValue: 'Update Card' }) : t('cards.addCard'))}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
