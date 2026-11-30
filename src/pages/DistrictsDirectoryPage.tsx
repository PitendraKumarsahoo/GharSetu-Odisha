import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { ODISHA_DISTRICTS, ODISHA_GEOGRAPHY_METADATA } from '../data/odishaGeography';
import { fetchPublicProperties } from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import { PropertyListing } from '../types/marketplace';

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
    fetchPublicProperties()
      .then(setListings)
      .catch(() => {})
      .finally(() => setLoading(false));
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
      <div className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-[#0D9488]">
            Official State Directory · {ODISHA_GEOGRAPHY_METADATA.totalDistricts} Districts ·{' '}
            {ODISHA_GEOGRAPHY_METADATA.totalBlocks} Blocks
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-slate-900">
            Explore Odisha Rentals by District
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600">
            Select any district to inspect its official blocks, urban local bodies, and live
            rental listings. Counts reflect active published properties in the database.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Coastal', 'Central', 'Northern', 'Western', 'Southern'].map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    regionFilter === reg
                      ? 'bg-[#0F3D6E] text-white'
                      : 'border border-slate-200 bg-[#FAF8F5] text-slate-700 hover:bg-white'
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
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#0F3D6E] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDistricts.map((dist) => {
            const stat = districtStats[dist.slug];
            const count = stat?.count || 0;
            const topTypes = stat ? Array.from(stat.types).slice(0, 3) : [];
            return (
              <div
                key={dist.slug}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#0F3D6E] hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#0D9488]">
                        {dist.region} Odisha · HQ: {dist.headquarters}
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900 group-hover:text-[#0F3D6E]">
                        {dist.name}
                      </h2>
                    </div>
                    <MapPin className="h-4 w-4 shrink-0 text-[#0F3D6E]" aria-hidden="true" />
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span>{dist.subdivisions.length} Subdivisions</span>
                    <span>·</span>
                    <span>{dist.blocks.length} Blocks</span>
                    <span>·</span>
                    <span>{dist.ulbs.length} ULBs</span>
                  </div>

                  <div className="mt-3.5 border-t border-slate-100 pt-3.5 text-xs">
                    {loading ? (
                      <span className="text-slate-400">Checking listings...</span>
                    ) : count > 0 ? (
                      <div>
                        <p className="font-semibold text-emerald-700 tabular-nums">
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

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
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
