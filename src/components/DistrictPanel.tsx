import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Home, MapPin } from 'lucide-react';
import { OdishaDistrict } from '../data/odishaGeography';
import { formatINR, isDisplayableMediaUrl } from '../lib/marketplaceService';
import { PropertyListing } from '../types/marketplace';

interface DistrictPanelProps {
  district: OdishaDistrict;
  activeCount: number;
  listings?: PropertyListing[];
  loading?: boolean;
}

export const DistrictPanel: React.FC<DistrictPanelProps> = ({
  district,
  activeCount,
  listings = [],
  loading = false,
}) => {
  const [failedThumbIds, setFailedThumbIds] = React.useState<Record<string, boolean>>({});
  const topBlocks = district.blocks.slice(0, 6);

  const districtListings = useMemo(
    () => listings.filter((item) => item.districtSlug === district.slug).slice(0, 3),
    [listings, district.slug]
  );

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div>
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="text-xs font-semibold text-[#0D9488]">
              {district.region} Odisha · HQ: {district.headquarters}
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
              {district.name} District
            </h3>
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl font-bold text-[#0F3D6E] tabular-nums">
              {activeCount}
            </p>
            <p className="text-xs text-slate-500">
              {activeCount === 1 ? 'active rental' : 'active rentals'}
            </p>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-3 border-b border-slate-100 pb-4 text-center sm:text-left">
          <div>
            <dt className="text-xs text-slate-500">Subdivisions</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {district.subdivisions.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Official Blocks</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {district.blocks.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Urban Bodies</dt>
            <dd className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {district.ulbs.length}
            </dd>
          </div>
        </dl>

        {/* Live District Property Listings Preview */}
        <div className="mt-4 border-b border-slate-100 pb-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-700">
              Live Rentals in {district.name}
            </p>
            {activeCount > 0 && (
              <Link
                to={`/odisha/${district.slug}`}
                className="text-xs font-semibold text-[#EA580C] hover:underline whitespace-nowrap"
              >
                View all {activeCount} &rarr;
              </Link>
            )}
          </div>

          {loading ? (
            <div className="mt-2.5 space-y-2">
              <div className="h-14 rounded-xl skeleton-shimmer" />
              <div className="h-14 rounded-xl skeleton-shimmer" />
            </div>
          ) : districtListings.length > 0 ? (
            <div className="mt-2.5 space-y-2">
              {districtListings.map((item) => {
                const thumb =
                  (item.images && item.images.find((i) => isDisplayableMediaUrl(i?.url))?.url) ||
                  (isDisplayableMediaUrl(item.coverPhotoThumb) ? item.coverPhotoThumb : '');
                const showThumb = Boolean(thumb) && !failedThumbIds[item.id];
                return (
                  <Link
                    key={item.id}
                    to={`/property/${item.slug || item.id}`}
                    className="group flex items-center gap-3 rounded-xl border border-slate-200/90 bg-[#FAF8F5] p-2.5 hover:border-[#0F3D6E] hover:bg-white transition-colors"
                  >
                    <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                      {showThumb ? (
                        <img
                          src={thumb}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedThumbIds((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <Home className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-[#0F3D6E]">
                        {item.title}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {item.locality}
                        {item.blockName ? ` · ${item.blockName}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-mono text-xs font-bold text-[#0F3D6E] tabular-nums">
                        {formatINR(item.monthlyRent)}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {item.bhkLabel || item.propertyType}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="mt-2.5 rounded-xl border border-dashed border-slate-200 bg-[#FAF8F5] px-3.5 py-3 text-xs text-slate-600">
              No active rentals posted in {district.name} yet.{' '}
              <Link to="/owner/list-property" className="font-semibold text-[#EA580C] hover:underline">
                List your property &rarr;
              </Link>
            </div>
          )}
        </div>

        {/* Major Towns / ULBs */}
        {district.ulbs.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-semibold text-slate-700">
              Cities, Municipalities &amp; NACs
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {district.ulbs.slice(0, 4).map((u) => (
                <Link
                  key={u.name}
                  to={`/odisha/${district.slug}?ulb=${encodeURIComponent(u.name)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:border-[#0F3D6E] hover:bg-white transition-colors"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
                  <span>{u.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Quick Blocks */}
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-700">
              Popular Blocks in {district.name}
            </p>
            <Link
              to={`/odisha/${district.slug}`}
              className="text-xs font-semibold text-[#0F3D6E] hover:underline"
            >
              All {district.blocks.length} blocks
            </Link>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {topBlocks.map((b) => (
              <Link
                key={b.slug}
                to={`/odisha/${district.slug}/${b.slug}`}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#0F3D6E] hover:text-[#0F3D6E] transition-colors truncate"
              >
                <MapPin className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{b.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <Link
          to={`/odisha/${district.slug}`}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F3D6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A294B] transition-colors whitespace-nowrap"
        >
          <span>Explore {district.name}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>

        {activeCount === 0 ? (
          <Link
            to="/owner/list-property"
            className="text-xs font-semibold text-[#EA580C] hover:underline"
          >
            Be the first owner to list here &rarr;
          </Link>
        ) : (
          <span className="text-xs text-slate-500">
            Showing verified &amp; owner-listed homes
          </span>
        )}
      </div>
    </div>
  );
};
