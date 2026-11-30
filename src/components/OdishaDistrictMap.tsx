import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { OdishaDistrict } from '../data/odishaGeography';
import {
  getOdishaDistrictRegions,
  ODISHA_STATE_OUTLINE_D,
} from '../lib/odishaMapGeometry';

interface OdishaDistrictMapProps {
  countsByDistrict: Record<string, number>;
  selectedDistrictSlug?: string;
  onSelectDistrict?: (district: OdishaDistrict) => void;
  navigateOnSelect?: boolean;
}

const MAJOR_LABELS = new Set([
  'khordha',
  'cuttack',
  'puri',
  'ganjam',
  'sundargarh',
  'sambalpur',
  'balasore',
  'koraput',
  'mayurbhanj',
  'kalahandi',
  'angul',
  'malkangiri',
]);

export const OdishaDistrictMap: React.FC<OdishaDistrictMapProps> = ({
  countsByDistrict,
  selectedDistrictSlug,
  onSelectDistrict,
  navigateOnSelect = false,
}) => {
  const navigate = useNavigate();
  const regions = useMemo(() => getOdishaDistrictRegions(), []);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [internalSelected, setInternalSelected] = useState<string>('khordha');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );

  const activeSlug = selectedDistrictSlug ?? internalSelected;
  const displaySlug = hoveredSlug || activeSlug;
  const displayRegion = regions.find((r) => r.district.slug === displaySlug) || regions[0];
  const displayCount = displayRegion ? countsByDistrict[displayRegion.district.slug] || 0 : 0;

  const handleDistrictActivate = (dist: OdishaDistrict) => {
    setInternalSelected(dist.slug);
    if (onSelectDistrict) {
      onSelectDistrict(dist);
    }
    if (navigateOnSelect || !onSelectDistrict) {
      navigate(`/odisha/${dist.slug}`);
    }
  };

  const handleZoomIn = () => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.25).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <p className="text-xs font-semibold text-[#0D9488]">Interactive State Map</p>
          <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900">
            All 30 Districts of Odisha
          </h3>
        </div>

        <div className="flex items-center gap-3">
          {displayRegion && (
            <div className="text-right">
              <p className="text-sm font-bold text-[#0F3D6E]">{displayRegion.district.name}</p>
              <p className="text-xs text-slate-500 tabular-nums">
                {displayCount > 0
                  ? `${displayCount} active ${displayCount === 1 ? 'listing' : 'listings'}`
                  : `${displayRegion.district.blocks.length} blocks · 0 listings`}
              </p>
            </div>
          )}

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#FAF8F5] p-0.5">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in map"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 1}
              aria-label="Zoom out map"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white disabled:opacity-40 transition-colors"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset map view"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive SVG Canvas */}
      <div
        className="relative my-4 overflow-hidden rounded-xl border border-slate-100 bg-gradient-to-br from-[#F8FAFC] via-[#FAF8F5] to-[#EFF6FF]/60 select-none"
        onPointerDown={(e) => {
          if (zoom <= 1) return;
          setDragging({
            startX: e.clientX,
            startY: e.clientY,
            origX: pan.x,
            origY: pan.y,
          });
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          const dx = Math.max(-120, Math.min(120, dragging.origX + (e.clientX - dragging.startX)));
          const dy = Math.max(-100, Math.min(100, dragging.origY + (e.clientY - dragging.startY)));
          setPan({ x: dx, y: dy });
        }}
        onPointerUp={() => setDragging(null)}
        onPointerLeave={() => setDragging(null)}
      >
        <svg
          viewBox="0 0 480 420"
          role="img"
          aria-label="Interactive 30-district choropleth map of Odisha"
          className="w-full h-auto max-h-[390px] transition-transform duration-200"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            cursor: zoom > 1 ? (dragging ? 'grabbing' : 'grab') : 'default',
          }}
        >
          {/* Bay of Bengal coastal subtle water tint on right */}
          <path
            d="M 418 66 L 480 66 L 480 420 L 240 420 L 266 306 L 300 286 L 348 274 L 384 244 L 412 220 L 434 192 L 416 162 L 428 132 L 438 98 Z"
            fill="#E0F2FE"
            opacity="0.45"
          />
          <text
            x="414"
            y="344"
            fontSize="9"
            fontWeight="600"
            fill="#0284C7"
            opacity="0.6"
            textAnchor="middle"
          >
            Bay of Bengal
          </text>

          {/* Outer Odisha Shadow Silhouette */}
          <path
            d={ODISHA_STATE_OUTLINE_D}
            fill="#E2E8F0"
            stroke="#94A3B8"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* 30 District Polygons */}
          {regions.map(({ district, pathD, centroid }) => {
            const count = countsByDistrict[district.slug] || 0;
            const isSelected = activeSlug === district.slug;
            const isHovered = hoveredSlug === district.slug;
            const hasListings = count > 0;

            let fill = '#FFFFFF';
            if (isSelected) fill = '#0D9488';
            else if (isHovered) fill = '#CCFBF1';
            else if (hasListings) fill = '#99F6E4';
            else fill = '#F8FAFC';

            const stroke = isSelected || isHovered ? '#0F3D6E' : '#CBD5E1';
            const strokeWidth = isSelected ? 2 : isHovered ? 1.6 : 0.9;

            return (
              <g
                key={district.slug}
                tabIndex={0}
                role="button"
                aria-pressed={isSelected}
                aria-label={`${district.name} district: ${count} active rental listings`}
                onMouseEnter={() => setHoveredSlug(district.slug)}
                onMouseLeave={() => setHoveredSlug(null)}
                onFocus={() => setHoveredSlug(district.slug)}
                onBlur={() => setHoveredSlug(null)}
                onClick={() => handleDistrictActivate(district)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleDistrictActivate(district);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <path
                  d={pathD}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeLinejoin="round"
                  className="transition-colors duration-150"
                />
                {/* District Center Pin */}
                <circle
                  cx={district.svgX}
                  cy={district.svgY}
                  r={isSelected ? 4 : hasListings ? 3.5 : 2.2}
                  fill={isSelected ? '#FFFFFF' : hasListings ? '#0F3D6E' : '#64748B'}
                  style={{ pointerEvents: 'none' }}
                />
                {(isSelected || isHovered || MAJOR_LABELS.has(district.slug) || zoom >= 1.35) && (
                  <text
                    x={centroid.x}
                    y={district.svgY - 7}
                    textAnchor="middle"
                    fontSize={isSelected || isHovered ? '9.5' : '7.5'}
                    fontWeight={isSelected || isHovered ? '700' : '600'}
                    fill={isSelected ? '#FFFFFF' : '#0F172A'}
                    style={{
                      pointerEvents: 'none',
                      textShadow: isSelected
                        ? '0 1px 2px rgba(15, 23, 42, 0.5)'
                        : '0 1px 2px rgba(255, 255, 255, 0.9)',
                    }}
                  >
                    {district.name}
                  </text>
                )}
              </g>
            );
          })}

          {/* Chilika Lake Overlay */}
          <ellipse
            cx="326"
            cy="266"
            rx="16"
            ry="6.5"
            transform="rotate(-22 326 266)"
            fill="#BAE6FD"
            stroke="#38BDF8"
            strokeWidth="0.9"
            style={{ pointerEvents: 'none' }}
          />
          <text
            x="352"
            y="286"
            fontSize="7"
            fontWeight="600"
            fill="#0369A1"
            style={{ pointerEvents: 'none' }}
          >
            Chilika
          </text>
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-[#0D9488]" aria-hidden="true" />
            Selected district
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-sm border border-[#0D9488]/40 bg-[#99F6E4]"
              aria-hidden="true"
            />
            Has active listings
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-sm border border-slate-300 bg-[#F8FAFC]"
              aria-hidden="true"
            />
            Ready for owners
          </span>
        </div>
        <span className="text-[11px] text-slate-500">Click any district to inspect blocks</span>
      </div>
    </div>
  );
};
