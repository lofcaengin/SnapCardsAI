import React from 'react'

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
    <section id="reviews" className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-polynesian_blue-900 mb-4">What Our Users Say</h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {reviews.map((review, index) => (
            <div
              key={index}
              className="bg-white rounded-xl shadow-lg p-8 border border-gray-100 hover:shadow-xl transition-shadow"
            >
              <div className="flex items-center mb-4">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-yellow-400 fill-current" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                ))}
              </div>

              <p className="text-gray-700 mb-6 leading-relaxed italic">"{review.text}"</p>

              <div className="border-t pt-4">
                <p className="font-semibold text-polynesian_blue-900">– {review.author}</p>
                <p className="text-sm text-gray-600">{review.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
