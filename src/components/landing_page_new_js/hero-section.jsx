import React from 'react'
import { ArrowRight, container, display, gradientCard, gradientStyle, primaryButton, scrollToSection, secondaryButton } from './landing-ui'
import { WordDemo } from './word-demo'

const HEADLINE = ['Flashcards from the texts', 'you actually read.']

export function HeroSection({ onStart, signedIn }) {
  let wordIndex = 0

  return (
    <>
      <section id="top" className="px-4 pt-4 md:px-6 md:pt-6">
        <div
          className={`${gradientCard} mx-auto flex min-h-[560px] max-w-[1408px] flex-col items-center justify-center px-5 py-14 text-center md:min-h-[690px] md:px-6 md:py-24`}
          style={gradientStyle}
        >
          <h1
            aria-label={HEADLINE.join(' ')}
            className={`${display} text-[40px] leading-[1.07] tracking-[-0.055em] sm:text-[52px] md:text-[64px] lg:text-[76px]`}
          >
            {HEADLINE.map((line) => (
              <span key={line} className="block" aria-hidden="true">
                {line.split(' ').map((word) => {
                  const delay = `${(wordIndex++) * 0.06}s`
                  return (
                    <span
                      key={word}
                      className="inline-block animate-word-in motion-reduce:animate-none"
                      style={{ animationDelay: delay }}
                    >
                      {word}&nbsp;
                    </span>
                  )
                })}
              </span>
            ))}
          </h1>

          <div className="animate-fade-up font-text motion-reduce:animate-none">
            <p className="mx-auto mt-6 max-w-[560px] text-[16px] leading-[1.55] text-[#5b626d] md:text-[18px]">
              Paste an article, an email or a transcript and tap the words you want to keep. Each one
              becomes a card with its dictionary form, a translation and the sentence you found it in.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={onStart} className={primaryButton}>
                {signedIn ? 'Open my sets' : 'Create free account'} <ArrowRight />
              </button>
              <a href="#try" onClick={scrollToSection} className={secondaryButton}>
                Try a word <ArrowRight />
              </a>
            </div>
            <p className="mt-5 text-[14px] leading-5 text-[#6b7079]">
              Free plan · 15 languages to study · Works in your browser
            </p>
          </div>
        </div>
      </section>

      <section id="try" className="scroll-mt-4 pb-4 pt-20 md:pt-28">
        <div className={container}>
          <h2 className={`${display} text-[34px] leading-[1.1] md:text-[48px]`}>Tap a word, get a card</h2>
          <p className="mt-4 max-w-[520px] font-text text-[16px] leading-[1.55] text-[#5b626d] md:text-[18px]">
            This is what happens in the app with your own text. Try the verb “rufe”: its prefix sits at the
            end of the sentence, and the card still comes back as “anrufen”.
          </p>
          <div className="mt-10">
            <WordDemo />
          </div>
        </div>
      </section>
    </>
  )
}
