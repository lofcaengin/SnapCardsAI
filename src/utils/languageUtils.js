// Language utilities for the flashcard application

// List of supported languages with their codes and flag emojis
export const languages = [
  { name: 'German', code: 'de', flag: '🇩🇪' },
  { name: 'Spanish', code: 'es', flag: '🇪🇸' },
  { name: 'French', code: 'fr', flag: '🇫🇷' },
  { name: 'Italian', code: 'it', flag: '🇮🇹' },
  { name: 'Portuguese', code: 'pt', flag: '🇵🇹' },
  { name: 'Russian', code: 'ru', flag: '🇷🇺' },
  { name: 'Chinese', code: 'zh', flag: '🇨🇳' },
  { name: 'Japanese', code: 'ja', flag: '🇯🇵' },
  { name: 'Korean', code: 'ko', flag: '🇰🇷' },
  { name: 'Arabic', code: 'ar', flag: '🇸🇦' },
  { name: 'Dutch', code: 'nl', flag: '🇳🇱' },
  { name: 'Swedish', code: 'sv', flag: '🇸🇪' },
  { name: 'Norwegian', code: 'no', flag: '🇳🇴' },
  { name: 'Danish', code: 'da', flag: '🇩🇰' },
  { name: 'Finnish', code: 'fi', flag: '🇫🇮' }
];

/**
 * Get the flag emoji for a language name
 * @param {string} languageName - The name of the language
 * @returns {string} - The flag emoji or a default globe emoji
 */
export function getLanguageFlag(languageName) {
  const language = languages.find(lang => lang.name === languageName);
  return language?.flag || '🌐';
}

/**
 * Get language information by name
 * @param {string} languageName - The name of the language
 * @returns {Object|null} - The language object or null if not found
 */
export function getLanguageByName(languageName) {
  return languages.find(lang => lang.name === languageName) || null;
}

/**
 * Get default language (first in the list)
 * @returns {Object} - The default language object
 */
export function getDefaultLanguage() {
  return languages[0];
}
