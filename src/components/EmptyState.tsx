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
  <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center sm:px-12">
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#FAF8F5] border border-slate-200 text-[#0F3D6E]">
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
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {secondaryAction.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {secondaryAction.label}
            </button>
          ))}
        {primaryAction &&
          (primaryAction.to ? (
            <Link
              to={primaryAction.to}
              className="inline-flex items-center justify-center rounded-lg bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] transition-colors"
            >
              {primaryAction.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={primaryAction.onClick}
              className="inline-flex items-center justify-center rounded-lg bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] transition-colors"
            >
              {primaryAction.label}
            </button>
          ))}
      </div>
    )}
  </div>
);
