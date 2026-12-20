import React from 'react'
import { card, container, section, sectionTitle } from './landing-ui'

const reviews = [
  {
    text: "I created a flashcard set for 'Kitchen utensils in French' in 2 minutes using AI. Way better than typing everything myself.",
    author: "Fatima",
    role: "home cook learning French",
  },
  {
    text: "The AI-generated example sentences are a game-changer. I actually understand the word in context.",
    author: "Marc",
    role: "German B2 learner",
  },
  {
    text: "It's like Anki, but 10x easier and modern. No setup, just learning.",
    author: "Tim",
    role: "self-studying Japanese",
  },
  {
    text: "I paste TED Talk transcripts, select words, and boom—instant vocab deck. Brilliant.",
    author: "Julia",
    role: "C1 English learner in Poland",
  },
  {
    text: "I speak three languages. This is the first app that doesn't treat non-English speakers as an afterthought.",
    author: "Adem",
    role: "polyglot in Istanbul",
  },
  {
    text: "I teach Spanish and recommend this to my students. The tracking and repetition are excellent.",
    author: "Ana",
    role: "Spanish teacher",
  },
]

export function ReviewsSection() {
  return (
    <section id="reviews" className={`${section} scroll-mt-4`}>
      <div className={container}>
        <h2 className={sectionTitle}>What learners say</h2>
        <ul className="mt-12 grid gap-3 font-text md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((review) => (
            <li key={review.author} className={`${card} flex flex-col p-6 md:p-8`}>
              <div className="mb-4 flex gap-0.5 text-[#262931]" role="img" aria-label="5 out of 5 stars">
                {[0, 1, 2, 3, 4].map((i) => (
                  <svg key={i} viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                    <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
                  </svg>
                ))}
              </div>
              <blockquote className="flex-1 text-[17px] leading-[1.55] text-[#262931]">
                “{review.text}”
              </blockquote>
              <p className="mt-8 text-[15px] font-medium leading-[22px] text-[#262931]">{review.author}</p>
              <p className="text-[14px] leading-5 text-[#6b7079]">{review.role}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
