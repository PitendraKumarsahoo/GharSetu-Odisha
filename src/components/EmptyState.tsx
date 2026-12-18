import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  primaryAction?: { label: string; to?: string; onClick?: () => void };
  secondaryAction?: { label: string; to?: string; onClick?: () => void };
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  primaryAction,
  secondaryAction,
}) => (
  <div className="surface-architectural rounded-[16px] px-6 py-11 text-center sm:px-10">
    <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-xl bg-gradient-to-br from-[#F1F2FC] to-[#E5E8FA] border border-[#4169F5]/20 text-[#4169F5] shadow-xs">
      <Home className="h-6 w-6" aria-hidden="true" />
    </div>
    <h3 className="mt-4 font-display text-[17px] font-bold text-[#17233D]">{title}</h3>
    <p className="mx-auto mt-1.5 max-w-md text-[13px] sm:text-[14px] text-[#718096] leading-relaxed">
      {description}
    </p>
    {(primaryAction || secondaryAction) && (
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {secondaryAction &&
          (secondaryAction.to ? (
            <Link
              to={secondaryAction.to}
              className="inline-flex items-center justify-center rounded-[10px] border border-[#17233D]/15 bg-[#F7F8FE] px-4.5 py-2 text-[13px] font-semibold text-[#17233D] hover:bg-white hover:border-[#4169F5] hover:text-[#4169F5] transition-colors"
            >
              {secondaryAction.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="inline-flex items-center justify-center rounded-[10px] border border-[#17233D]/15 bg-[#F7F8FE] px-4.5 py-2 text-[13px] font-semibold text-[#17233D] hover:bg-white hover:border-[#4169F5] hover:text-[#4169F5] transition-colors"
            >
              {secondaryAction.label}
            </button>
          ))}
        {primaryAction &&
          (primaryAction.to ? (
            <Link
              to={primaryAction.to}
              className="btn-cta-orange inline-flex items-center justify-center rounded-[10px] px-5 py-2 text-[13px] font-semibold"
            >
              {primaryAction.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="btn-cta-orange inline-flex items-center justify-center rounded-[10px] px-5 py-2 text-[13px] font-semibold"
            >
              {primaryAction.label}
            </button>
          ))}
      </div>
    )}
  </div>
);
