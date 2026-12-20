import React from 'react'
import { ArrowRight, display, gradientCard, gradientStyle, primaryButton } from './landing-ui'

export function CTASection({ onStart, signedIn }) {
  return (
    <section className="px-4 pb-4 md:px-6 md:pb-6">
      <div
        className={`${gradientCard} mx-auto flex min-h-[420px] max-w-[1408px] flex-col items-center justify-center px-5 py-16 text-center md:min-h-[520px]`}
        style={gradientStyle}
      >
        <h2 className={`${display} mx-auto max-w-[760px] text-[36px] leading-[1.08] md:text-[60px]`}>
          Start with something you are reading this week
        </h2>
        <p className="mx-auto mt-5 max-w-[440px] font-text text-[16px] leading-[1.55] text-[#5b626d] md:text-[18px]">
          Make a free account with your email, paste the text and keep your first words in a couple of minutes.
        </p>
        <button type="button" onClick={onStart} className={`${primaryButton} mt-8`}>
          {signedIn ? 'Open my sets' : 'Create free account'} <ArrowRight />
        </button>
      </div>
    </section>
  )
}
