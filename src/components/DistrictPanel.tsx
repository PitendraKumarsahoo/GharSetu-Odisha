import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Home, MapPin } from 'lucide-react';
import { OdishaBlock, OdishaDistrict } from '../data/odishaGeography';
import { formatINR, isDisplayableMediaUrl } from '../lib/marketplaceService';
import { PropertyListing } from '../types/marketplace';

interface DistrictPanelProps {
  district: OdishaDistrict;
  activeCount: number;
  listings?: PropertyListing[];
  loading?: boolean;
  selectedBlock?: OdishaBlock | null;
}

export const DistrictPanel: React.FC<DistrictPanelProps> = ({
  district,
  activeCount,
  listings = [],
  loading = false,
  selectedBlock = null,
}) => {
  const [failedThumbIds, setFailedThumbIds] = React.useState<Record<string, boolean>>({});
  const topBlocks = district.blocks.slice(0, 6);

  const districtListings = useMemo(() => {
    const byDistrict = listings.filter((item) => item.districtSlug === district.slug);
    if (selectedBlock) {
      return byDistrict
        .filter((item) => item.blockSlug === selectedBlock.slug)
        .slice(0, 3);
    }
    return byDistrict.slice(0, 3);
  }, [listings, district.slug, selectedBlock]);

  return (
    <div className="surface-architectural flex h-full flex-col justify-between overflow-hidden rounded-[16px]">
      <div>
        {/* Deep Navy & Midnight Blue Header */}
        <div className="banner-coastal-navy px-5 py-4.5 text-white">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#16B8A6]">
                {district.region} Odisha &middot; HQ: {district.headquarters}
              </p>
              <h3 className="mt-1 font-display text-[20px] sm:text-[22px] font-extrabold tracking-tight text-white">
                {district.name} District
              </h3>
            </div>
            <div className="text-right">
              <p className="font-mono text-[22px] font-extrabold text-[#16B8A6] tabular-nums">
                {activeCount}
              </p>
              <p className="text-[11px] font-medium text-[#C9D2F0]">
                {activeCount === 1 ? 'active rental' : 'active rentals'}
              </p>
            </div>
          </div>

          <dl className="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/15 pt-3 text-center sm:text-left">
            <div>
              <dt className="text-[11px] text-[#C9D2F0]">Subdivisions</dt>
              <dd className="mt-0.5 font-mono text-[15px] font-bold text-white tabular-nums">
                {district.subdivisions.length}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#C9D2F0]">Official Blocks</dt>
              <dd className="mt-0.5 font-mono text-[15px] font-bold text-white tabular-nums">
                {district.blocks.length}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-[#C9D2F0]">Urban Bodies</dt>
              <dd className="mt-0.5 font-mono text-[15px] font-bold text-white tabular-nums">
                {district.ulbs.length}
              </dd>
            </div>
          </dl>
        </div>

        <div className="p-5">
          {/* Live District Property Listings Preview */}
          <div className="border-b border-[#17233D]/10 pb-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#17233D]">
                Live Rentals in {selectedBlock ? `${selectedBlock.name} Block` : district.name}
              </p>
              {activeCount > 0 && (
                <Link
                  to={
                    selectedBlock
                      ? `/odisha/${district.slug}/${selectedBlock.slug}`
                      : `/odisha/${district.slug}`
                  }
                  className="text-[12px] font-semibold text-[#F28A35] hover:underline whitespace-nowrap"
                >
                  View all {selectedBlock ? 'in block' : activeCount} &rarr;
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
                      className="group flex items-center gap-3 rounded-[12px] border border-[#17233D]/10 bg-[#F7F8FE] p-2.5 hover:border-[#4169F5] hover:bg-white transition-colors"
                    >
                      <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#E5E8FA]">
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
                          <div className="flex h-full w-full items-center justify-center text-[#718096]">
                            <Home className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold text-[#17233D] group-hover:text-[#4169F5]">
                          {item.title}
                        </p>
                        <p className="truncate text-[11px] text-[#718096]">
                          {item.locality}
                          {item.blockName ? ` · ${item.blockName}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-[12px] font-bold text-[#17233D] tabular-nums">
                          {formatINR(item.monthlyRent)}
                        </p>
                        <p className="text-[11px] text-[#718096]">
                          {item.bhkLabel || item.propertyType}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="mt-2.5 rounded-[12px] border border-dashed border-[#17233D]/18 bg-[#F7F8FE] px-3.5 py-3 text-[12px] text-[#718096]">
                No active rentals posted in {district.name} yet.{' '}
                <Link to="/owner/list-property" className="font-semibold text-[#F28A35] hover:underline">
                  List your property &rarr;
                </Link>
              </div>
            )}
          </div>

          {/* Major Towns / ULBs */}
          {district.ulbs.length > 0 && (
            <div className="mt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#17233D]">
                Cities, Municipalities &amp; NACs
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {district.ulbs.slice(0, 4).map((u) => (
                  <Link
                    key={u.name}
                    to={`/odisha/${district.slug}?ulb=${encodeURIComponent(u.name)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#17233D]/10 bg-[#F7F8FE] px-2.5 py-1.5 text-[12px] font-medium text-[#17233D] hover:border-[#4169F5] hover:bg-white transition-colors"
                  >
                    <Building2 className="h-3.5 w-3.5 text-[#16B8A6]" aria-hidden="true" />
                    <span>{u.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Quick Blocks */}
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#17233D]">
                Popular Blocks in {district.name}
              </p>
              <Link
                to={`/odisha/${district.slug}`}
                className="text-[12px] font-semibold text-[#4169F5] hover:underline"
              >
                All {district.blocks.length} blocks
              </Link>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {topBlocks.map((b) => {
                const isSelected = selectedBlock?.slug === b.slug;
                return (
                  <Link
                    key={b.slug}
                    to={`/odisha/${district.slug}/${b.slug}`}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors truncate ${
                      isSelected
                        ? 'border-transparent bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white'
                        : 'border-[#17233D]/10 bg-white text-[#17233D] hover:border-[#4169F5] hover:bg-[#F7F8FE] hover:text-[#4169F5]'
                    }`}
                  >
                    <MapPin
                      className={`h-3 w-3 shrink-0 ${isSelected ? 'text-white' : 'text-[#16B8A6]'}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{b.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#17233D]/10 bg-[#F7F8FE] px-5 py-3.5">
        <Link
          to={`/odisha/${district.slug}`}
          className="btn-gradient-primary inline-flex items-center gap-2 rounded-[10px] px-4 py-2 text-[13px] font-semibold whitespace-nowrap"
        >
          <span>Explore {district.name}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/calculator?district=${district.slug}`}
            className="text-[12px] font-semibold text-[#4169F5] hover:text-[#7955E8] hover:underline whitespace-nowrap"
          >
            Rent &amp; EMI Budget
          </Link>
          {activeCount === 0 && (
            <Link
              to="/owner/list-property"
              className="text-[12px] font-semibold text-[#F28A35] hover:underline whitespace-nowrap"
            >
              List here &rarr;
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};
