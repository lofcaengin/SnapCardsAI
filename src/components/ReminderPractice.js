import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTransitionNavigate } from '../lib/pageTransition';
import { useTranslation } from '../contexts/TranslationContext';
import { loadReminderQueue, markReminderPresented } from '../services/reminderClient';
import FlashcardPractice from './FlashcardPractice';
import { LoadingState } from './SetViewUI';

export default function ReminderPractice() {
  const { t } = useTranslation();
  const navigate = useTransitionNavigate();
  const [queue, setQueue] = useState(null);
  const [error, setError] = useState('');
  const cards = useMemo(() => (queue || []).map((item) => item.card), [queue]);
  const markPresented = useCallback((item) => {
    const cardId = item.cardId || (item.card && item.card.id);
    if (cardId) Promise.resolve(markReminderPresented(cardId)).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadReminderQueue()
      .then((items) => {
        if (!cancelled) setQueue(items);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message || 'Could not load reminders');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="min-h-screen bg-page px-4 py-8">
        <div className="mx-auto max-w-[480px] rounded-card border border-line bg-card p-6">
          <p className="text-[15px] leading-[22px] text-muted">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-4 min-h-12 w-full rounded-control bg-accent px-6 text-base font-semibold text-on-accent"
          >
            {t('sets.mySets', { defaultValue: 'My Sets' })}
          </button>
        </div>
      </div>
    );
  }

  if (!queue) return <LoadingState t={t} />;

  if (!queue.length) {
    return (
      <div className="min-h-screen bg-page px-4 py-8">
        <div className="mx-auto max-w-[480px] rounded-card border border-line bg-card p-6">
          <h1 className="font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">
            {t('practice.remindersGone', { defaultValue: 'These words are no longer due' })}
          </h1>
          <p className="mt-2 text-[15px] leading-[22px] text-muted">
            {t('practice.remindersGoneDetail', { defaultValue: 'Nothing from this reminder still qualifies for review.' })}
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="mt-4 min-h-12 w-full rounded-control bg-accent px-6 text-base font-semibold text-on-accent"
          >
            {t('sets.mySets', { defaultValue: 'My Sets' })}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page">
      <div className="mx-auto w-full max-w-[480px] px-4 py-4 md:px-8 md:py-8">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="mb-3 text-[13px] font-semibold leading-[18px] text-accent"
        >
          {t('sets.mySets', { defaultValue: 'My Sets' })}
        </button>
        <FlashcardPractice
          cards={cards}
          reminderQueue={queue}
          onPresented={markPresented}
          onComplete={() => navigate('/dashboard')}
        />
      </div>
    </div>
  );
}
