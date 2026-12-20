import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getSetMasteryStatus } from '../services/masteryService';
import { describeCardReview } from '../services/reviewSchedule';
import { useTranslation } from '../contexts/TranslationContext';
import { ModalHeader, errorText, field, fieldLabel, modalBackdrop, modalPanel } from './ModalParts';

function formatReviewDate(date) {
  if (!date || Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString();
}

export default function ProgressView({ setId, cards = [], onClose }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('alphabetical');

  useEffect(() => {
    let cancelled = false;
    async function loadReviewStatus() {
      if (!currentUser || !setId || !cards.length) {
        setRecords({});
        setFailed(false);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setFailed(false);
        const data = await getSetMasteryStatus(currentUser.uid, setId);
        if (!cancelled) setRecords(data);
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
  }, [currentUser, setId, cards]);

  const now = new Date();
  const processedCards = cards.map((card) => {
    const record = records[card.id] || {};
    const forward = describeCardReview(record, 'forward', now);
    const reverse = describeCardReview(record, 'reverse', now);
    return { ...card, forward, reverse };
  });

  const filteredCards = processedCards.filter((card) => {
    if (filter === 'all') return true;
    return card.forward.timing === filter;
  });

  const sortedCards = [...filteredCards].sort((a, b) => {
    if (sortBy === 'due') {
      if (!a.forward.dueAt) return 1;
      if (!b.forward.dueAt) return -1;
      return a.forward.dueAt - b.forward.dueAt;
    }
    if (sortBy === 'last-reviewed') {
      if (!a.forward.lastReviewedAt) return 1;
      if (!b.forward.lastReviewedAt) return -1;
      return b.forward.lastReviewedAt - a.forward.lastReviewedAt;
    }
    return a.word.localeCompare(b.word);
  });

  const dueCount = processedCards.filter((card) => card.forward.timing === 'due').length;
  const newCount = processedCards.filter((card) => card.forward.timing === 'new').length;
  const scheduledCount = processedCards.filter((card) => card.forward.timing === 'scheduled').length;

  function ratingLabel(rating) {
    if (rating === 'knew') return t('practice.knew');
    if (rating === 'guessed') return t('practice.guessed');
    if (rating === 'missed') return t('practice.missed');
    return rating;
  }

  function statusLine(info) {
    if (info.timing === 'new') {
      return t('progress.firstReview', { defaultValue: 'Ready for a first scheduled review' });
    }
    if (info.timing === 'due') return t('progress.dueNow', { defaultValue: 'Due now' });
    return t('progress.nextReview', {
      date: formatReviewDate(info.dueAt),
      defaultValue: 'Next review: {date}',
    });
  }

  const sections = [
    ['due', t('progress.dueWords', { defaultValue: 'Due' }), t('progress.noDueWords', { defaultValue: 'Nothing is due' })],
    ['new', t('progress.newWords', { defaultValue: 'New' }), t('progress.noNewWords', { defaultValue: 'No cards are waiting for a first review' })],
    ['scheduled', t('progress.scheduledWords', { defaultValue: 'Scheduled' }), t('progress.noScheduledWords', { defaultValue: 'No cards are scheduled ahead' })],
  ];

  if (loading) {
    return (
      <div className={modalBackdrop}>
        <div className={`${modalPanel} max-w-[720px]`}>
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-accent"></div>
          <p className="mt-4 text-center text-[15px] leading-[22px] text-muted">{t('app.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={modalBackdrop}>
      <div className={`${modalPanel} max-w-[720px]`}>
        <ModalHeader
          title={t('progress.title', { defaultValue: 'Progress Overview' })}
          onClose={onClose}
        />

        <div className="mb-6">
          <h3 className="mb-3 text-base font-semibold leading-[22px] text-ink">{t('progress.summary', { defaultValue: 'Summary Overview' })}</h3>
          {failed ? (
            <p className={errorText}>
              {t('sets.reviewStatusFailed', { defaultValue: "Couldn't load review status." })}
            </p>
          ) : (
            <>
              {dueCount === 0 && newCount === 0 ? (
                <p className="mb-3 text-[15px] leading-[22px] text-muted">
                  {t('progress.nothingDue', { defaultValue: 'Nothing is due right now.' })}
                </p>
              ) : null}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-control bg-page p-3">
                  <div className="font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">{dueCount}</div>
                  <div className="text-[13px] leading-[18px] text-subtle">{t('progress.due', { defaultValue: 'Due' })}</div>
                </div>
                <div className="rounded-control bg-page p-3">
                  <div className="font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">{newCount}</div>
                  <div className="text-[13px] leading-[18px] text-subtle">{t('progress.new', { defaultValue: 'New' })}</div>
                </div>
                <div className="rounded-control bg-page p-3">
                  <div className="font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">{scheduledCount}</div>
                  <div className="text-[13px] leading-[18px] text-subtle">{t('progress.scheduled', { defaultValue: 'Scheduled' })}</div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="mb-6 flex flex-wrap gap-4">
          <div>
            <label className={fieldLabel}>
              {t('progress.filter', { defaultValue: 'Filter' })}
            </label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className={`${field} w-auto`}
            >
              <option value="all">{t('progress.filterAll', { defaultValue: 'All Words' })}</option>
              <option value="due">{t('progress.filterDue', { defaultValue: 'Due' })}</option>
              <option value="new">{t('progress.filterNew', { defaultValue: 'New' })}</option>
              <option value="scheduled">{t('progress.filterScheduled', { defaultValue: 'Scheduled' })}</option>
            </select>
          </div>

          <div>
            <label className={fieldLabel}>
              {t('progress.sortBy', { defaultValue: 'Sort By' })}
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className={`${field} w-auto`}
            >
              <option value="alphabetical">{t('progress.sortAlphabetical', { defaultValue: 'Alphabetical' })}</option>
              <option value="due">{t('progress.sortDue', { defaultValue: 'Due date' })}</option>
              <option value="last-reviewed">{t('progress.sortLastReviewed', { defaultValue: 'Last Reviewed' })}</option>
            </select>
          </div>
        </div>

        <div className="space-y-6">
          {sections.map(([timing, title, empty]) => (
            filter === 'all' || filter === timing ? (
              <div key={timing} className="overflow-hidden rounded-card border border-line">
                <div className="border-b border-line bg-page px-4 py-3">
                  <h3 className="text-base font-semibold leading-[22px] text-ink">{title}</h3>
                </div>
                <div className="divide-y divide-line">
                  {sortedCards.filter((card) => card.forward.timing === timing).map((card) => (
                    <div key={card.id} className="p-4">
                      <h4 className="text-base font-semibold leading-[22px] text-ink">{card.word}</h4>
                      <p className="text-[15px] leading-[22px] text-muted">{card.english_translation}</p>
                      <p className="mt-1 text-[13px] leading-[18px] text-subtle">{statusLine(card.forward)}</p>
                      {card.forward.lastRating ? (
                        <p className="mt-1 text-[13px] leading-[18px] text-subtle">
                          {t('progress.lastRating', {
                            rating: ratingLabel(card.forward.lastRating),
                            defaultValue: 'Last rating: {rating}',
                          })}
                        </p>
                      ) : null}
                      {card.reverse.timing !== 'new' ? (
                        <p className="mt-1 text-[13px] leading-[18px] text-subtle">
                          {t('progress.swapStatus', {
                            status: statusLine(card.reverse),
                            defaultValue: 'Swapped: {status}',
                          })}
                        </p>
                      ) : null}
                    </div>
                  ))}
                  {sortedCards.filter((card) => card.forward.timing === timing).length === 0 ? (
                    <div className="p-4 text-center text-[15px] leading-[22px] text-subtle">{empty}</div>
                  ) : null}
                </div>
              </div>
            ) : null
          ))}
        </div>
      </div>
    </div>
  );
}
