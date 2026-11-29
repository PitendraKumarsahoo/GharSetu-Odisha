import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ODISHA_DISTRICTS, OdishaDistrict } from '../data/odishaGeography';

interface OdishaDistrictMapProps {
  countsByDistrict: Record<string, number>;
}

export const OdishaDistrictMap: React.FC<OdishaDistrictMapProps> = ({ countsByDistrict }) => {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState<OdishaDistrict | null>(
    ODISHA_DISTRICTS.find((d) => d.slug === 'khordha') || ODISHA_DISTRICTS[0]
  );

  const activeCount = hovered ? countsByDistrict[hovered.slug] || 0 : 0;

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-medium text-[#0D9488]">Interactive State Map</p>
          <h2 className="mt-0.5 text-base font-semibold text-slate-900">
            All 30 Districts of Odisha
          </h2>
        </div>
        {hovered && (
          <div className="text-right">
            <p className="text-sm font-semibold text-[#0F3D6E]">{hovered.name}</p>
            <p className="text-xs text-slate-500 tabular-nums">
              {activeCount > 0
                ? `${activeCount} active ${activeCount === 1 ? 'listing' : 'listings'}`
                : `${hovered.blocks.length} official blocks · 0 listings`}
            </p>
          </div>
        )}
      </div>

      <div className="relative my-3 w-full">
        <svg
          viewBox="0 0 480 420"
          role="img"
          aria-label="Interactive map of Odisha 30 districts"
          className="w-full h-auto max-h-[340px]"
        >
          {/* Subtle Odisha State Boundary Silhouette */}
          <path
            d="M 190 42 L 245 40 L 295 62 L 350 48 L 418 76 L 442 115 L 420 156 L 434 198 L 402 232 L 368 270 L 315 278 L 285 304 L 245 322 L 218 352 L 178 332 L 138 348 L 96 382 L 50 388 L 42 346 L 62 298 L 54 248 L 48 192 L 76 146 L 116 110 L 154 78 Z"
            fill="#F1F5F9"
            stroke="#CBD5E1"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Subtle Chilika Lake indicator */}
          <ellipse cx="305" cy="272" rx="18" ry="8" fill="#E0F2FE" stroke="#BAE6FD" strokeWidth="1" />

          {/* 30 District Nodes positioned by official state geography */}
          {ODISHA_DISTRICTS.map((dist) => {
            const count = countsByDistrict[dist.slug] || 0;
            const isActive = hovered?.slug === dist.slug;
            const hasListings = count > 0;
            return (
              <g
                key={dist.slug}
                tabIndex={0}
                role="button"
                aria-label={`${dist.name} district: ${count} active rental listings`}
                onMouseEnter={() => setHovered(dist)}
                onFocus={() => setHovered(dist)}
                onClick={() => navigate(`/odisha/${dist.slug}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/odisha/${dist.slug}`);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <circle
                  cx={dist.svgX}
                  cy={dist.svgY}
                  r={isActive ? 10 : hasListings ? 7.5 : 5.5}
                  fill={hasListings ? '#0D9488' : isActive ? '#0F3D6E' : '#FFFFFF'}
                  stroke={isActive ? '#D97706' : '#0F3D6E'}
                  strokeWidth={isActive ? 2.5 : 1.5}
                />
                {(isActive ||
                  ['khordha', 'cuttack', 'ganjam', 'sundargarh', 'sambalpur', 'puri', 'balasore', 'koraput'].includes(
                    dist.slug
                  )) && (
                  <text
                    x={dist.svgX}
                    y={dist.svgY - 12}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={isActive ? '700' : '500'}
                    fill={isActive ? '#0F3D6E' : '#475569'}
                    style={{ pointerEvents: 'none' }}
                  >
                    {dist.name}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" aria-hidden="true" />
            Has live listings
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-[#0F3D6E] bg-white" aria-hidden="true" />
            Ready for owners
          </span>
        </div>
        {hovered && (
          <button
            type="button"
            onClick={() => navigate(`/odisha/${hovered.slug}`)}
            className="font-semibold text-[#0F3D6E] hover:underline"
          >
            Explore {hovered.name} &rarr;
          </button>
        )}
      </div>
    </div>
  );
};
