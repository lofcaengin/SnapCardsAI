import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import LanguageSelector from './LanguageSelector';
import { useTransitionNavigate } from '../lib/pageTransition';
import { DEMO_MODE } from '../demo/demoMode';

const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

function CrownIcon(props) {
  return (
    <svg fill="currentColor" viewBox="0 0 20 20" aria-hidden="true" {...props}>
      <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L10 6.477 6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" clipRule="evenodd" />
    </svg>
  );
}

// Account button with a small menu: who is signed in, the plan, and Sign Out.
function AccountMenu({ email, isPremium, onSignOut }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const initial = (email || '?').trim().charAt(0).toUpperCase();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('app.account')}
        className={`flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-[15px] font-semibold text-ink active:bg-page ${focusRing}`}
      >
        {initial}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute end-0 top-full z-40 mt-2 w-64 rounded-card border border-line bg-card p-2"
        >
          <div className="px-3 py-2">
            <p className="truncate text-[15px] font-semibold leading-[22px] text-ink" title={email}>
              {email}
            </p>
            {DEMO_MODE && (
              <p className="mt-0.5 text-[13px] leading-[18px] text-subtle">
                Demo account. Your changes stay in this browser and reset when you sign out.
              </p>
            )}
            {isPremium && (
              <p className="mt-0.5 flex items-center gap-1 text-[13px] leading-[18px] text-subtle">
                <CrownIcon className="h-4 w-4" />
                {t('premium.buttonText', { defaultValue: 'Premium' })}
              </p>
            )}
          </div>
          <div className="my-1 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            onClick={onSignOut}
            className={`flex min-h-11 w-full items-center rounded-control px-3 text-start text-[15px] font-semibold text-ink hover:bg-page ${focusRing}`}
          >
            {t('auth.signOut')}
          </button>
        </div>
      )}
    </div>
  );
}

export default function AppHeader({ email, isPremium, onPremium, onSignOut }) {
  const { t } = useTranslation();
  const navigate = useTransitionNavigate();

  // The logo opens the landing page. Signed-in visitors to / are normally sent
  // on to their sets, so the link says it wants the landing page itself.
  const openLanding = (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate('/', { state: { landing: true } });
  };

  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex h-16 max-w-[720px] items-center justify-between gap-3 px-4 md:px-8">
        <a
          href="/"
          onClick={openLanding}
          aria-label="SnapCardsAI home page"
          className={`-m-1 flex min-h-11 min-w-0 items-center gap-2 rounded-control p-1 ${focusRing}`}
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent text-[13px] font-bold text-on-accent"
          >
            S
          </span>
          <span className="hidden truncate text-[18px] font-bold tracking-[-0.01em] text-ink min-[360px]:inline" translate="no">SnapCardsAI</span>
        </a>

        <div className="flex shrink-0 items-center gap-2">
          {!isPremium && (
            <button
              type="button"
              onClick={onPremium}
              aria-label={t('premium.buttonText', { defaultValue: 'Premium' })}
              className={`flex min-h-11 items-center gap-1.5 rounded-control border border-line bg-card px-3 text-[15px] font-semibold text-ink active:bg-page sm:px-4 ${focusRing}`}
            >
              <CrownIcon className="h-5 w-5 text-accent" />
              <span className="hidden sm:inline">{t('premium.buttonText', { defaultValue: 'Premium' })}</span>
            </button>
          )}
          <LanguageSelector />
          <AccountMenu email={email} isPremium={isPremium} onSignOut={onSignOut} />
        </div>
      </div>
    </header>
  );
}
