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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/70 p-4 backdrop-blur-sm"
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
      <div className="relative w-full max-w-[540px] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[18px] border border-[#17233D]/12 bg-white p-5 sm:p-6 shadow-[0_24px_60px_-15px_rgba(16,27,53,0.45)] text-[#17233D]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 rounded-t-[18px] bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#F28A35]"
        />
        {/* Header with Warning Icon and Close Button */}
        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F28A35]/30 bg-[#F28A35]/10 text-[#C26216]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4169F5]">
                GharSetu Odisha Safety Notice
              </p>
              <h2
                id="rental-safety-modal-title"
                className="font-display text-[17px] sm:text-[20px] font-bold tracking-tight text-[#17233D]"
              >
                Stay Safe While Renting
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close safety notice"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#17233D]/12 text-[#718096] transition-colors hover:bg-[#F1F2FC] hover:text-[#17233D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4169F5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Explanatory Intro */}
        <p
          id="rental-safety-modal-desc"
          className="mt-4 text-[13px] sm:text-[14px] font-medium leading-relaxed text-[#17233D]"
        >
          Never send money or share sensitive information before verifying the property and owner.
        </p>

        {/* Warning Points separated cleanly by hairline divider */}
        <div className="mt-4 rounded-[12px] border border-[#17233D]/8 bg-[#F7F8FE] p-4">
          <h3 className="text-[12px] font-semibold text-[#17233D]">
            Be careful if someone asks for:
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12px] sm:text-[13px] text-[#17233D]/85 marker:text-[#F28A35]">
            {WARNING_POINTS.map((point) => (
              <li key={point} className="leading-snug">
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Safe Next-Step Guidance */}
        <p className="mt-3.5 text-[12px] sm:text-[13px] leading-relaxed text-[#718096]">
          Always visit the property, verify the owner or listing details, and discuss payment terms
          clearly before transferring money.
        </p>

        {/* Primary & Secondary Actions */}
        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/safety"
            onClick={handleDismiss}
            className="inline-flex min-h-[42px] items-center justify-center rounded-[10px] border border-[#17233D]/15 bg-[#F7F8FE] px-4 py-2 text-[13px] font-medium text-[#17233D] transition-colors hover:bg-white hover:border-[#4169F5] hover:text-[#4169F5] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4169F5]"
          >
            Learn Safety Tips
          </Link>

          <button
            ref={primaryButtonRef}
            type="button"
            onClick={handleDismiss}
            className="btn-gradient-primary inline-flex min-h-[42px] items-center justify-center rounded-[10px] px-6 py-2 text-[13px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4169F5]"
          >
            I Understand
          </button>
        </div>

        {/* Disclaimer Footer */}
        <div className="mt-4 border-t border-[#17233D]/10 pt-3">
          <p className="text-[11px] leading-relaxed text-[#718096]">
            Safety reminder: We do not guarantee the authenticity of every property or owner. Always
            verify details independently before making any payment.
          </p>
        </div>
      </div>
    </div>
  );
};
