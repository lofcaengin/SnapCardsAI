import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { useAuth } from '../contexts/AuthContext';
import { getSetMasteryStatus, recordScheduledReview } from '../services/masteryService';
import {
  buildPracticeQueue,
  queueAfterResponse,
  reviewDirection,
} from '../services/reviewSchedule';

const CARD_MIN = 240;
const FLIP_MS = 500;

function readRotateY(transform) {
  if (!transform || transform === 'none') return 0;
  const match = transform.match(/matrix3d\(([^)]+)\)/);
  if (!match) return 0;
  const values = match[1].split(',').map((part) => Number(part.trim()));
  const degrees = Math.atan2(values[8], values[0]) * (180 / Math.PI);
  return degrees < 0 ? degrees + 360 : degrees;
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createReviewId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `review-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function AnswerBody({ answer, source, native, english, nativeLabel, englishLabel, measure = false }) {
  return (
    <div>
      <h2 className="w-full break-words text-center font-display text-[40px] font-normal leading-[46px] tracking-[-0.04em] text-ink">
        {answer}
      </h2>
      {source ? (
        measure ? (
          <div className="measure-source mt-2 text-center text-[13px] leading-[18px] text-subtle" data-source={source} />
        ) : (
          <div className="mt-2 text-center text-[13px] leading-[18px] text-subtle">{source}</div>
        )
      ) : null}
      <div className="mt-4 text-left">
        {native ? (
          <div className="mt-3">
            <div className="text-xs font-semibold leading-4 text-subtle">{nativeLabel}</div>
            <p className="mt-1 text-[15px] leading-[22px] text-ink">{native}</p>
          </div>
        ) : null}
        {english ? (
          <div className="mt-3">
            <div className="text-xs font-semibold leading-4 text-subtle">{englishLabel}</div>
            <p className="mt-1 text-[15px] leading-[22px] text-muted">{english}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function FlashcardPractice({
  cards,
  onComplete,
  onPracticeAll,
  setId,
  setName,
  setLanguage,
  options = {},
  reminderQueue = null,
  onPresented,
}) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const userId = currentUser ? currentUser.uid : null;
  const [queue, setQueue] = useState([]);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [queueError, setQueueError] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState('front');
  const [fromHeight, setFromHeight] = useState(CARD_MIN);
  const [targetHeight, setTargetHeight] = useState(CARD_MIN);
  const [lockedHeight, setLockedHeight] = useState(CARD_MIN);
  const [turnSettled, setTurnSettled] = useState(false);
  const [heightSettled, setHeightSettled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [results, setResults] = useState({
    knew: 0,
    guessed: 0,
    missed: 0,
    cardResults: []
  });
  const shellRef = useRef(null);
  const rotatorRef = useRef(null);
  const measureRef = useRef(null);
  const saveLock = useRef(false);
  const reviewIdRef = useRef(null);

  useEffect(() => {
    saveLock.current = false;
    reviewIdRef.current = null;
  }, [currentIndex]);

  useEffect(() => {
    let cancelled = false;
    async function loadQueue() {
      if (!userId || (!setId && !reminderQueue)) {
        setQueueError(true);
        setLoadingQueue(false);
        return;
      }
      setLoadingQueue(true);
      setQueueError(false);
      try {
        if (cancelled) return;
        saveLock.current = false;
        reviewIdRef.current = null;
        if (reminderQueue) {
          setQueue(reminderQueue
            .filter((item) => item && item.card && item.card.word)
            .map((item) => ({ ...item, early: false, isRetry: false })));
        } else {
        const records = await getSetMasteryStatus(userId, setId);
        if (cancelled) return;
        const focused = options.focusCardId
          ? cards.find((card) => card.id === options.focusCardId)
          : null;
        setQueue(focused
          ? [{ card: focused, early: false, isRetry: false }]
          : buildPracticeQueue(cards, records, {
            now: new Date(),
            direction: reviewDirection(options.swapLanguages),
            practiceAll: Boolean(options.practiceAll),
            shuffle: Boolean(options.shuffleCards),
          }));
        }
        setCurrentIndex(0);
        setPhase('front');
        setTurnSettled(false);
        setHeightSettled(false);
        setLockedHeight(CARD_MIN);
        setResults({ knew: 0, guessed: 0, missed: 0, cardResults: [] });
        setSaveError(false);
      } catch (error) {
        console.error('Error loading review queue:', error);
        if (!cancelled) setQueueError(true);
      } finally {
        if (!cancelled) setLoadingQueue(false);
      }
    }
    loadQueue();
    return () => {
      cancelled = true;
    };
  }, [userId, setId, cards, options.swapLanguages, options.practiceAll, options.shuffleCards, options.focusCardId, reminderQueue]);

  useEffect(() => {
    if (!reminderQueue || loadingQueue) return;
    const shown = queue[currentIndex];
    if (shown && shown.card && shown.card.word) {
      if (onPresented) onPresented(shown);
      return;
    }
    if (!queue.length) return;
    if (currentIndex < queue.length - 1) setCurrentIndex(currentIndex + 1);
    else onComplete(results);
  }, [reminderQueue, loadingQueue, queue, currentIndex, onPresented, onComplete, results]);

  useEffect(() => {
    if (phase !== 'flipping') return undefined;
    let frame = 0;
    const openBack = () => {
      if (targetHeight > fromHeight) setPhase('expanding');
    };
    const tick = () => {
      const transform = rotatorRef.current
        ? window.getComputedStyle(rotatorRef.current).transform
        : 'none';
      if (readRotateY(transform) >= 90) {
        openBack();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const timer = window.setTimeout(() => {
      openBack();
      setTurnSettled(true);
    }, FLIP_MS + 40);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [phase, fromHeight, targetHeight]);

  useEffect(() => {
    if (phase !== 'expanding') return undefined;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setLockedHeight(targetHeight));
    });
    const timer = window.setTimeout(() => setHeightSettled(true), 280);
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      window.clearTimeout(timer);
    };
  }, [phase, targetHeight]);

  useEffect(() => {
    if (phase === 'front' || phase === 'back') return undefined;
    const heightReady = targetHeight <= fromHeight || heightSettled;
    if (turnSettled && heightReady) setPhase('back');
    return undefined;
  }, [phase, turnSettled, heightSettled, targetHeight, fromHeight]);

  const item = queue[currentIndex];
  const currentCard = item ? item.card : null;

  async function handleResponse(response) {
    if (saveLock.current || phase !== 'back' || !item || !currentCard) return;
    saveLock.current = true;
    setSaving(true);
    setSaveError(false);
    try {
        if (!item.isRetry && !item.early) {
        const targetSetId = item.setId || setId;
        if (!userId || !targetSetId) throw new Error('Missing review target');
        if (!reviewIdRef.current) reviewIdRef.current = createReviewId();
        await recordScheduledReview(userId, targetSetId, item.card.id, {
          direction: item.direction || reviewDirection(options.swapLanguages),
          rating: response,
          reviewId: reviewIdRef.current,
          reviewedAt: new Date(),
        });
      }
    } catch (error) {
      console.error('Error saving scheduled review:', error);
      saveLock.current = false;
      setSaving(false);
      setSaveError(true);
      return;
    }

    const updatedResults = {
      ...results,
      [response]: results[response] + 1,
      cardResults: [
        ...results.cardResults,
        {
          cardId: currentCard.id,
          response,
          timestamp: new Date()
        }
      ]
    };
    const nextQueue = queueAfterResponse(queue, currentIndex, response);
    setResults(updatedResults);
    setPhase('front');
    setTurnSettled(false);
    setHeightSettled(false);
    setLockedHeight(CARD_MIN);
    setSaving(false);
    if (nextQueue !== queue) setQueue(nextQueue);
    if (currentIndex < nextQueue.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onComplete(updatedResults);
    }
  }

  if (loadingQueue) {
    return <div className="text-muted">{t('app.loading')}</div>;
  }

  if (queueError) {
    return (
      <div className="text-muted">
        {t('practice.queueFailed', { defaultValue: "Couldn't load this review queue." })}
      </div>
    );
  }

  if (!reminderQueue && !cards.length) {
    return <div className="text-muted">{t('app.noCardsAvailable', { defaultValue: 'No cards available for practice' })}</div>;
  }

  if (!currentCard) {
    return (
      <div className="w-full" data-set-id={setId || undefined}>
        <div className="font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">{setName}</div>
        <div className="mt-4 rounded-card border border-line bg-card p-6">
          <h2 className="font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">
            {t('practice.nothingDue', { defaultValue: 'Nothing due' })}
          </h2>
          <p className="mt-2 text-[15px] leading-[22px] text-muted">
            {t('practice.nothingDueDetail', { defaultValue: 'These cards come back on their review day.' })}
          </p>
          {onPracticeAll ? (
            <button
              type="button"
              onClick={onPracticeAll}
              className="mt-4 min-h-12 w-full rounded-control bg-accent px-6 text-base font-semibold text-on-accent active:bg-accent-pressed"
            >
              {t('practice.practiceAll', { defaultValue: 'Practice all' })}
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const reverse = item.direction ? item.direction === 'reverse' : Boolean(options.swapLanguages);
  const prompt = reverse ? currentCard.english_translation : currentCard.word;
  const answer = reverse ? currentCard.word : currentCard.english_translation;
  const progress = (queue.length > 0 ? ((currentIndex + 1) / queue.length) * 100 : 0);

  function reveal() {
    if (phase !== 'front') return;
    const from = shellRef.current?.offsetHeight || CARD_MIN;
    const to = Math.max(from, measureRef.current?.offsetHeight || from);
    setFromHeight(from);
    setTargetHeight(to);
    setLockedHeight(from);
    setTurnSettled(false);
    setHeightSettled(to <= from);
    setPhase(prefersReducedMotion() ? 'back' : 'flipping');
  }

  function onFlipEnd(event) {
    if (event.propertyName !== 'transform') return;
    if (readRotateY(window.getComputedStyle(event.currentTarget).transform) < 170) return;
    setTurnSettled(true);
  }

  function onHeightEnd(event) {
    if (event.propertyName !== 'height') return;
    setHeightSettled(true);
  }

  const answerProps = {
    answer,
    source: prompt,
    native: currentCard.example_sentence_native,
    english: currentCard.example_sentence_english,
    nativeLabel: item.setLanguage || setLanguage || 'German',
    englishLabel: 'English'
  };

  const ratingClass = {
    knew: 'border-knew-border bg-knew-bg text-knew active:border-knew-pressed-border active:bg-knew-pressed',
    guessed: 'border-guessed-border bg-guessed-bg text-guessed active:border-guessed-pressed-border active:bg-guessed-pressed',
    missed: 'border-missed-border bg-missed-bg text-missed active:border-missed-pressed-border active:bg-missed-pressed'
  };

  return (
    <div className="w-full" data-set-id={setId || undefined}>
      <div className="flex items-baseline justify-between gap-2">
        <div className="font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink">{item.setName || setName}</div>
        <div className="text-[13px] leading-[18px] text-subtle">
          {currentIndex + 1} of {queue.length}
        </div>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-track">
        <div className="h-1 rounded-full bg-accent" style={{ width: `${progress}%` }} />
      </div>

      <div className="relative mt-4">
        <div className="perspective-1000">
          <div
            ref={shellRef}
            onTransitionEnd={onHeightEnd}
            className="relative"
            style={{
              height: phase === 'front' || phase === 'back' ? undefined : lockedHeight,
              minHeight: CARD_MIN,
              transition: phase === 'expanding' ? 'height 200ms ease-out' : 'none'
            }}
          >
            <div
              ref={rotatorRef}
              onTransitionEnd={onFlipEnd}
              className={`transform-style-preserve-3d relative h-full min-h-[240px] ${phase !== 'front' ? 'rotate-y-180' : ''} ${phase === 'flipping' || phase === 'expanding' ? 'transition-transform duration-500 ease' : ''}`}
            >
              <div className={`backface-hidden flex min-h-[240px] items-center justify-center rounded-card border border-line bg-card p-6 ${phase === 'front' ? 'relative' : 'absolute inset-0'}`}>
                <h2 className="w-full break-words text-center font-display text-[40px] font-normal leading-[46px] tracking-[-0.04em] text-ink">
                  {prompt}
                </h2>
              </div>
              {phase !== 'front' ? (
                <div className={`backface-hidden rotate-y-180 overflow-hidden rounded-card border border-line bg-card p-6 ${phase === 'back' ? 'relative' : 'absolute inset-0'}`}>
                  <AnswerBody {...answerProps} />
                </div>
              ) : null}
            </div>
          </div>
        </div>
        {phase === 'front' ? (
          <div
            ref={measureRef}
            className="pointer-events-none absolute left-0 right-0 top-0"
            style={{ visibility: 'hidden' }}
            aria-hidden="true"
          >
            <div className="box-border min-h-[240px] rounded-card border border-line bg-card p-6">
              <AnswerBody {...answerProps} measure />
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-4 min-h-12">
        {phase === 'back' ? (
          <div className="flex gap-2">
            {['knew', 'guessed', 'missed'].map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => handleResponse(id)}
                disabled={saving}
                className={`min-h-12 flex-1 rounded-control border px-2 text-[13px] font-semibold leading-4 disabled:opacity-100 ${ratingClass[id]}`}
              >
                {t(`practice.${id}`, { defaultValue: id === 'knew' ? 'Knew' : id === 'guessed' ? 'Guessed' : 'Missed' })}
              </button>
            ))}
          </div>
        ) : (
          <button
            type="button"
            onClick={reveal}
            disabled={phase !== 'front'}
            className="min-h-12 w-full rounded-control bg-accent px-6 text-base font-semibold text-on-accent active:bg-accent-pressed disabled:opacity-100"
          >
            {t('practice.showAnswer', { defaultValue: 'Show answer' })}
          </button>
        )}
      </div>
      {saveError ? (
        <p className="mt-2 text-[13px] leading-[18px] text-missed">
          {t('practice.saveFailed', { defaultValue: "Couldn't save this review. Try again." })}
        </p>
      ) : null}
    </div>
  );
}
