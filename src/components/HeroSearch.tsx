import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Building2,
  Home,
  KeyRound,
  LayoutGrid,
  MapPin,
  Search,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react';
import {
  ODISHA_DISTRICTS,
  ODISHA_GEOGRAPHY_METADATA,
  getDistrictBySlug,
} from '../data/odishaGeography';
import { recordRecentSearch } from '../lib/localPreferences';
import { filterAndSortProperties } from '../lib/marketplaceService';
import { FurnishingStatus, PropertyListing } from '../types/marketplace';
import heroOdishaImg from '../assets/images/hero_odisha_home_1796042322629.jpg';
import duskResidencesImg from '../assets/images/odisha_dusk_residences_1797010038079.jpg';

type HeroSearchTab = 'all' | 'homes' | 'apartments' | 'pg' | 'rooms' | 'commercial';

interface HeroSearchProps {
  totalActiveListings: number;
  activeDistrictsCount: number;
  availableListings?: PropertyListing[];
  countsByDistrict?: Record<string, number>;
  listingsLoading?: boolean;
}

const SEARCH_TABS: Array<{
  id: HeroSearchTab;
  label: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  hint: string;
}> = [
  {
    id: 'all',
    label: 'All Rentals',
    Icon: LayoutGrid,
    hint: 'Search every house, flat, room, PG, and commercial rental across Odisha',
  },
  {
    id: 'homes',
    label: 'Homes & Flats',
    Icon: Home,
    hint: 'Independent houses, duplexes, builder floors, and residential flats',
  },
  {
    id: 'apartments',
    label: 'Apartments',
    Icon: Building2,
    hint: 'Society flats and 1, 2, 3+ BHK apartments across Odisha cities',
  },
  {
    id: 'pg',
    label: 'PG / Hostel',
    Icon: BedDouble,
    hint: 'Paying guest accommodations and student hostels near campuses and IT hubs',
  },
  {
    id: 'rooms',
    label: 'Single Rooms',
    Icon: KeyRound,
    hint: 'Private and shared rooms for students, professionals, and solo renters',
  },
  {
    id: 'commercial',
    label: 'Commercial',
    Icon: Store,
    hint: 'Shops, office spaces, showrooms, warehouses, and godowns',
  },
];

const TOP_DISTRICTS: Array<{ slug: string; name: string }> = [
  { slug: 'khordha', name: 'Khordha' },
  { slug: 'cuttack', name: 'Cuttack' },
  { slug: 'puri', name: 'Puri' },
  { slug: 'ganjam', name: 'Ganjam' },
  { slug: 'sundargarh', name: 'Sundargarh' },
  { slug: 'sambalpur', name: 'Sambalpur' },
  { slug: 'balasore', name: 'Balasore' },
  { slug: 'angul', name: 'Angul' },
];

const QUICK_ODISHA_HUBS: Array<{
  label: string;
  districtSlug: string;
  ulb?: string;
}> = [
  { label: 'Bhubaneswar', districtSlug: 'khordha', ulb: 'Bhubaneswar Municipal Corporation' },
  { label: 'Cuttack', districtSlug: 'cuttack', ulb: 'Cuttack Municipal Corporation' },
  { label: 'Puri', districtSlug: 'puri', ulb: 'Puri Municipality' },
  { label: 'Rourkela', districtSlug: 'sundargarh', ulb: 'Rourkela Municipal Corporation' },
  { label: 'Sambalpur', districtSlug: 'sambalpur', ulb: 'Sambalpur Municipal Corporation' },
  { label: 'Berhampur', districtSlug: 'ganjam', ulb: 'Berhampur Municipal Corporation' },
];

interface AnimatedTabBadgeProps {
  count: number;
  active: boolean;
  loading: boolean;
}

