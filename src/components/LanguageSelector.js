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
        className="md:hidden min-h-11 appearance-none rounded-control border border-line bg-card text-[15px] text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 ps-2 pe-7"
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
        className="hidden md:block min-h-11 appearance-none rounded-control border border-line bg-card text-[15px] text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 ps-3 pe-9"
        aria-label="Select language"
      >
        {availableLanguages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.flag} {lang.nativeName}
          </option>
        ))}
      </select>
      
      <div className="pointer-events-none absolute inset-y-0 end-0 flex items-center px-2 text-subtle">
        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
          <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
        </svg>
      </div>
    </div>
  );
};

export default LanguageSelector;
