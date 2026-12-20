import React from 'react'
import {
  ArrowRight,
  container,
  display,
  gradientStyle,
  primaryButton,
  secondaryButton,
  section,
  sectionIntro,
  sectionTitle,
} from './landing-ui'

// Limits match netlify/functions/usageLimits.js (3 / 30 credits, 20 / 50 word prompts,
// 30 / 300 words per import, one free use per set) and PracticeOptions.js, where shuffle
// and reverse direction are Premium only. The price matches premium.monthlyPrice.
const FREE = [
  'As many sets and hand-written cards as you like',
  '3 AI-made sets and 3 text imports every 30 days',
  'Up to 30 words from each text',
  'Review on the 1, 3, 7, 14 and 30 day schedule',
]

const PREMIUM = [
  '30 AI-made sets and 30 text imports every 30 days',
  'Up to 300 words from each text',
  'AI prompts up to 50 words, and more than one AI run per set',
  'Shuffle cards and practise in the reverse direction',
]

const Check = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-[3px] shrink-0">
    <path d="M20 6 9 17l-5-5" />
  </svg>
)

function PlanList({ items }) {
  return (
    <ul className="mb-10 mt-8 space-y-3 border-t border-[#e4e4e4] pt-8 text-[15px] leading-[1.5] text-[#3f444d]">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <Check />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

function Price({ amount, unit }) {
  return (
    <p className="mt-8 flex items-baseline gap-3">
      <span className={`${display} text-[64px] leading-none tabular-nums tracking-[-0.06em] md:text-[88px]`}>{amount}</span>
      <span className="text-[16px] text-[#5b626d]">{unit}</span>
    </p>
  )
}

const tag = 'inline-flex rounded-[8px] border border-[#ececec] bg-white px-[10px] py-1 text-[13px] font-medium text-[#262931]'

export function PricingSection({ onStart, signedIn }) {
  return (
    <section id="pricing" className={`${section} scroll-mt-4`}>
      <div className={container}>
        <div className="text-center">
          <h2 className={`${sectionTitle} md:text-[64px]`}>Free to start, Premium for more</h2>
          <p className={`${sectionIntro} mx-auto`}>
            Every account starts on the free plan. Premium raises the AI and text limits and adds two practice options.
          </p>
        </div>

        <div className="mx-auto mt-14 grid max-w-[1080px] gap-2 rounded-[28px] border border-[#ececec] bg-white p-2 font-text md:grid-cols-[1fr_1.25fr]">
          <div className="flex flex-col rounded-[22px] p-6 md:p-10">
            <span className={`${tag} self-start bg-[#f7f7f7]`}>Free</span>
            <h3 className={`${display} mt-5 text-[26px] leading-[1.15] tracking-[-0.035em]`}>For your first texts</h3>
            <Price amount="€0" unit="per month" />
            <p className="mt-3 text-[14px] text-[#6b7079]">Sign up with an email address. No card needed.</p>
            <PlanList items={FREE} />
            <button type="button" onClick={onStart} className={`${secondaryButton} mt-auto min-h-12 w-full`}>
              {signedIn ? 'Open my sets' : 'Create free account'} <ArrowRight />
            </button>
          </div>

          <div className="flex flex-col rounded-[22px] border border-[#f4f4f4] p-6 md:p-10" style={gradientStyle}>
            <span className={`${tag} self-start`}>Premium</span>
            <h3 className={`${display} mt-5 text-[26px] leading-[1.15] tracking-[-0.035em] md:text-[34px]`}>More AI, longer texts</h3>
            <Price amount="€4,99" unit="per month" />
            <p className="mt-3 text-[14px] text-[#5b626d]">Credits refill every 30 days.</p>
            <PlanList items={PREMIUM} />
            <button type="button" onClick={onStart} className={`${primaryButton} mt-auto min-h-12 w-full`}>
              {signedIn ? 'Upgrade in the app' : 'Start free, upgrade in the app'} <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
