import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getSetReviewSummary } from '../services/masteryService';
import { reviewStatusText } from '../services/reviewSchedule';
import { useTranslation } from '../contexts/TranslationContext';

export default function MasteryProgressBar({ setId, cards = [], refreshTrigger = 0 }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadReviewStatus() {
      if (!currentUser || !setId || !cards.length) {
        setSummary(null);
        setFailed(false);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setFailed(false);
        const next = await getSetReviewSummary(currentUser.uid, setId, cards);
        if (!cancelled) setSummary(next);
      } catch (error) {
        console.error('Error loading review status:', error);
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadReviewStatus();
    return () => {
      cancelled = true;
    };
  }, [currentUser, setId, cards, refreshTrigger]);

  if (!cards.length) return null;
  if (loading) return null;
  if (failed || !summary) {
    return (
      <p className="mt-2 text-[13px] leading-[18px] text-subtle">
        {t('sets.reviewStatusFailed', { defaultValue: "Couldn't load review status." })}
      </p>
    );
  }

  const status = reviewStatusText(summary, t);
  if (status.empty) {
    return (
      <div className="mt-2 rounded-card border border-line bg-card px-4 py-3">
        <p className="text-base font-semibold leading-[22px] text-ink">{status.title}</p>
        <p className="mt-1 text-[13px] leading-[18px] text-subtle">{status.detail}</p>
      </div>
    );
  }

  return (
    <p className="mt-2 text-[13px] leading-[18px] text-subtle">{status.title}</p>
  );
}
