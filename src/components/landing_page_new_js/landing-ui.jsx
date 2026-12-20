// Landing page look modelled on uiarc.dev's marketing site: neutral greys, Geist
// headings with tight tracking, dark 14px-radius buttons and a soft-gradient card
// (gradient stops and type values taken from that site's hero CSS).
// The signed-in app keeps the DESIGN.md tokens; only these pages use this file.

export const container = 'mx-auto w-full max-w-[1248px] px-4 md:px-8'

export const section = 'py-20 md:py-28'

export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16171a]'

// Headings: Geist 400 with tight tracking. Body: Inter.
export const display = 'font-display font-normal tracking-[-0.045em] text-[#262931] text-balance'

export const sectionTitle = `${display} text-[34px] leading-[1.1] md:text-[48px]`

export const sectionIntro = 'mt-4 max-w-[520px] font-text text-[16px] leading-[1.55] text-[#5b626d] md:text-[18px]'

const buttonBase =
  `inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] border px-[18px] font-text text-[15px] font-medium transition-colors motion-reduce:transition-none ${focusRing}`

export const primaryButton = `${buttonBase} border-[#16171a] bg-[#16171a] text-white hover:bg-[#2c2d31] active:opacity-85`

export const secondaryButton = `${buttonBase} border-[#d9d9d9] bg-white text-[#16171a] hover:bg-[#f7f7f7]`

// Cards sit on white with a hairline border and no shadow.
export const card = 'rounded-[20px] border border-[#ececec] bg-white'

// The soft pink / blue / cream wash used by the hero and the closing card.
export const gradientCard =
  'relative overflow-hidden rounded-[24px] border border-[#f4f4f4] md:rounded-[30px]'

export const gradientStyle = {
  background: [
    'radial-gradient(ellipse 32% 42% at 3% 96%, #e9babb 0, transparent 100%)',
    'radial-gradient(ellipse 35% 50% at 95% 5%, #afc7f6 0, transparent 100%)',
    'radial-gradient(ellipse 45% 45% at 50% 110%, #e8d9ad 0, transparent 100%)',
    '#f8f7f5',
  ].join(', '),
}

export const ArrowRight = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
)

// Click handler for in-page links (href="#section"). It scrolls to the section
// and updates the hash in place. A plain hash link would push a new history
// entry without the router state that keeps a signed-in visitor on this page,
// and they would be sent back to their sets.
export function scrollToSection(e) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const id = e.currentTarget.getAttribute('href').slice(1)
  const target = document.getElementById(id)
  if (!target) return
  e.preventDefault()
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  window.history.replaceState(window.history.state, '', `#${id}`)
}
