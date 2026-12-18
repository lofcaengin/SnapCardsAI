import React from 'react';
import { useTranslation } from '../contexts/TranslationContext';

/**
 * Modal component for displaying help information
 * @param {Object} props - Component props
 * @param {Function} props.onClose - Function to call when closing the modal
 * @param {string} props.title - Title of the help modal
 * @param {React.ReactNode} props.children - Content of the help modal
 */
const HelpModal = ({ onClose, title, children }) => {
  const { t } = useTranslation();

  // Close modal when clicking outside the content area
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="text-gray-700">
          {children}
        </div>
        
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-polynesian_blue text-white rounded-md hover:bg-polynesian_blue-600 transition-colors"
          >
            {t('app.close', { defaultValue: 'Close' })}
          </button>
        </div>
      </div>
    </div>
  );
};

export default HelpModal;
