import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, MapPin, Search } from 'lucide-react';
import { ODISHA_DISTRICTS, ODISHA_GEOGRAPHY_METADATA } from '../data/odishaGeography';
import { subscribePublicProperties } from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import { PropertyListing } from '../types/marketplace';
import { OdishaDistrictBlockMap } from '../components/OdishaDistrictBlockMap';

export const DistrictsDirectoryPage: React.FC = () => {
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [searchText, setSearchText] = useState('');
  const [listings, setListings] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    updateSeoMeta({
      title: 'Explore All 30 Odisha Districts — GharSetu Odisha',
      description:
        'Browse rental properties across all 30 official districts and 314 blocks of Odisha.',
      canonicalPath: '/districts',
    });
    const unsubscribe = subscribePublicProperties(
      (items) => {
        setListings(items);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsubscribe();
  }, []);

  const districtStats = useMemo(() => {
    const map: Record<string, { count: number; types: Set<string> }> = {};
    for (const item of listings) {
      if (
        item.status === 'published' &&
        (item.availabilityStatus === 'available' || item.availabilityStatus === 'available_soon')
      ) {
        if (!map[item.districtSlug]) {
          map[item.districtSlug] = { count: 0, types: new Set() };
        }
        map[item.districtSlug].count += 1;
        map[item.districtSlug].types.add(item.propertyType);
      }
    }
    return map;
  }, [listings]);

  const filteredDistricts = useMemo(() => {
    return ODISHA_DISTRICTS.filter((d) => {
      if (regionFilter !== 'All' && d.region !== regionFilter) return false;
      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        const matchDistrict =
          d.name.toLowerCase().includes(q) || d.headquarters.toLowerCase().includes(q);
        const matchBlock = d.blocks.some((b) => b.name.toLowerCase().includes(q));
        const matchUlb = d.ulbs.some((u) => u.name.toLowerCase().includes(q));
        return matchDistrict || matchBlock || matchUlb;
      }
      return true;
    });
  }, [regionFilter, searchText]);

  return (
    <div className="bg-[#FFFFFF] text-[#172033]">
      {/* Bright Lavender & Soft Blue Directory Banner */}
      <div className="banner-coastal-navy relative overflow-hidden border-b border-[#E8EAF0]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-[#5146E5]/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-[12px] font-bold tracking-wide text-[#097B6E]">
            Official State Directory &middot; {ODISHA_GEOGRAPHY_METADATA.totalDistricts} Districts
            &middot; {ODISHA_GEOGRAPHY_METADATA.totalBlocks} Blocks
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="mt-1.5 font-display text-[26px] sm:text-[30px] font-extrabold tracking-tight text-[#172033]">
                Explore Odisha Rentals by District
              </h1>
              <p className="mt-2 max-w-3xl text-[13px] sm:text-[14px] text-[#64748B] leading-relaxed">
                Select any district to inspect its official blocks, urban local bodies, and live
                rental listings across Odisha.
              </p>
            </div>
            <Link
              to="/calculator"
              className="inline-flex items-center gap-2 rounded-xl border border-[#E8EAF0] bg-[#FFFFFF] px-4 py-2.5 text-[13px] font-semibold text-[#172033] shadow-xs hover:border-[#5146E5] hover:bg-[#F5F3FF] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Calculator className="h-4 w-4 text-[#5146E5]" aria-hidden="true" />
              <span>Rent &amp; EMI Calculator</span>
            </Link>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Coastal', 'Central', 'Northern', 'Western', 'Southern'].map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`rounded-xl px-3.5 py-2 text-[12px] font-semibold transition-all ${
                    regionFilter === reg
                      ? 'bg-gradient-to-r from-[#5146E5] to-[#8B5CF6] text-white shadow-sm'
                      : 'border border-[#E8EAF0] bg-[#FFFFFF] text-[#64748B] hover:border-[#5146E5]/40 hover:bg-[#F5F3FF] hover:text-[#172033]'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-80">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search district, block, or town..."
                aria-label="Filter districts and blocks"
                className="w-full rounded-xl border border-[#E8EAF0] bg-[#FFFFFF] py-2.5 pl-9 pr-3 text-[13px] text-[#172033] placeholder:text-[#64748B]/70 shadow-xs focus:border-[#5146E5] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <OdishaDistrictBlockMap
          initialListings={listings}
          navigateOnBlockSelect
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDistricts.map((dist) => {
            const stat = districtStats[dist.slug];
            const count = stat?.count || 0;
            const topTypes = stat ? Array.from(stat.types).slice(0, 3) : [];
            return (
              <div
                key={dist.slug}
                className="surface-architectural surface-architectural-hover group flex flex-col justify-between rounded-[16px] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold tracking-wide text-[#5146E5]">
                        {dist.region} Odisha &middot; HQ: {dist.headquarters}
                      </p>
                      <h2 className="mt-1 font-display text-[17px] font-bold text-[#172033] group-hover:text-[#5146E5] transition-colors">
                        {dist.name}
                      </h2>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8EAF0] bg-[#F5F3FF] text-[#5146E5] group-hover:bg-gradient-to-br group-hover:from-[#5146E5] group-hover:to-[#8B5CF6] group-hover:text-white transition-all">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] font-medium text-[#64748B] tabular-nums">
                    <span>{dist.subdivisions.length} Subdivisions</span>
                    <span className="text-[#CBD5E1]">|</span>
                    <span>{dist.blocks.length} Blocks</span>
                    <span className="text-[#CBD5E1]">|</span>
                    <span>{dist.ulbs.length} ULBs</span>
                  </div>

                  <div className="mt-3.5 border-t border-[#E8EAF0] pt-3.5 text-[12px]">
                    {loading ? (
                      <span className="text-[#64748B]">Checking listings...</span>
                    ) : count > 0 ? (
                      <div>
                        <p className="font-mono font-bold text-[#097B6E] tabular-nums">
                          {count} active {count === 1 ? 'listing' : 'listings'}
                        </p>
                        {topTypes.length > 0 && (
                          <p className="mt-1 text-[#64748B]">
                            Available: {topTypes.join(', ')}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-[#64748B]">
                        No active listings yet —{' '}
                        <Link
                          to="/owner/list-property"
                          className="font-semibold text-[#C05408] hover:underline"
                        >
                          Be the first to list
                        </Link>
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E8EAF0] pt-3.5">
                  <Link
                    to={`/odisha/${dist.slug}`}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#5146E5] group-hover:text-[#C05408] transition-colors"
                  >
                    <span>Explore {dist.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
