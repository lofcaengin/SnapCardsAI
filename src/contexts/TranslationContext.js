import React, { createContext, useContext, useState, useEffect } from 'react';
import translations, { availableLanguages } from '../translations';

// Default to English or browser language if available
const getBrowserLanguage = () => {
  const browserLang = navigator.language?.split('-')[0] || 'en';
  return availableLanguages.some(lang => lang.code === browserLang) ? browserLang : 'en';
};

const getStoredLanguage = () => {
  try {
    return localStorage.getItem('uiLanguage') || getBrowserLanguage();
  } catch (error) {
    return 'en';
  }
};

// Create the context
const TranslationContext = createContext();

export const TranslationProvider = ({ children }) => {
  const [language, setLanguage] = useState(getStoredLanguage());
  const [translationData, setTranslationData] = useState(translations[language] || translations.en);

  // Update translations when language changes
  useEffect(() => {
    setTranslationData(translations[language] || translations.en);
    try {
      localStorage.setItem('uiLanguage', language);
    } catch (error) {
      console.error('Failed to save language preference:', error);
    }
  }, [language]);

  // Translation function with variable substitution
  const t = (key, options = {}) => {
    // Extract variables and defaultValue from options
    const { defaultValue, ...variables } = options;
    
    // Split the key by dots to access nested properties
    const keys = key.split('.');
    let value = translationData;
    
    // Navigate through the object using the keys
    for (const k of keys) {
      if (value && Object.prototype.hasOwnProperty.call(value, k)) {
        value = value[k];
      } else {
        // Key not found, return defaultValue if provided, otherwise the key itself
        console.warn(`Translation key not found: ${key}, language: ${language}`);
        return defaultValue !== undefined ? defaultValue : key;
      }
    }
    
    // If the value is not a string or is empty, return defaultValue if provided, otherwise the key
    if (typeof value !== 'string' || value === '') {
      console.warn(`Translation value is not a string or is empty for key: ${key}, language: ${language}`);
      return defaultValue !== undefined ? defaultValue : key;
    }
    
    // If the value is the same as the key, it might be a missing translation
    // In this case, use the defaultValue if provided
    if (value === key && defaultValue !== undefined) {
      return defaultValue;
    }
    
    // Replace variables in the string
    let result = value;
    Object.entries(variables).forEach(([varName, varValue]) => {
      result = result.replace(new RegExp(`{${varName}}`, 'g'), varValue);
    });
    
    return result;
  };

  return (
    <TranslationContext.Provider value={{ language, setLanguage, t, availableLanguages }}>
      {children}
    </TranslationContext.Provider>
  );
};

// Custom hook to use the translation context
export const useTranslation = () => {
  const context = useContext(TranslationContext);
  if (!context) {
    throw new Error('useTranslation must be used within a TranslationProvider');
  }
  return context;
};
