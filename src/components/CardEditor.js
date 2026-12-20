import React, { useState, useEffect } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import {
  ModalHeader,
  field,
  fieldLabel,
  modalBackdrop,
  modalFooter,
  modalPanel,
  primaryButton,
  secondaryButton,
} from './ModalParts';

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
    <div className={modalBackdrop}>
      <div className={`${modalPanel} max-w-[720px]`}>
        <ModalHeader
          title={card ? t('cards.editCard') : t('cards.addCard')}
          onClose={onClose}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="word" className={fieldLabel}>
                {t('cards.word')} *
              </label>
              <input
                type="text"
                id="word"
                value={formData.word}
                onChange={(e) => handleChange('word', e.target.value)}
                required
                className={field}
                placeholder={t('cards.wordPlaceholder', { defaultValue: 'Enter the word or phrase' })}
              />
            </div>

            <div>
              <label htmlFor="translation" className={fieldLabel}>
                {t('cards.translation')} *
              </label>
              <input
                type="text"
                id="translation"
                value={formData.english_translation}
                onChange={(e) => handleChange('english_translation', e.target.value)}
                required
                className={field}
                placeholder={t('cards.translationPlaceholder', { defaultValue: 'Enter translation' })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="nativeSentence" className={fieldLabel}>
              {t('cards.exampleSentence')}
            </label>
            <textarea
              id="nativeSentence"
              value={formData.example_sentence_native}
              onChange={(e) => handleChange('example_sentence_native', e.target.value)}
              rows={3}
              className={field}
              placeholder={t('cards.exampleSentencePlaceholder', { defaultValue: 'Enter example sentence in the target language' })}
            />
          </div>

          <div>
            <label htmlFor="englishSentence" className={fieldLabel}>
              {t('cards.exampleTranslation')}
            </label>
            <textarea
              id="englishSentence"
              value={formData.example_sentence_english}
              onChange={(e) => handleChange('example_sentence_english', e.target.value)}
              rows={3}
              className={field}
              placeholder={t('cards.exampleTranslationPlaceholder', { defaultValue: 'Enter translation of the example sentence' })}
            />
          </div>

          <div className={modalFooter}>
            <button type="button" onClick={onClose} className={secondaryButton}>
              {t('app.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading || !formData.word.trim() || !formData.english_translation.trim()}
              className={primaryButton}
            >
              {loading ? t('app.saving', { defaultValue: 'Saving...' }) : (card ? t('cards.updateCard', { defaultValue: 'Update Card' }) : t('cards.addCard'))}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
