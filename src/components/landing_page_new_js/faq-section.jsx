import React from 'react'

// SVG Icon Component
const ChevronDown = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M6 9l6 6 6-6" />
  </svg>
)

const faqs = [
  {
    question: "Can I learn any language with this app?",
    answer: "Yes. The AI supports nearly all modern languages and dialects.",
  },
  {
    question: "Do I have to create all flashcards manually?",
    answer: "Not at all. You can use our AI to generate sets by topic or extract cards from your own text.",
  },
  {
    question: "Is there spaced repetition?",
    answer: "Yes. Cards are scheduled to help you master words over time, based on your performance.",
  },
  {
    question: "Can I organize different sets for different topics?",
    answer: "Absolutely. Group your vocabulary however you want—exam prep, slang, business, travel.",
  },
  {
    question: "Will I see example sentences?",
    answer: "Yes. AI-generated flashcards include contextual sentences in both your native and target language.",
  },
]

export function FAQSection() {
  return (
    <section id="faq" className="py-20 bg-gradient-to-br from-polynesian_blue-50 to-moonstone-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-polynesian_blue-900 mb-4">Frequently Asked Questions</h2>
        </div>

        <div className="max-w-3xl mx-auto space-y-6">
          {faqs.map((faq, index) => (
            <div key={index} className="bg-white rounded-xl shadow-lg border border-gray-100">
              <div className="p-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-polynesian_blue-900 pr-8">{faq.question}</h3>
                  <ChevronDown className="w-6 h-6 text-gray-400 flex-shrink-0" />
                </div>
                <p className="text-gray-700 leading-relaxed">{faq.answer}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
