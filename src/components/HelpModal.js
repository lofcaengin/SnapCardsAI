import React from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { ModalHeader, modalBackdrop, modalFooter, modalPanel, primaryButton } from './ModalParts';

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
    <div className={modalBackdrop} onClick={handleBackdropClick}>
      <div className={`${modalPanel} max-w-md`}>
        <ModalHeader title={title} onClose={onClose} className="mb-4" />

        <div className="text-[15px] leading-[22px] text-muted">
          {children}
        </div>

        <div className={modalFooter}>
          <button type="button" onClick={onClose} className={primaryButton}>
            {t('app.close', { defaultValue: 'Close' })}
          </button>
        </div>
      </div>
    </div>
  );
};

export default HelpModal;
