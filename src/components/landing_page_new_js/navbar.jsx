import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTransitionNavigate } from '../../lib/pageTransition'
import { useAuth } from '../../contexts/AuthContext'
import { ArrowRight, container, focusRing, primaryButton, scrollToSection, secondaryButton } from './landing-ui'

const links = [
  { href: '#how', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#reviews', label: 'Reviews' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
]

const sectionIds = links.map((link) => link.href.slice(1))

// Scroll spy: the section whose top has passed just under the sticky header.
// Returns null above the first section (the hero).
function useActiveSection(ids) {
  const [active, setActive] = useState(null)
  // While a click scrolls the page, hold the clicked section so the pill
  // does not hop through every section on the way.
  const heldUntil = useRef(0)
  const hold = (id) => {
    heldUntil.current = Date.now() + 1200
    setActive(id)
  }

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      if (Date.now() < heldUntil.current) return
      const line = 120 // header height plus a little
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      let current = null
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) current = id
      }
      if (atBottom && current) current = ids[ids.length - 1]
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const release = () => {
      heldUntil.current = 0
      onScroll()
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('scrollend', release)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('scrollend', release)
    }
  }, [ids])

  return [active, hold]
}

// White pill behind the active link, from the transitions-ds "Tabs sliding"
// recipe: it slides between links; it snaps (no tween) when it first appears
// and on resize, and fades out above the first section.
function useSlidingPill(navRef, pillRef, active) {
  const shown = useRef(false)
  useLayoutEffect(() => {
    const nav = navRef.current
    const pill = pillRef.current
    if (!nav || !pill) return undefined
    const place = (animate) => {
      const link = active && nav.querySelector(`a[href="#${active}"]`)
      if (!link) {
        pill.style.opacity = '0'
        shown.current = false
        return
      }
      const snap = !animate || !shown.current
      if (snap) pill.style.transition = 'none'
      pill.style.transform = `translateX(${link.offsetLeft}px)`
      pill.style.width = `${link.offsetWidth}px`
      if (snap) {
        void pill.offsetWidth
        pill.style.transition = ''
      }
      pill.style.opacity = '1'
      shown.current = true
    }
    place(true)
    const onResize = () => place(false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [navRef, pillRef, active])
}

export function Navbar({ onLogin, onSignup }) {
  const { currentUser } = useAuth()
  const navigate = useTransitionNavigate()
  const [active, hold] = useActiveSection(sectionIds)
  const navRef = useRef(null)
  const pillRef = useRef(null)
  useSlidingPill(navRef, pillRef, active)

  return (
    <header className="sticky top-0 z-40 border-b border-[#f4f4f4] bg-white/85 font-text backdrop-blur-md supports-[not(backdrop-filter:blur(1px))]:bg-white">
      <div className={`${container} flex h-[72px] items-center justify-between gap-4`}>
        <a href="#top" onClick={scrollToSection} className={`flex shrink-0 items-center gap-2 rounded-[10px] ${focusRing}`}>
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#16171a] text-[13px] font-semibold text-white"
          >
            S
          </span>
          <span translate="no" className="font-display text-[18px] font-medium tracking-[-0.03em] text-[#16171a]">SnapCardsAI</span>
        </a>

        <nav
          ref={navRef}
          aria-label="Page sections"
          className="relative hidden items-center gap-[3px] rounded-[14px] border border-[#f4f4f4] bg-[#f7f7f7] p-1 lg:flex"
        >
          <span ref={pillRef} aria-hidden="true" className="nav-pill" />
          {links.map((link) => {
            const isActive = active === link.href.slice(1)
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  scrollToSection(e)
                  if (e.defaultPrevented) hold(link.href.slice(1))
                }}
                aria-current={isActive ? 'location' : undefined}
                className={`nav-link relative z-[1] inline-flex min-h-9 items-center rounded-[9px] px-[13px] text-[14px] ${
                  isActive ? 'text-[#16171a]' : 'text-[#5e5e5e] hover:text-[#16171a]'
                } ${focusRing}`}
              >
                {link.label}
              </a>
            )
          })}
        </nav>

        {currentUser ? (
          <button type="button" onClick={() => navigate('/dashboard')} className={primaryButton}>
            Open my sets <ArrowRight />
          </button>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={onLogin} className={secondaryButton}>
              Log in
            </button>
            <button type="button" onClick={onSignup} className={`${primaryButton} hidden sm:inline-flex`}>
              Create free account
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