const AnimatedTabBadge: React.FC<AnimatedTabBadgeProps> = ({ count, active, loading }) => {
  const [displayValue, setDisplayValue] = useState(count);
  const prevRef = useRef(count);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = count;
    if (startVal === endVal) {
      setDisplayValue(endVal);
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      prevRef.current = endVal;
      setDisplayValue(endVal);
      return;
    }

    let rafId = 0;
    const duration = 260;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(startVal + (endVal - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = endVal;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      prevRef.current = endVal;
    };
  }, [count]);

  if (loading) {
    return (
      <span
        aria-hidden="true"
        className={`inline-block h-4 w-5 rounded ${
          active ? 'bg-white/25' : 'skeleton-shimmer'
        }`}
      />
    );
  }

  return (
    <span
      key={count}
      aria-label={`${count} live listings`}
      className={`animate-count-badge inline-flex min-w-[20px] items-center justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none tabular-nums transition-colors duration-150 ${
        active
          ? 'bg-white/20 text-white'
          : count > 0
            ? 'bg-[#0D9488]/12 text-[#0F766E]'
            : 'bg-[#E5DFD3]/80 text-slate-500'
      }`}
    >
      {displayValue}
    </span>
  );
};

export const HeroSearch: React.FC<HeroSearchProps> = ({
  totalActiveListings,
  activeDistrictsCount,
  availableListings = [],
  countsByDistrict = {},
  listingsLoading = false,
}) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<HeroSearchTab>('all');
  const [districtSlug, setDistrictSlug] = useState('');
  const [blockOrUlb, setBlockOrUlb] = useState('');
  const [queryText, setQueryText] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [bhk, setBhk] = useState('');
  const [tenantPref, setTenantPref] = useState('');
  const [furnishing, setFurnishing] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const selectedDistrict = useMemo(() => getDistrictBySlug(districtSlug), [districtSlug]);
  const activeTabMeta = useMemo(
    () => SEARCH_TABS.find((t) => t.id === activeTab) || SEARCH_TABS[0],
    [activeTab]
  );

  // Scope tab badge counts dynamically to the active quick-selected or dropdown district
  const scopedListings = useMemo(() => {
    if (!districtSlug) return availableListings;
    return availableListings.filter((item) => item.districtSlug === districtSlug);
  }, [availableListings, districtSlug]);

  const tabCounts = useMemo<Record<HeroSearchTab, number>>(() => {
    let homes = 0;
    let apartments = 0;
    let pg = 0;
    let rooms = 0;
    let commercial = 0;
    for (const item of scopedListings) {
      if (item.category === 'residential') homes += 1;
      if (item.propertyType === 'Apartment / Flat') apartments += 1;
      if (item.propertyType === 'PG') pg += 1;
      if (item.propertyType === 'Room') rooms += 1;
      if (item.category === 'commercial') commercial += 1;
    }
    return {
      all: scopedListings.length,
      homes,
      apartments,
      pg,
      rooms,
      commercial,
    };
  }, [scopedListings]);

  // Exact live match count preview matching the full search filter state
  const liveMatchCount = useMemo(() => {
    if (listingsLoading) return null;
    const category =
      activeTab === 'homes' ? 'residential' : activeTab === 'commercial' ? 'commercial' : '';
    const propertyType =
      activeTab === 'apartments'
        ? 'Apartment / Flat'
        : activeTab === 'pg'
          ? 'PG'
          : activeTab === 'rooms'
            ? 'Room'
            : '';

    return filterAndSortProperties(availableListings, {
      query: queryText,
      districtSlug,
      blockSlug: blockOrUlb.startsWith('block:') ? blockOrUlb.slice(6) : '',
      ulbName: blockOrUlb.startsWith('ulb:') ? blockOrUlb.slice(4) : '',
      locality: '',
      category,
      propertyType,
      minRent: '',
      maxRent: budgetMax,
      bhk: activeTab !== 'commercial' && activeTab !== 'pg' && activeTab !== 'rooms' ? bhk : '',
      furnishing: (furnishing as FurnishingStatus | '') || '',
      floorGroup: '',
      tenantPreference:
        activeTab === 'pg' || activeTab === 'rooms' || activeTab === 'commercial' ? tenantPref : '',
      amenities: [],
      availability: 'available_only',
      verifiedOnly: false,
      sort: 'relevant',
    }).length;
  }, [
    listingsLoading,
    availableListings,
    activeTab,
    queryText,
    districtSlug,
    blockOrUlb,
    budgetMax,
    bhk,
    furnishing,
    tenantPref,
  ]);

  const buildTabParams = (params: URLSearchParams) => {
    if (activeTab === 'homes') {
      params.set('category', 'residential');
    } else if (activeTab === 'apartments') {
      params.set('type', 'Apartment / Flat');
    } else if (activeTab === 'pg') {
      params.set('type', 'PG');
    } else if (activeTab === 'rooms') {
      params.set('type', 'Room');
    } else if (activeTab === 'commercial') {
      params.set('category', 'commercial');
    }
  };

  const handleTabChange = (nextTab: HeroSearchTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'commercial' || nextTab === 'pg' || nextTab === 'rooms') {
      setBhk('');
    }
    if (nextTab !== activeTab) {
      setTenantPref('');
    }
  };

  const handleQuickDistrictSelect = (slug: string) => {
    setDistrictSlug((prev) => (prev === slug && slug !== '' ? '' : slug));
    setBlockOrUlb('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (queryText.trim()) params.set('q', queryText.trim());
    if (budgetMax) params.set('maxRent', budgetMax);
    if (bhk && activeTab !== 'commercial' && activeTab !== 'pg' && activeTab !== 'rooms') {
      params.set('bhk', bhk);
    }
    if (
      tenantPref &&
      (activeTab === 'pg' || activeTab === 'rooms' || activeTab === 'commercial')
    ) {
      params.set('tenant', tenantPref);
    }
    if (furnishing) {
      params.set('furnishing', furnishing);
    }

    buildTabParams(params);

    if (blockOrUlb.startsWith('ulb:')) {
      params.set('ulb', blockOrUlb.slice(4));
    } else if (blockOrUlb.startsWith('block:')) {
      params.set('block', blockOrUlb.slice(6));
    }

    let targetPath = '/odisha-rentals';
    if (districtSlug && blockOrUlb.startsWith('block:')) {
      targetPath = `/odisha/${districtSlug}/${blockOrUlb.slice(6)}`;
    } else if (districtSlug) {
      targetPath = `/odisha/${districtSlug}`;
    }

    const qs = params.toString();
    const finalUrl = qs ? `${targetPath}?${qs}` : targetPath;
    const labelParts = [
      queryText.trim(),
      selectedDistrict?.name,
      budgetMax ? `Under ₹${budgetMax}` : '',
      activeTab !== 'all' ? activeTabMeta.label : '',
    ].filter(Boolean);

    if (labelParts.length > 0) {
      recordRecentSearch(labelParts.join(' · '), finalUrl);
    }
    navigate(finalUrl);
  };

  const handleQuickHubClick = (hub: (typeof QUICK_ODISHA_HUBS)[number]) => {
    const params = new URLSearchParams();
    buildTabParams(params);
    if (hub.ulb) params.set('ulb', hub.ulb);
    if (budgetMax) params.set('maxRent', budgetMax);
    const qs = params.toString();
    const url = qs ? `/odisha/${hub.districtSlug}?${qs}` : `/odisha/${hub.districtSlug}`;
    recordRecentSearch(hub.label, url);
    navigate(url);
  };

  const isTopDistrictSelected = TOP_DISTRICTS.some((d) => d.slug === districtSlug);

  return (
    <section className="relative bg-[#F6F3EC]">
      {/* Upper Deep Coastal Odisha Navy Stage with Dusk Architectural Backdrop */}
      <div className="relative overflow-hidden bg-[#071E36] text-white">
        <img
          src={duskResidencesImg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#06182C]/96 via-[#0A2B4F]/88 to-[#0B3357]/74"
        />
        {/* Warm Sandstone & Teal Architectural Base Trim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#0D9488] via-[#C89B54] to-[#EA580C]"
        />

        <div className="relative mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 sm:pt-12 sm:pb-24 lg:px-8 lg:pt-14 lg:pb-28">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Editorial Column */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-[#D4A85F]">
                Odisha&rsquo;s Direct Rental Discovery &middot; {ODISHA_GEOGRAPHY_METADATA.totalDistricts}{' '}
                Districts &middot; {ODISHA_GEOGRAPHY_METADATA.totalBlocks} Blocks
              </p>

              <h1
                className="mt-3 font-display font-extrabold tracking-tight text-white leading-[1.06]"
                style={{ fontSize: 'clamp(2.25rem, 3.9vw, 3.55rem)' }}
              >
                Find Your Place. Make It Home.
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-[17px]">
                Discover genuine rental homes, apartments, PGs, single rooms, and commercial spaces
                published directly by owners across every city, block, and NAC in Odisha.
              </p>

              {/* Clean unboxed marketplace facts row */}
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-white/15 pt-5 text-sm text-slate-200 tabular-nums">
                <div>
                  <span className="font-display font-bold text-white">
                    {totalActiveListings > 0
                      ? `${totalActiveListings} Live Rentals`
                      : `${ODISHA_GEOGRAPHY_METADATA.totalDistricts} Districts`}
                  </span>
                  {totalActiveListings > 0 && activeDistrictsCount > 0 && (
                    <span className="text-slate-300">
                      {' '}
                      across {activeDistrictsCount} districts
                    </span>
                  )}
                </div>
                <span aria-hidden="true" className="hidden h-3.5 w-px bg-white/25 sm:inline-block" />
                <div>
                  <span className="font-display font-bold text-white">
                    {ODISHA_GEOGRAPHY_METADATA.totalBlocks} Blocks
                  </span>
                  <span className="text-slate-300"> &amp; Urban Local Bodies</span>
                </div>
                <span aria-hidden="true" className="hidden h-3.5 w-px bg-white/25 sm:inline-block" />
                <div>
                  <span className="font-display font-bold text-[#5EEAD4]">Direct Owner Connect</span>
                  <span className="text-slate-300"> · Zero renter login</span>
                </div>
              </div>
            </div>

            {/* Right Architectural Odisha Showcase Frame */}
            <div className="flex flex-col lg:col-span-5">
              <div className="relative flex-1 min-h-[250px] sm:min-h-[290px] overflow-hidden rounded-2xl border border-white/20 bg-[#081F3A] shadow-[0_24px_55px_-16px_rgba(3,12,24,0.85)]">
                {!heroImgFailed ? (
                  <img
                    src={heroOdishaImg}
                    alt="Contemporary residential apartments and sunlit villas across Odisha neighborhoods"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F3D6E] to-[#0D9488] p-8 text-white">
                    <p className="font-display text-xl font-bold">
                      GharSetu Odisha &mdash; Statewide Rental Discovery
                    </p>
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#051425]/92 via-[#051425]/30 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 text-white">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#5EEAD4]">
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Statewide Administrative Mapping</span>
                  </div>
                  <p className="mt-1.5 font-display text-base sm:text-lg font-bold leading-snug text-white">
                    From Bhubaneswar &amp; Cuttack to every block, municipality, and NAC.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3 text-xs text-slate-200">
                    <span>Direct owner contact &amp; transparent terms</span>
                    <Link
                      to="/districts"
                      className="inline-flex items-center gap-1 font-semibold text-[#D4A85F] hover:text-white transition-colors whitespace-nowrap"
                    >
                      <span>Explore 30 districts</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping Prominent Tabbed Property Search Dock */}
      <div className="relative z-10 mx-auto -mt-14 max-w-7xl px-4 pb-8 sm:-mt-16 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSubmit}
          className="relative overflow-hidden rounded-2xl border border-[#DFD7C8] bg-white p-4 shadow-[0_22px_50px_-18px_rgba(7,30,54,0.28)] sm:p-6"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0F3D6E] via-[#0D9488] to-[#C89B54]"
          />

          {/* Top Bar inside Search Dock: Rental Type Tabs with Animated Live Count Badges */}
          <div className="flex flex-col gap-3 border-b border-[#EFEAE0] pb-4 pt-1 xl:flex-row xl:items-center xl:justify-between">
            <div
              role="tablist"
              aria-label="Rental property types"
              className="flex items-center gap-1.5 overflow-x-auto rounded-xl bg-[#EFEAE0]/80 p-1.5 no-scrollbar"
            >
              {SEARCH_TABS.map(({ id, label, Icon }) => {
                const active = activeTab === id;
                const count = tabCounts[id] ?? 0;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleTabChange(id)}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D6E] ${
                      active
                        ? 'bg-[#0F3D6E] text-white shadow-sm'
                        : 'text-slate-700 hover:bg-white hover:text-[#071E36]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                    <span>{label}</span>
                    <AnimatedTabBadge
                      count={count}
                      active={active}
                      loading={listingsLoading}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-4 text-xs text-slate-600">
              <span className="hidden 2xl:inline truncate max-w-[260px]">{activeTabMeta.hint}</span>
              <Link
                to="/owner/list-property"
                className="inline-flex items-center gap-1 font-semibold text-[#0F3D6E] hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Are you a property owner? List free</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Quick-Select Top District Segmented Bar */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-b border-[#EFEAE0] pb-3.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0">
              <MapPin className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
              <span>Quick District Filter:</span>
            </span>

            <div
              role="group"
              aria-label="Quick filter by top Odisha districts"
              className="flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar"
            >
              <button
                type="button"
                aria-pressed={districtSlug === ''}
                onClick={() => handleQuickDistrictSelect('')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D6E] ${
                  districtSlug === ''
                    ? 'border-[#0F3D6E] bg-[#0F3D6E] text-white shadow-xs'
                    : 'border-[#E5DFD3] bg-[#F6F3EC] text-slate-700 hover:border-[#0F3D6E]/45 hover:bg-white'
                }`}
              >
                <span>All Districts</span>
                {!listingsLoading && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums ${
                      districtSlug === ''
                        ? 'bg-white/20 text-white'
                        : 'bg-[#E5DFD3]/80 text-slate-700'
                    }`}
                  >
                    {totalActiveListings}
                  </span>
                )}
              </button>

              {TOP_DISTRICTS.map((dist) => {
                const selected = districtSlug === dist.slug;
                const dCount = countsByDistrict[dist.slug] || 0;
                return (
                  <button
                    key={dist.slug}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleQuickDistrictSelect(dist.slug)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                      selected
                        ? 'border-[#0D9488] bg-[#0D9488] text-white shadow-xs'
                        : 'border-[#E5DFD3] bg-[#F6F3EC] text-slate-700 hover:border-[#0D9488]/60 hover:bg-white hover:text-[#071E36]'
                    }`}
                  >
                    <span>{dist.name}</span>
                    {!listingsLoading && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums ${
                          selected
                            ? 'bg-white/20 text-white'
                            : dCount > 0
                              ? 'bg-[#0D9488]/12 text-[#0F766E]'
                              : 'bg-[#E5DFD3]/70 text-slate-500'
                        }`}
                      >
                        {dCount}
                      </span>
                    )}
                  </button>
                );
              })}

              {selectedDistrict && !isTopDistrictSelected && (
                <button
                  type="button"
                  aria-pressed={true}
                  onClick={() => handleQuickDistrictSelect('')}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#0D9488] bg-[#0D9488] px-3 py-1 text-xs font-semibold text-white shadow-xs whitespace-nowrap shrink-0"
                >
                  <span>{selectedDistrict.name}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            {selectedDistrict && (
              <Link
                to={`/odisha/${selectedDistrict.slug}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:text-[#0F3D6E] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open {selectedDistrict.name} page</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          {/* Search Controls Grid */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <label htmlFor="hero-district" className="block text-xs font-semibold text-slate-700">
                District
              </label>
              <select
                id="hero-district"
                value={districtSlug}
                onChange={(e) => {
                  setDistrictSlug(e.target.value);
                  setBlockOrUlb('');
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F3D6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15"
              >
                <option value="">All 30 Districts</option>
                {ODISHA_DISTRICTS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="hero-block" className="block text-xs font-semibold text-slate-700">
                Block / City / Town
              </label>
              <select
                id="hero-block"
                value={blockOrUlb}
                onChange={(e) => setBlockOrUlb(e.target.value)}
                disabled={!selectedDistrict}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2.5 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-[#0F3D6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15"
              >
                <option value="">
                  {selectedDistrict ? 'Any Block / City / Town' : 'Select district first'}
                </option>
                {selectedDistrict && selectedDistrict.ulbs.length > 0 && (
                  <optgroup label="Urban Local Bodies">
                    {selectedDistrict.ulbs.map((u) => (
                      <option key={u.name} value={`ulb:${u.name}`}>
                        {u.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                {selectedDistrict && (
                  <optgroup label={`Official Blocks (${selectedDistrict.blocks.length})`}>
                    {selectedDistrict.blocks.map((b) => (
                      <option key={b.slug} value={`block:${b.slug}`}>
                        {b.name} Block
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="hero-budget" className="block text-xs font-semibold text-slate-700">
                Max Monthly Rent
              </label>
              <select
                id="hero-budget"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F3D6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15"
              >
                <option value="">Any Budget</option>
                <option value="5000">Up to ₹5,000</option>
                <option value="10000">Up to ₹10,000</option>
                <option value="15000">Up to ₹15,000</option>
                <option value="25000">Up to ₹25,000</option>
                <option value="50000">Up to ₹50,000</option>
              </select>
            </div>

            {/* Dynamic 4th Field based on selected rental tab */}
            {activeTab === 'pg' || activeTab === 'rooms' ? (
              <div className="lg:col-span-2">
                <label htmlFor="hero-tenant" className="block text-xs font-semibold text-slate-700">
                  Tenant Type
                </label>
                <select
                  id="hero-tenant"
                  value={tenantPref}
                  onChange={(e) => setTenantPref(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F3D6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15"
                >
                  <option value="">Any Resident</option>
                  <option value="Student">Student</option>
                  <option value="Working Professional">Working Professional</option>
                  <option value="Male Bachelor">Male Bachelor</option>
                  <option value="Female Bachelor">Female Bachelor</option>
                  <option value="Family">Family</option>
                </select>
              </div>
            ) : activeTab === 'commercial' ? (
              <div className="lg:col-span-2">
                <label
                  htmlFor="hero-commercial-use"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Use Preference
                </label>
                <select
                  id="hero-commercial-use"
                  value={tenantPref}
                  onChange={(e) => setTenantPref(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F3D6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15"
                >
                  <option value="">Any Business Use</option>
                  <option value="Shopkeeper">Shop / Retail</option>
                  <option value="Office Use">Office Use</option>
                  <option value="Company / Corporate">Corporate</option>
                  <option value="Commercial Use">Warehouse / Commercial</option>
                </select>
              </div>
            ) : (
              <div className="lg:col-span-2">
                <label htmlFor="hero-bhk" className="block text-xs font-semibold text-slate-700">
                  Configuration
                </label>
                <select
                  id="hero-bhk"
                  value={bhk}
                  onChange={(e) => setBhk(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F3D6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15"
                >
                  <option value="">Any Size / BHK</option>
                  <option value="1 RK">1 RK / Studio</option>
                  <option value="1 BHK">1 BHK</option>
                  <option value="2 BHK">2 BHK</option>
                  <option value="3 BHK">3 BHK</option>
                  <option value="4 BHK">4 BHK</option>
                  <option value="5+ BHK">5+ BHK</option>
                </select>
              </div>
            )}

            <div className="lg:col-span-2">
              <label htmlFor="hero-furnishing" className="block text-xs font-semibold text-slate-700">
                Furnishing
              </label>
              <select
                id="hero-furnishing"
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F3D6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15"
              >
                <option value="">Any Furnishing</option>
                <option value="unfurnished">Unfurnished</option>
                <option value="semi_furnished">Semi-Furnished</option>
                <option value="fully_furnished">Fully Furnished</option>
              </select>
            </div>
          </div>

          {/* Locality Keyword Bar + Primary Coral Search CTA */}
          <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0D9488]"
                aria-hidden="true"
              />
              <input
                id="hero-query"
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                aria-label="Locality, landmark, or PIN code"
                placeholder="Search locality, landmark, or PIN code (e.g. Patia, Nayapalli, CDA Sector 6, 751024)"
                className="min-h-[48px] w-full rounded-xl border border-[#D8D0C1] bg-[#FAF8F4] py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D6E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D6E]/15"
              />
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F06418] to-[#EA580C] px-7 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(234,88,12,0.7)] hover:from-[#EA580C] hover:to-[#C2410C] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>
                {selectedDistrict
                  ? `Search ${selectedDistrict.name}`
                  : 'Search Properties'}
              </span>
              {liveMatchCount !== null && (
                <span className="rounded bg-white/20 px-2 py-0.5 font-mono text-xs font-bold leading-none tabular-nums">
                  {liveMatchCount}
                </span>
              )}
            </button>
          </div>

          {/* Interactive Popular Cities Quick Links */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-slate-600">Popular city hubs:</span>
              {QUICK_ODISHA_HUBS.map((hub) => (
                <button
                  key={hub.label}
                  type="button"
                  onClick={() => handleQuickHubClick(hub)}
                  className="rounded-lg border border-[#E5DFD3] bg-[#F6F3EC] px-2.5 py-1.5 text-xs font-semibold text-[#0F3D6E] hover:border-[#0D9488] hover:bg-white hover:text-[#0D9488] transition-colors whitespace-nowrap shrink-0"
                >
                  {hub.label}
                </button>
              ))}
            </div>

            <span className="text-xs font-medium text-slate-500">
              All 30 districts covered &middot; Browse freely without sign-up
            </span>
          </div>
        </form>
      </div>
    </section>
  );
};
