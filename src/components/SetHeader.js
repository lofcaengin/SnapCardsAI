import React, { useState } from 'react';
import { useTransitionNavigate } from '../lib/pageTransition';
import { useTranslation } from '../contexts/TranslationContext';
import LanguageSelector from './LanguageSelector';

export default function SetHeader({ set, onUpdateSetName, cardCount }) {
  const { t } = useTranslation();
  const navigate = useTransitionNavigate();
  const [isEditingSetName, setIsEditingSetName] = useState(false);
  const [setName, setSetName] = useState(set?.name || '');

  // Update local state when set prop changes
  React.useEffect(() => {
    if (set?.name) {
      setSetName(set.name);
    }
  }, [set]);

  function handleUpdateSetName() {
    if (!setName.trim()) return;
    onUpdateSetName(setName.trim());
    setIsEditingSetName(false);
  }

  function startEditingSetName() {
    setSetName(set?.name || '');
    setIsEditingSetName(true);
  }

  const languageLabel = set?.language
    ? t(`languages.${set.language.toLowerCase()}`, { defaultValue: set.language })
    : '';

  return (
    <header>
      <div className="mx-auto w-full max-w-[720px] px-4 py-4 md:px-8">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="mb-2 text-[13px] font-semibold leading-[18px] text-accent"
        >
          {t('app.back')}
        </button>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {isEditingSetName ? (
              <input
                type="text"
                value={setName}
                onChange={(e) => setSetName(e.target.value)}
                onBlur={handleUpdateSetName}
                onKeyPress={(e) => e.key === 'Enter' && handleUpdateSetName()}
                className="w-full border-b border-line bg-transparent font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink focus:outline-none"
                autoFocus
              />
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">
                  {set?.name || t('sets.flashcardSet', { defaultValue: 'Flashcard Set' })}
                </h1>
                <button
                  type="button"
                  onClick={startEditingSetName}
                  className="flex h-11 w-11 items-center justify-center text-subtle"
                  aria-label={t('app.edit')}
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </div>
            )}
            <p className="mt-1 text-[13px] leading-[18px] text-muted">
              {languageLabel}{languageLabel ? ' · ' : ''}{cardCount} {t('sets.cardCount')}
            </p>
          </div>
          <LanguageSelector />
        </div>
      </div>
    </header>
  );
}
