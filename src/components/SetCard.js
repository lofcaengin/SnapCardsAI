import React, { useState, useEffect } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { useAuth } from '../contexts/AuthContext';
import { getSetCards } from '../services/firebaseService';
import { getSetReviewSummary } from '../services/masteryService';
import { reviewStatusText } from '../services/reviewSchedule';

export default function SetCard({ set, onDelete, onClick }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [summary, setSummary] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadReviewStatus() {
      if (!currentUser || !set.id) {
        setSummary(null);
        setFailed(false);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setFailed(false);
        const cards = await getSetCards(set.id);
        const next = await getSetReviewSummary(currentUser.uid, set.id, cards);
        if (!cancelled) setSummary(next);
      } catch (error) {
        console.error('Error loading review status for set card:', error);
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadReviewStatus();
    return () => {
      cancelled = true;
    };
  }, [currentUser, set.id]);

  function handleCardClick(e) {
    // Don't trigger onClick if delete button was clicked
    if (e.target.closest('.delete-button')) {
      return;
    }
    onClick?.(set.id);
  }

  function handleDelete(e) {
    e.stopPropagation();
    onDelete(set.id);
  }

  const languageLabel = t(`languages.${set.language.toLowerCase()}`, { defaultValue: set.language });

  return (
    <div
      className="relative cursor-pointer rounded-card border border-line bg-card p-4"
      onClick={handleCardClick}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-[22px] text-ink">
            {set.name}
          </h3>
          <p className="mt-1 text-[13px] leading-[18px] text-subtle">
            {languageLabel} · {set.cardCount || 0} {t('sets.cardCount', { defaultValue: 'cards' })}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          className="delete-button flex h-11 w-11 shrink-0 items-center justify-center text-missed"
          aria-label={t('app.delete')}
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
      {!loading ? (
        <p className="mt-3 text-[13px] leading-[18px] text-subtle">
          {failed || !summary
            ? t('sets.reviewStatusFailed', { defaultValue: "Couldn't load review status." })
            : reviewStatusText(summary, t).title}
        </p>
      ) : null}
    </div>
  );
}
