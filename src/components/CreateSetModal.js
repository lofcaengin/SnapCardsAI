import React, { useState } from 'react';
import { languages } from '../utils/languageUtils';
import { useTranslation } from '../contexts/TranslationContext';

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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-polynesian_blue">{t('sets.createNewSet')}</h2>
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
          <div>
            <label htmlFor="setName" className="block text-sm font-medium text-gray-700 mb-1">
              {t('sets.setName')}
            </label>
            <input
              type="text"
              id="setName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-polynesian_blue"
              placeholder={t('sets.setNamePlaceholder', { defaultValue: 'Enter set name' })}
            />
          </div>

          <div>
            <label htmlFor="language" className="block text-sm font-medium text-gray-700 mb-1">
              {t('sets.targetLanguage')}
            </label>
            <select
              id="language"
              value={selectedLanguage.code}
              onChange={(e) => {
                const lang = languages.find(l => l.code === e.target.value);
                setSelectedLanguage(lang);
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-polynesian_blue"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </option>
              ))}
            </select>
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
              disabled={loading || !name.trim()}
              className="flex-1 px-4 py-2 bg-polynesian_blue text-white rounded-md hover:bg-polynesian_blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? t('sets.creating', { defaultValue: 'Creating...' }) : t('sets.createSet')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
