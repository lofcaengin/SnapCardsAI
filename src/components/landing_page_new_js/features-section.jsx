import React from 'react'
import { container, display, section, sectionTitle } from './landing-ui'

const features = [
  {
    title: '15 languages to study',
    body: 'German, Spanish, French, Italian, Portuguese, Russian, Chinese, Japanese, Korean, Arabic, Dutch, Swedish, Norwegian, Danish and Finnish.',
  },
  {
    title: 'An app in your own language',
    body: 'Use the app in English, Turkish, Ukrainian, German, Spanish, French, Italian, Portuguese, Russian or Arabic. Words you pick from a text are translated into the language the app is set to.',
  },
  {
    title: 'A set for each part of your life',
    body: 'Keep business German apart from travel Spanish. Every set shows which cards are new, due today or scheduled for later.',
  },
  {
    title: 'Cards you can fix',
    body: 'Edit any word, translation or example sentence, or write a card by hand when you already know what you want.',
  },
  {
    title: 'Reminders for the words you keep missing',
    body: 'Add the app to your Home Screen and turn on reminders. A notification brings back a word you have struggled with.',
  },
]

export function FeaturesSection() {
  return (
    <section id="features" className={`${section} scroll-mt-4 border-y border-[#ececec] bg-[#f7f7f7]`}>
      <div className={`${container} grid gap-10 lg:grid-cols-[1fr_680px] lg:gap-16`}>
        <h2 className={`${sectionTitle} max-w-[420px] self-start lg:sticky lg:top-8`}>What else is in the app</h2>
        <ul className="divide-y divide-[#e4e4e4] border-y border-[#e4e4e4] font-text">
          {features.map((feature) => (
            <li key={feature.title} className="py-6">
              <h3 className={`${display} text-[22px] leading-[1.2] tracking-[-0.03em]`}>{feature.title}</h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-[#5b626d]">{feature.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
