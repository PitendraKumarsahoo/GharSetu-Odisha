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
    <div>
      {/* Coastal Navy Directory Hero */}
      <div className="banner-coastal-navy relative overflow-hidden border-b border-[#143B64] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#0D9488] via-[#C89B54] to-[#EA580C]"
        />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#D4A85F]">
            Official State Directory &middot; {ODISHA_GEOGRAPHY_METADATA.totalDistricts} Districts
            &middot; {ODISHA_GEOGRAPHY_METADATA.totalBlocks} Blocks
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Explore Odisha Rentals by District
              </h1>
              <p className="mt-2 max-w-3xl text-sm text-slate-200 leading-relaxed">
                Select any district to inspect its official blocks, urban local bodies, and live
                rental listings across Odisha.
              </p>
            </div>
            <Link
              to="/calculator"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Calculator className="h-4 w-4 text-[#5EEAD4]" aria-hidden="true" />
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
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    regionFilter === reg
                      ? 'bg-[#EA580C] text-white shadow-sm'
                      : 'border border-white/20 bg-white/10 text-slate-100 hover:bg-white/20'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-80">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search district, block, or town..."
                aria-label="Filter districts and blocks"
                className="w-full rounded-xl border border-white/20 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5EEAD4] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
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
                className="surface-architectural surface-architectural-hover group flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                        {dist.region} Odisha &middot; HQ: {dist.headquarters}
                      </p>
                      <h2 className="mt-1 font-display text-lg font-extrabold text-[#071E36] group-hover:text-[#0F3D6E]">
                        {dist.name}
                      </h2>
                    </div>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F6F3EC] text-[#0F3D6E]">
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-slate-600 tabular-nums">
                    <span>{dist.subdivisions.length} Subdivisions</span>
                    <span className="text-slate-300">|</span>
                    <span>{dist.blocks.length} Blocks</span>
                    <span className="text-slate-300">|</span>
                    <span>{dist.ulbs.length} ULBs</span>
                  </div>

                  <div className="mt-3.5 border-t border-[#EFEAE0] pt-3.5 text-xs">
                    {loading ? (
                      <span className="text-slate-400">Checking listings...</span>
                    ) : count > 0 ? (
                      <div>
                        <p className="font-mono font-bold text-[#0F766E] tabular-nums">
                          {count} active {count === 1 ? 'listing' : 'listings'}
                        </p>
                        {topTypes.length > 0 && (
                          <p className="mt-1 text-slate-500">
                            Available: {topTypes.join(', ')}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-slate-500">
                        No active listings yet —{' '}
                        <Link
                          to="/owner/list-property"
                          className="font-semibold text-[#EA580C] hover:underline"
                        >
                          Be the first to list
                        </Link>
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#EFEAE0] pt-3.5">
                  <Link
                    to={`/odisha/${dist.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3D6E] group-hover:text-[#EA580C] transition-colors"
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
