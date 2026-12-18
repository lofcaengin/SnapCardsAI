import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getSetMasteryStatus } from '../services/masteryService';
import { describeCardReview } from '../services/reviewSchedule';
import { useTranslation } from '../contexts/TranslationContext';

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
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-polynesian_blue mx-auto"></div>
          <p className="text-center mt-4">{t('app.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-polynesian_blue">
            {t('progress.title', { defaultValue: 'Progress Overview' })}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="text-lg font-semibold mb-3">{t('progress.summary', { defaultValue: 'Summary Overview' })}</h3>
          {failed ? (
            <p className="text-sm text-gray-600">
              {t('sets.reviewStatusFailed', { defaultValue: "Couldn't load review status." })}
            </p>
          ) : (
            <>
              {dueCount === 0 && newCount === 0 ? (
                <p className="text-sm text-gray-600 mb-4">
                  {t('progress.nothingDue', { defaultValue: 'Nothing is due right now.' })}
                </p>
              ) : null}
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-white p-3 rounded-lg border">
                  <div className="font-bold text-xl">{dueCount}</div>
                  <div className="text-sm text-gray-600">{t('progress.due', { defaultValue: 'Due' })}</div>
                </div>
                <div className="bg-white p-3 rounded-lg border">
                  <div className="font-bold text-xl">{newCount}</div>
                  <div className="text-sm text-gray-600">{t('progress.new', { defaultValue: 'New' })}</div>
                </div>
                <div className="bg-white p-3 rounded-lg border">
                  <div className="font-bold text-xl">{scheduledCount}</div>
                  <div className="text-sm text-gray-600">{t('progress.scheduled', { defaultValue: 'Scheduled' })}</div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('progress.filter', { defaultValue: 'Filter' })}
            </label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-white border border-gray-300 rounded-md py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-polynesian_blue focus:border-polynesian_blue"
            >
              <option value="all">{t('progress.filterAll', { defaultValue: 'All Words' })}</option>
              <option value="due">{t('progress.filterDue', { defaultValue: 'Due' })}</option>
              <option value="new">{t('progress.filterNew', { defaultValue: 'New' })}</option>
              <option value="scheduled">{t('progress.filterScheduled', { defaultValue: 'Scheduled' })}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('progress.sortBy', { defaultValue: 'Sort By' })}
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white border border-gray-300 rounded-md py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-polynesian_blue focus:border-polynesian_blue"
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
              <div key={timing} className="border rounded-lg overflow-hidden">
                <div className="bg-gray-50 px-4 py-3 border-b">
                  <h3 className="font-semibold text-gray-800">{title}</h3>
                </div>
                <div className="divide-y">
                  {sortedCards.filter((card) => card.forward.timing === timing).map((card) => (
                    <div key={card.id} className="p-4">
                      <h4 className="font-medium text-polynesian_blue">{card.word}</h4>
                      <p className="text-gray-600 text-sm">{card.english_translation}</p>
                      <p className="text-xs text-gray-500 mt-1">{statusLine(card.forward)}</p>
                      {card.forward.lastRating ? (
                        <p className="text-xs text-gray-500 mt-1">
                          {t('progress.lastRating', {
                            rating: ratingLabel(card.forward.lastRating),
                            defaultValue: 'Last rating: {rating}',
                          })}
                        </p>
                      ) : null}
                      {card.reverse.timing !== 'new' ? (
                        <p className="text-xs text-gray-500 mt-1">
                          {t('progress.swapStatus', {
                            status: statusLine(card.reverse),
                            defaultValue: 'Swapped: {status}',
                          })}
                        </p>
                      ) : null}
                    </div>
                  ))}
                  {sortedCards.filter((card) => card.forward.timing === timing).length === 0 ? (
                    <div className="p-4 text-center text-gray-500">{empty}</div>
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
