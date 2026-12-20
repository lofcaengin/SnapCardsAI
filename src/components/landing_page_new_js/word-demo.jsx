import React, { useState } from 'react'
import { card as cardBox, focusRing, secondaryButton } from './landing-ui'

// A static example of the real flow: tap a word in a text, get a card, review it.
// The cards mirror what "Add from text" saves: dictionary form, translation,
// the sentence the word came from, and its translation. Nothing is sent anywhere.

const SENTENCE_ONE = 'Die Bank hat unseren Kredit bewilligt.'
const SENTENCE_ONE_EN = 'The bank approved our loan.'
const SENTENCE_TWO = 'Ich rufe dich morgen an, dann prüfen wir die Rechnung.'
const SENTENCE_TWO_EN = 'I’ll call you tomorrow, then we’ll check the invoice.'

const CARDS = {
  Kredit: { front: 'der Kredit', back: 'the loan', native: SENTENCE_ONE, english: SENTENCE_ONE_EN },
  bewilligt: {
    front: 'bewilligen',
    back: 'to approve',
    note: 'Saved as the infinitive of “bewilligt”',
    native: SENTENCE_ONE,
    english: SENTENCE_ONE_EN,
  },
  rufe: {
    front: 'anrufen',
    back: 'to call',
    note: 'Separable verb rebuilt from “rufe … an”',
    native: SENTENCE_TWO,
    english: SENTENCE_TWO_EN,
  },
  prüfen: { front: 'prüfen', back: 'to check', native: SENTENCE_TWO, english: SENTENCE_TWO_EN },
  Rechnung: { front: 'die Rechnung', back: 'the invoice', native: SENTENCE_TWO, english: SENTENCE_TWO_EN },
}

// Each sentence as tokens; a token that is a key in CARDS can be tapped.
const TEXT = [
  ['Die', 'Bank', 'hat', 'unseren', 'Kredit', 'bewilligt.'],
  ['Ich', 'rufe', 'dich', 'morgen', 'an,', 'dann', 'prüfen', 'wir', 'die', 'Rechnung.'],
]

// Detached verb prefixes and the verb they belong to.
const PARTNERS = { an: 'rufe' }

const RATINGS = [
  {
    id: 'knew',
    label: 'Knew',
    result: 'Back tomorrow. Keep knowing it and the gap grows to 3, 7, 14, then 30 days.',
    rest: 'border border-knew-border bg-knew-bg text-knew active:border-knew-pressed-border active:bg-knew-pressed',
    selected: 'border-2 border-knew-pressed-border bg-knew-pressed text-knew',
  },
  {
    id: 'guessed',
    label: 'Guessed',
    result: 'Back tomorrow at the same step.',
    rest: 'border border-guessed-border bg-guessed-bg text-guessed active:border-guessed-pressed-border active:bg-guessed-pressed',
    selected: 'border-2 border-guessed-pressed-border bg-guessed-pressed text-guessed',
  },
  {
    id: 'missed',
    label: 'Missed',
    result: 'Back tomorrow, one step closer to the start.',
    rest: 'border border-missed-border bg-missed-bg text-missed active:border-missed-pressed-border active:bg-missed-pressed',
    selected: 'border-2 border-missed-pressed-border bg-missed-pressed text-missed',
  },
]

function stripPunctuation(token) {
  return token.replace(/[.,]/g, '')
}

export function WordDemo() {
  const [word, setWord] = useState('rufe')
  const [revealed, setRevealed] = useState(false)
  const [rating, setRating] = useState(null)
  const card = CARDS[word]
  const chosen = RATINGS.find((r) => r.id === rating)

  const pick = (key) => {
    setWord(key)
    setRevealed(false)
    setRating(null)
  }

  return (
    <div className="grid w-full gap-3 font-text md:grid-cols-2">
      <div className={`${cardBox} p-5 md:p-8`}>
        <p className="text-[14px] leading-5 text-[#6b7079]">Example text. Tap an underlined word.</p>
        <div className="mt-4 space-y-3 text-[20px] leading-[36px] text-[#262931] md:text-[22px] md:leading-[40px]" lang="de">
          {TEXT.map((sentence, i) => (
            <p key={i}>
              {sentence.map((token, j) => {
                const key = stripPunctuation(token)
                const trailing = token.slice(key.length)
                if (!CARDS[key]) {
                  // The detached prefix of a separable verb lights up with its verb.
                  if (PARTNERS[key] && PARTNERS[key] === word) {
                    return (
                      <span key={j}>
                        <span className="-mx-1 rounded-lg bg-mark-bg px-1 text-mark">{key}</span>
                        {token.slice(key.length)}{' '}
                      </span>
                    )
                  }
                  return <span key={j}>{token} </span>
                }
                const active = key === word
                return (
                  <span key={j}>
                    <button
                      type="button"
                      onClick={() => pick(key)}
                      aria-pressed={active}
                      className={`-mx-1 rounded-lg px-1 transition-colors ${focusRing} ${
                        active
                          ? 'bg-mark text-white'
                          : 'underline decoration-mark decoration-2 underline-offset-[6px] hover:bg-mark-bg'
                      }`}
                    >
                      {key}
                    </button>
                    {trailing}{' '}
                  </span>
                )
              })}
            </p>
          ))}
        </div>
      </div>

      <div className="flex flex-col">
      <div className={`${cardBox} flex-1 p-6`} aria-live="polite">
        <p className="text-[13px] leading-[18px] text-[#6b7079]">German → English</p>

        {!revealed ? (
          <div className="flex min-h-[160px] flex-col items-center justify-center gap-2">
            <p className="text-center font-display text-[40px] leading-[46px] tracking-[-0.04em] text-[#262931]" lang="de">
              {card.front}
            </p>
            {card.note && (
              <p className="text-center text-[13px] leading-[18px] text-subtle">{card.note}</p>
            )}
          </div>
        ) : (
          <div className="py-4">
            <p className="text-center font-display text-[40px] leading-[46px] tracking-[-0.04em] text-[#262931]">{card.back}</p>
            <p className="mt-1 text-center text-[13px] leading-[18px] text-subtle" lang="de">{card.front}</p>
            <div className="mt-5 space-y-3">
              <div>
                <p className="text-[12px] font-semibold leading-4 text-subtle">German</p>
                <p className="text-[15px] leading-[22px] text-ink" lang="de">{card.native}</p>
              </div>
              <div>
                <p className="text-[12px] font-semibold leading-4 text-subtle">English</p>
                <p className="text-[15px] leading-[22px] text-muted">{card.english}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3">
        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className={`${secondaryButton} min-h-12 w-full`}
          >
            Show answer
          </button>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              {RATINGS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRating(r.id)}
                  aria-pressed={rating === r.id}
                  className={`min-h-12 rounded-[14px] px-2 text-[15px] font-medium ${focusRing} ${
                    rating === r.id ? r.selected : r.rest
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <p className="mt-3 min-h-[44px] text-[13px] leading-[18px] text-[#5b626d]" aria-live="polite">
              {chosen ? chosen.result : 'How did it go? Your answer sets when this card comes back.'}
            </p>
          </>
        )}
      </div>
      </div>
    </div>
  )
}
