import React from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { availableLanguages } from '../translations';

/**
 * Reusable language selector component that shows only flags on mobile
 * and both flags and language names on larger screens
 */
const LanguageSelector = () => {
  const { language, setLanguage } = useTranslation();

  return (
    <div className="relative">
      {/* Mobile version - flags only */}
      <select 
        value={language} 
        onChange={(e) => setLanguage(e.target.value)}
        className="md:hidden appearance-none bg-white border border-gray-300 rounded-md py-2 text-sm focus:outline-none focus:ring-2 focus:ring-polynesian_blue focus:border-polynesian_blue pl-2 pr-6"
        title={availableLanguages.find(lang => lang.code === language)?.nativeName}
        aria-label="Select language"
      >
        {availableLanguages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.flag}
          </option>
        ))}
      </select>
      
      {/* Desktop version - flags and language names */}
      <select 
        value={language} 
        onChange={(e) => setLanguage(e.target.value)}
        className="hidden md:block appearance-none bg-white border border-gray-300 rounded-md py-2 text-sm focus:outline-none focus:ring-2 focus:ring-polynesian_blue focus:border-polynesian_blue pl-3 pr-8"
      >
        {availableLanguages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.flag} {lang.nativeName}
          </option>
        ))}
      </select>
      
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-700">
        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
          <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
        </svg>
      </div>
    </div>
  );
};

export default LanguageSelector;
