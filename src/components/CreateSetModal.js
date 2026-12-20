import React, { useState } from 'react';
import { languages } from '../utils/languageUtils';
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

export default function CreateSetModal({ onClose, onCreateSet }) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState(languages[0]);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    
    if (!name.trim()) return;
    
    setLoading(true);
    
    try {
      await onCreateSet({
        name: name.trim(),
        language: selectedLanguage.name,
        languageCode: selectedLanguage.code
      });
    } catch (error) {
      console.error('Error creating set:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={modalBackdrop}>
      <div className={`${modalPanel} max-w-md`}>
        <ModalHeader title={t('sets.createNewSet')} onClose={onClose} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="setName" className={fieldLabel}>
              {t('sets.setName')}
            </label>
            <input
              type="text"
              id="setName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={field}
              placeholder={t('sets.setNamePlaceholder', { defaultValue: 'Enter set name' })}
            />
          </div>

          <div>
            <label htmlFor="language" className={fieldLabel}>
              {t('sets.targetLanguage')}
            </label>
            <select
              id="language"
              value={selectedLanguage.code}
              onChange={(e) => {
                const lang = languages.find(l => l.code === e.target.value);
                setSelectedLanguage(lang);
              }}
              className={field}
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </option>
              ))}
            </select>
          </div>

          <div className={modalFooter}>
            <button type="button" onClick={onClose} className={secondaryButton}>
              {t('app.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className={primaryButton}
            >
              {loading ? t('sets.creating', { defaultValue: 'Creating...' }) : t('sets.createSet')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
