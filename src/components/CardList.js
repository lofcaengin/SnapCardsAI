import React from 'react';
import { useTranslation } from '../contexts/TranslationContext';

export default function CardList({ cards, onEditCard, onDeleteCard }) {
  const { t } = useTranslation();

  return (
    <div className="mt-8">
      <h2 className="mb-4 font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">
        {t('sets.cards', { defaultValue: 'Cards' })} ({cards.length})
      </h2>
      {cards.length > 0 ? (
        <div className="flex flex-col gap-2">
          {cards.map((card) => (
            <div key={card.id} className="relative rounded-card border border-line bg-card p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-semibold leading-[22px] text-ink">
                    {card.word}
                  </h3>
                  <p className="mt-1 text-[13px] leading-[18px] text-subtle">
                    {card.english_translation}
                  </p>
                  {card.example_sentence_native ? (
                    <p className="mt-2 text-[15px] leading-[22px] text-muted">
                      {card.example_sentence_native}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0">
                  <button
                    type="button"
                    onClick={() => onEditCard(card)}
                    className="flex h-11 w-11 items-center justify-center text-accent"
                    aria-label={t('app.edit')}
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCard(card.id)}
                    className="flex h-11 w-11 items-center justify-center text-missed"
                    aria-label={t('app.delete')}
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-page rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-12 h-12 text-subtle" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-ink mb-2">{t('cards.noCards')}</h3>
          <p className="text-subtle mb-4">{t('cards.addFirstCard', { defaultValue: 'Add your first flashcard to get started!' })}</p>
        </div>
      )}
    </div>
  );
}
