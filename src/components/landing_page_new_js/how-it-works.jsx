import React, { useEffect, useState } from 'react'
import { card, container, display, section, sectionIntro, sectionTitle } from './landing-ui'
import { AreaChart, Area } from '../charts/area-chart'
import { Grid } from '../charts/grid'
import { XAxis } from '../charts/x-axis'
import { ChartTooltip, TooltipContent } from '../charts/tooltip'

// The order is the real order of use, so the steps are numbered.
const steps = [
  {
    title: 'Bring a text',
    body: 'Paste anything you are reading in the language you are learning. No text at hand? Type a topic such as “kitchen utensils” and AI builds a set for you.',
  },
  {
    title: 'Tap the words you want',
    body: 'Each word comes back in its dictionary form with a translation and the sentence it came from. German separable verbs are rebuilt, so “rufe … an” is saved as “anrufen”.',
  },
  {
    title: 'Review when a card is due',
    body: 'Rate each card Knew, Guessed or Missed. A new card returns the next day, and every Knew pushes it further out.',
  },
]

// The gap after each Knew, from src/services/reviewSchedule.js.
const intervals = [1, 3, 7, 14, 30]
const dayLabel = (days) => `${days} ${days === 1 ? 'day' : 'days'}`
// One row per review step. The area chart wants a date per row, so each step
// gets a placeholder date one day apart; the axis shows the step names instead.
const reviewSteps = intervals.map((gap, i) => ({
  date: new Date(2025, 0, 1 + i),
  when: i === 0 ? 'New card' : `Knew ×${i}`,
  gap,
  // Day the card comes back, counted from the day it was added.
  day: intervals.slice(0, i + 1).reduce((sum, n) => sum + n, 0),
}))
const stepLabels = reviewSteps.map((row) => row.when)
// Same order as the <Area> elements: the tooltip colours its dots by position.
const tooltipRows = (point) => [
  { color: 'var(--chart-line-primary)', label: 'Next review in', value: dayLabel(point.gap) },
  { color: 'var(--chart-line-secondary)', label: 'Comes back on', value: `day ${point.day}` },
]

// Phones get a taller chart so the short bars stay readable.
function useNarrow() {
  const query = '(max-width: 639px)'
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches)
  useEffect(() => {
    const list = window.matchMedia?.(query)
    if (!list) return undefined
    const onChange = (e) => setNarrow(e.matches)
    list.addEventListener('change', onChange)
    return () => list.removeEventListener('change', onChange)
  }, [])
  return narrow
}

export function HowItWorks() {
  const narrow = useNarrow()
  return (
    <section id="how" className={`${section} scroll-mt-4`}>
      <div className={container}>
        <h2 className={sectionTitle}>From a page of text to words you keep</h2>
        <p className={sectionIntro}>Three steps, and the app handles the timing.</p>

        <ol className="mt-12 grid gap-3 font-text md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className={`${card} p-6 md:p-8`}>
              <span className="text-[14px] leading-5 text-[#6b7079]">Step {i + 1}</span>
              <h3 className={`${display} mt-6 text-[24px] leading-[1.15] tracking-[-0.035em]`}>{step.title}</h3>
              <p className="mt-3 text-[15px] leading-[1.55] text-[#5b626d]">{step.body}</p>
            </li>
          ))}
        </ol>

        <div className={`${card} mt-3 p-6 font-text md:p-8`}>
          <p className="text-[15px] font-medium leading-[22px] text-[#262931]">
            How reviews spread out when you keep rating a card Knew
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] leading-[18px] text-[#5b626d]" aria-hidden="true">
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--chart-line-primary)]" />
              Days until the next review
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--chart-line-secondary)]" />
              Day the card comes back
            </li>
          </ul>
          {/* The chart is drawn in SVG; the list gives screen readers the same numbers. */}
          <ol className="sr-only">
            {reviewSteps.map((row) => (
              <li key={row.when}>
                {row.when}: next review in {dayLabel(row.gap)}, on day {row.day}
              </li>
            ))}
          </ol>
          <div className="-mx-2 mt-2" aria-hidden="true">
            <AreaChart
              data={reviewSteps}
              aspectRatio={narrow ? '4 / 3' : '5 / 2'}
              margin={{ top: 24, right: 24, bottom: 36, left: 24 }}
            >
              <Grid horizontal />
              <Area dataKey="gap" fill="var(--chart-line-primary)" fillOpacity={0.3} fadeEdges />
              <Area dataKey="day" fill="var(--chart-line-secondary)" fillOpacity={0.3} fadeEdges />
              <XAxis labels={stepLabels} numTicks={5} />
              <ChartTooltip
                dateLabels={stepLabels}
                rows={tooltipRows}
                // The rows' dates are placeholders, so the header names the step instead.
                content={({ point }) => <TooltipContent title={point.when} rows={tooltipRows(point)} />}
              />
            </AreaChart>
          </div>
          <p className="mt-2 text-[13px] leading-[18px] text-[#6b7079]">
            Guessed brings a card back the next day at the same step. Missed brings it back the next day, one step lower.
          </p>
        </div>
      </div>
    </section>
  )
}
