import React from 'react';
import { useTranslation } from '../contexts/TranslationContext';

// Shared look for every overlay. Tokens come from DESIGN.md (uiarc-style neutrals).
// DESIGN.md has no modal pattern, so the panel follows the study card:
// a white card with a 1px line border on a scrim, no shadow.

export const modalBackdrop =
  'fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4';

export const modalPanel =
  'w-full max-h-[90vh] overflow-y-auto rounded-card border border-line bg-card p-4 sm:p-6';

export const modalTitle = 'font-display text-[24px] font-normal leading-[30px] tracking-[-0.035em] text-ink';

export const fieldLabel = 'mb-1 block text-[13px] font-semibold leading-[18px] text-ink';

// 16px text on fields so iOS does not zoom on focus.
export const field =
  'w-full min-h-11 rounded-control border border-line bg-card px-3 py-2 text-base text-ink placeholder:text-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 disabled:cursor-not-allowed disabled:bg-page disabled:text-subtle';

export const primaryButton =
  'min-h-12 rounded-control bg-accent px-6 font-semibold text-on-accent active:bg-accent-pressed disabled:cursor-not-allowed disabled:opacity-50';

export const secondaryButton =
  'min-h-11 rounded-control border border-line bg-card px-4 font-semibold text-ink active:bg-page';

export const textButton = 'min-h-11 px-2 font-semibold text-accent';

export const meta = 'text-[13px] leading-[18px] text-subtle';

export const notice =
  'rounded-control border border-line bg-page p-3 text-[15px] leading-[22px] text-ink';

export const errorText = 'text-[13px] leading-[18px] text-missed';

// Phone: buttons stack full width, primary on top. Desktop: one row, right aligned.
export const modalActions =
  'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end [&>button]:w-full sm:[&>button]:w-auto';

export const modalFooter = `mt-6 ${modalActions}`;

export function CloseIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

export function ModalHeader({ title, onClose, children, className = 'mb-6' }) {
  const { t } = useTranslation();
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <div className="flex min-w-0 items-center gap-1">
        <h2 className={modalTitle}>{title}</h2>
        {children}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={t('app.close', { defaultValue: 'Close' })}
        className="-me-3 flex h-11 w-11 shrink-0 items-center justify-center text-subtle"
      >
        <CloseIcon />
      </button>
    </div>
  );
}
