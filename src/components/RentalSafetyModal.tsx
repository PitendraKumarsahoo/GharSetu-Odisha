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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/45 p-4 backdrop-blur-sm"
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
      <div className="relative w-full max-w-[540px] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[18px] border border-[#E8EAF0] bg-white p-5 sm:p-6 shadow-[0_28px_70px_-15px_rgba(23,32,51,0.22)] text-[#172033]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[3px] rounded-t-[18px] bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#F58A35]"
        />
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pt-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F58A35]/30 bg-[#FFF2E8] text-[#F58A35]">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0DAB9A]">
                GharSetu Odisha Safety Notice
              </p>
              <h2
                id="rental-safety-modal-title"
                className="font-display text-[17px] sm:text-[20px] font-bold tracking-tight text-[#172033]"
              >
                Stay Safe While Renting
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close safety notice"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] text-[#64748B] transition-colors hover:bg-[#F5F3FF] hover:text-[#172033] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5146E5]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Explanatory Intro */}
        <p
          id="rental-safety-modal-desc"
          className="mt-4 text-[13px] sm:text-[14px] font-medium leading-relaxed text-[#172033]"
        >
          Never send money or share sensitive information before verifying the property and owner.
        </p>

        {/* Warning Points */}
        <div className="mt-4 rounded-[12px] border border-[#F58A35]/25 bg-[#FFF2E8]/75 p-4">
          <h3 className="text-[12px] font-bold text-[#172033]">
            Be careful if someone asks for:
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[12px] sm:text-[13px] text-[#64748B] marker:text-[#F58A35]">
            {WARNING_POINTS.map((point) => (
              <li key={point} className="leading-snug text-[#172033]/85">
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-3.5 text-[12px] sm:text-[13px] leading-relaxed text-[#64748B]">
          Always visit the property, verify the owner or listing details, and discuss payment terms
          clearly before transferring money.
        </p>

        {/* Actions */}
        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <Link
            to="/safety"
            onClick={handleDismiss}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#E8EAF0] bg-white px-4 py-2 text-[13px] font-semibold text-[#172033] transition-colors hover:border-[#5146E5] hover:text-[#5146E5] whitespace-nowrap"
          >
            Learn Safety Tips
          </Link>

          <button
            ref={primaryButtonRef}
            type="button"
            onClick={handleDismiss}
            className="btn-gradient-primary inline-flex min-h-[42px] items-center justify-center rounded-xl px-6 py-2 text-[13px] font-semibold whitespace-nowrap"
          >
            I Understand
          </button>
        </div>

        {/* Disclaimer */}
        <div className="mt-4 border-t border-[#E8EAF0] pt-3">
          <p className="text-[11px] leading-relaxed text-[#64748B]">
            Safety reminder: We do not guarantee the authenticity of every property or owner. Always
            verify details independently before making any payment.
          </p>
        </div>
      </div>
    </div>
  );
};
