import React from 'react'
import { container, focusRing, section, sectionTitle } from './landing-ui'

const ChevronDown = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M6 9l6 6 6-6" />
  </svg>
)

// Answers follow the limits enforced in netlify/functions/usageLimits.js
// and the schedule in src/services/reviewSchedule.js.
const faqs = [
  {
    question: 'Is it free?',
    answer:
      'Yes. On the free plan you can make as many sets and hand-written cards as you like. AI help is counted in credits: 3 AI-generated sets and 3 text imports of up to 30 words each, refilled every 30 days. Premium raises those limits.',
  },
  {
    question: 'Which languages can I study?',
    answer:
      'German, Spanish, French, Italian, Portuguese, Russian, Chinese, Japanese, Korean, Arabic, Dutch, Swedish, Norwegian, Danish and Finnish.',
  },
  {
    question: 'Where do the translations come from?',
    answer:
      'An AI model translates each word together with the sentence it appears in, so you get the meaning that fits that sentence. If a card is not quite right, you can edit it.',
  },
  {
    question: 'How does the review schedule work?',
    answer:
      'A new card comes back the next day. Each time you rate it Knew, the gap grows to 3, 7, 14 and then 30 days. Guessed and Missed bring it back the next day, and Missed also moves it one step lower.',
  },
  {
    question: 'Does it work on my phone?',
    answer:
      'Yes, in any modern browser. On iPhone you can add it to your Home Screen so it opens like an app, and turn on reminders for difficult words.',
  },
]

export function FAQSection() {
  return (
    <section id="faq" className={`${section} scroll-mt-4`}>
      <div className={`${container} grid gap-10 lg:grid-cols-[1fr_680px] lg:gap-16`}>
        <h2 className={`${sectionTitle} max-w-[420px] self-start lg:sticky lg:top-8`}>Questions</h2>
        <div className="divide-y divide-[#ececec] border-y border-[#ececec] font-text">
          {faqs.map((faq) => (
            <details key={faq.question} className="group">
              <summary
                className={`flex min-h-[72px] cursor-pointer list-none items-center justify-between gap-4 rounded-[10px] py-5 text-[18px] font-medium leading-[26px] text-[#262931] [&::-webkit-details-marker]:hidden ${focusRing}`}
              >
                {faq.question}
                <ChevronDown className="h-5 w-5 shrink-0 text-[#6b7079] transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <p className="-mt-1 max-w-[600px] pb-6 text-[16px] leading-[1.6] text-[#5b626d]">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
