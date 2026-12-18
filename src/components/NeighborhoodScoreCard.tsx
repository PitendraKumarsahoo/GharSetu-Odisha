import React, { useMemo } from 'react';
import { GraduationCap, HeartPulse, MapPin, TrainFront } from 'lucide-react';
import {
  computeOdishaNeighborhoodScore,
  ProximityMetric,
} from '../data/odishaNeighborhoodData';
import { PropertyListing } from '../types/marketplace';

interface NeighborhoodScoreCardProps {
  property: PropertyListing;
}

function getCategoryIcon(category: ProximityMetric['category']) {
  switch (category) {
    case 'Hospitals':
      return HeartPulse;
    case 'Schools':
      return GraduationCap;
    case 'Transit Hubs':
      return TrainFront;
  }
}

function getCategoryColors(category: ProximityMetric['category']) {
  switch (category) {
    case 'Hospitals':
      return {
        iconBg: 'bg-rose-50 text-rose-600 border-rose-200',
        bar: 'bg-rose-500',
      };
    case 'Schools':
      return {
        iconBg: 'bg-[#E6FAF7] text-[#0DAB9A] border-[#0DAB9A]/25',
        bar: 'bg-[#0DAB9A]',
      };
    case 'Transit Hubs':
      return {
        iconBg: 'bg-[#F5F3FF] text-[#5146E5] border-[#5146E5]/20',
        bar: 'bg-gradient-to-r from-[#5146E5] to-[#8B5CF6]',
      };
  }
}

export const NeighborhoodScoreCard: React.FC<NeighborhoodScoreCardProps> = ({
  property,
}) => {
  const report = useMemo(() => computeOdishaNeighborhoodScore(property), [property]);

  return (
    <section
      aria-labelledby="neighborhood-score-heading"
      className="surface-architectural overflow-hidden rounded-[16px] bg-white"
    >
      {/* Crisp Lavender-Indigo Light Score Header */}
      <div className="flex flex-col gap-4 border-b border-[#E8EAF0] bg-gradient-to-r from-[#F5F3FF] via-[#F0F6FF] to-[#FFFFFF] px-5 py-4.5 text-[#172033] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5146E5]">
            Odisha Civic &amp; Livability Index
          </p>
          <h2
            id="neighborhood-score-heading"
            className="mt-0.5 font-display text-[17px] sm:text-[20px] font-extrabold text-[#172033]"
          >
            Neighborhood Amenity Score
          </h2>
          <p className="mt-1 text-[12px] text-[#64748B]">{report.summaryText}</p>
        </div>

        <div className="flex shrink-0 items-center gap-3 rounded-[14px] border border-[#0DAB9A]/25 bg-white px-4 py-2.5 shadow-xs">
          <div className="text-right">
            <p className="font-mono text-[22px] font-extrabold text-[#0DAB9A] tabular-nums leading-none">
              {report.overallScore}
              <span className="text-[12px] font-semibold text-[#64748B]">/100</span>
            </p>
            <p className="mt-1 text-[11px] font-bold text-[#172033] whitespace-nowrap">
              {report.tierLabel}
            </p>
          </div>
        </div>
      </div>

      {/* 3 Proximity Columns: Hospitals, Schools, Transit Hubs */}
      <div className="p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {report.metrics.map((metric) => {
            const Icon = getCategoryIcon(metric.category);
            const colors = getCategoryColors(metric.category);
            return (
              <div
                key={metric.category}
                className="flex flex-col justify-between rounded-[14px] border border-[#E8EAF0] bg-[#F8FAFC] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${colors.iconBg}`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-display text-[14px] font-bold text-[#172033]">
                        {metric.category}
                      </span>
                    </div>
                    <span className="font-mono text-[14px] font-extrabold text-[#172033] tabular-nums">
                      {metric.score}
                    </span>
                  </div>

                  {/* Score progress bar */}
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                    <div
                      className={`h-full rounded-full ${colors.bar}`}
                      style={{ width: `${metric.score}%` }}
                    />
                  </div>

                  <p className="mt-3 text-[13px] font-semibold text-[#172033] leading-snug">
                    {metric.landmark}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">{metric.subtitle}</p>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-[#E8EAF0] pt-2.5 text-[11px] font-medium text-[#64748B] tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[#0DAB9A]" aria-hidden="true" />
                    ~{metric.distanceKm} km
                  </span>
                  <span className="font-mono font-bold text-[#5146E5]">
                    ~{metric.travelMins} min drive
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-3.5 text-[11px] text-[#64748B]">
          Proximity estimates reference verified district and ULB civic hubs for{' '}
          {property.districtName} to protect exact address privacy prior to owner contact.
        </p>
      </div>
    </section>
  );
};
