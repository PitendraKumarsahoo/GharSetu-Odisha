import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert, X } from 'lucide-react';
import {
  acknowledgeRentalSafety,
  hasAcknowledgedRentalSafety,
} from '../lib/localPreferences';

const WARNING_POINTS = [
  'Advance payment before you visit or verify the property',
  '"Registration", "gate pass", "visit", or other suspicious charges',
  'OTP, UPI PIN, ATM PIN, card details, or banking passwords',
  'Urgent payment because another tenant is supposedly waiting',
  'Payment to an unknown person who claims to represent the owner',
];

export interface RentalSafetyModalProps {
  open?: boolean;
  onClose?: () => void;
  storageKey?: string;
}

export const RentalSafetyModal: React.FC<RentalSafetyModalProps> = ({
  open,
  onClose,
  storageKey,
}) => {
  const location = useLocation();
  const isControlled = typeof open === 'boolean';
  const [internalOpen, setInternalOpen] = useState<boolean>(() => {
    if (storageKey) {
      try {
        return localStorage.getItem(storageKey) !== 'true';
      } catch {
        return true;
      }
    }
    return !hasAcknowledgedRentalSafety();
  });
  const primaryButtonRef = useRef<HTMLButtonElement | null>(null);

  const shouldRender = isControlled
    ? Boolean(open)
    : internalOpen && location.pathname !== '/safety';

  const handleDismiss = () => {
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, 'true');
      } catch {
        // Ignore storage errors
      }
    } else {
      acknowledgeRentalSafety();
    }
    if (!isControlled) {
      setInternalOpen(false);
    }
    onClose?.();
  };

  useEffect(() => {
    if (!shouldRender) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      primaryButtonRef.current?.focus();
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [shouldRender]);

  if (!shouldRender) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rental-safety-modal-title"
      aria-describedby="rental-safety-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleDismiss();
        }
      }}
    >
      <div className="relative w-full max-w-[560px] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-[#E5DFD3] bg-white p-5 sm:p-7 shadow-[0_24px_60px_-15px_rgba(7,30,54,0.35)] text-slate-900">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 rounded-t-2xl bg-gradient-to-r from-[#0F3D6E] via-[#C89B54] to-[#EA580C]"
        />
        {/* Header with Warning Icon and Close Button */}
        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0F3D6E]">
                GharSetu Odisha Safety Notice
              </p>
              <h2
                id="rental-safety-modal-title"
                className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900"
              >
                Stay Safe While Renting
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close safety notice"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D6E]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Explanatory Intro */}
        <p
          id="rental-safety-modal-desc"
          className="mt-4 text-sm sm:text-[15px] font-medium leading-relaxed text-slate-800"
        >
          Never send money or share sensitive information before verifying the property and owner.
        </p>

        {/* Warning Points separated cleanly by hairline divider */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <h3 className="text-xs font-semibold text-slate-900">
            Be careful if someone asks for:
          </h3>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs sm:text-sm text-slate-700 marker:text-amber-700">
            {WARNING_POINTS.map((point) => (
              <li key={point} className="leading-snug">
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Safe Next-Step Guidance */}
        <p className="mt-4 text-xs sm:text-sm leading-relaxed text-slate-600">
          Always visit the property, verify the owner or listing details, and discuss payment terms
          clearly before transferring money.
        </p>

        {/* Primary & Secondary Actions */}
        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/safety"
            onClick={handleDismiss}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#0F3D6E] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D6E]"
          >
            Learn Safety Tips
          </Link>

          <button
            ref={primaryButtonRef}
            type="button"
            onClick={handleDismiss}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0F3D6E] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B2E54] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D6E]"
          >
            I Understand
          </button>
        </div>

        {/* Disclaimer Footer */}
        <div className="mt-5 border-t border-slate-100 pt-3.5">
          <p className="text-[11px] sm:text-xs leading-relaxed text-slate-500">
            Safety reminder: We do not guarantee the authenticity of every property or owner. Always
            verify details independently before making any payment.
          </p>
        </div>
      </div>
    </div>
  );
};
