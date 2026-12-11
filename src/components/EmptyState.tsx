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
  <div className="surface-architectural rounded-2xl px-6 py-12 text-center sm:px-12">
    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#F6F3EC] to-[#EFEAE0] border border-[#E5DFD3] text-[#0F3D6E] shadow-xs">
      <Home className="h-6 w-6" aria-hidden="true" />
    </div>
    <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{title}</h3>
    <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 leading-relaxed">{description}</p>
    {(primaryAction || secondaryAction) && (
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {secondaryAction &&
          (secondaryAction.to ? (
            <Link
              to={secondaryAction.to}
              className="inline-flex items-center justify-center rounded-lg border border-[#E5DFD3] bg-[#F6F3EC] px-5 py-2.5 text-sm font-semibold text-[#0F3D6E] hover:bg-white hover:border-[#0F3D6E] transition-colors"
            >
              {secondaryAction.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="inline-flex items-center justify-center rounded-lg border border-[#E5DFD3] bg-[#F6F3EC] px-5 py-2.5 text-sm font-semibold text-[#0F3D6E] hover:bg-white hover:border-[#0F3D6E] transition-colors"
            >
              {secondaryAction.label}
            </button>
          ))}
        {primaryAction &&
          (primaryAction.to ? (
            <Link
              to={primaryAction.to}
              className="inline-flex items-center justify-center rounded-lg bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgba(234,88,12,0.55)] hover:bg-[#C2410C] transition-colors"
            >
              {primaryAction.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="inline-flex items-center justify-center rounded-lg bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgba(234,88,12,0.55)] hover:bg-[#C2410C] transition-colors"
            >
              {primaryAction.label}
            </button>
          ))}
      </div>
    )}
  </div>
);
