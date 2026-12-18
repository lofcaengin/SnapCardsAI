import React from 'react'

// SVG Icon Components
const X = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
)

const Check = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
)

const comparisons = [
  {
    problem: "Tired of building flashcards manually",
    solution: "Just paste a text—get instant, example-rich cards",
  },
  {
    problem: "Most apps lock you into fixed word lists",
    solution: "You choose your words, your sets, your topics",
  },
  {
    problem: "Translation quality is poor or missing",
    solution: "AI-native examples in both your language and target language",
  },
  {
    problem: "Progress tracking is generic",
    solution: "You see mastery per card, per set, and overall",
  },
  {
    problem: "No support for niche topics or dialects",
    solution: "Study car parts in Turkish, or medical Spanish—your call",
  },
]

export function WhySection() {
  return (
    <section id="why" className="py-20 bg-gradient-to-br from-gray-50 to-polynesian_blue-50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-polynesian_blue-900 mb-4">Why use SnapCardsAI?</h2>
        </div>

        <div className="max-w-4xl mx-auto space-y-8">
          {comparisons.map((item, index) => (
            <div key={index} className="bg-white rounded-xl shadow-lg p-8 border border-gray-100">
              <div className="grid md:grid-cols-2 gap-8">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <X className="w-5 h-5 text-red-500" />
                  </div>
                  <p className="text-gray-700 font-medium">{item.problem}</p>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-yellow_green-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <Check className="w-5 h-5 text-yellow_green-600" />
                  </div>
                  <p className="text-gray-700 font-medium">{item.solution}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
