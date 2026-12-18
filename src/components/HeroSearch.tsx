import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Building2,
  Compass,
  Home,
  KeyRound,
  Layers,
  LayoutGrid,
  MapPin,
  Search,
  ShieldCheck,
  Store,
  Wallet,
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
import heroSunlitAptImg from '../assets/images/hero_sunlit_odisha_apartments_1797603900293.jpg';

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
    label: 'Homes & Villas',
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

const TOP_DISTRICTS: Array<{ slug: string; name: string; pastelClass: string }> = [
  { slug: 'khordha', name: 'Khordha', pastelClass: 'bg-[#F5F3FF] border-[#5146E5]/18 text-[#5146E5]' },
  { slug: 'cuttack', name: 'Cuttack', pastelClass: 'bg-[#F0F6FF] border-[#5146E5]/15 text-[#172033]' },
  { slug: 'puri', name: 'Puri', pastelClass: 'bg-[#E6FAF7] border-[#0DAB9A]/25 text-[#097B6E]' },
  { slug: 'ganjam', name: 'Ganjam', pastelClass: 'bg-[#FFF2E8] border-[#F58A35]/25 text-[#C05408]' },
  { slug: 'sundargarh', name: 'Sundargarh', pastelClass: 'bg-[#F5F3FF] border-[#8B5CF6]/20 text-[#6D28D9]' },
  { slug: 'sambalpur', name: 'Sambalpur', pastelClass: 'bg-[#F0F6FF] border-[#5146E5]/15 text-[#172033]' },
  { slug: 'balasore', name: 'Balasore', pastelClass: 'bg-[#E6FAF7] border-[#0DAB9A]/20 text-[#097B6E]' },
  { slug: 'angul', name: 'Angul', pastelClass: 'bg-[#FFF2E8] border-[#F58A35]/20 text-[#C05408]' },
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
    const duration = 240;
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
      className={`animate-count-badge inline-flex min-w-[20px] items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums transition-colors duration-150 ${
        active
          ? 'bg-white/22 text-white'
          : count > 0
            ? 'bg-[#E6FAF7] text-[#0DAB9A]'
            : 'bg-[#E8EAF0] text-[#64748B]'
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
    <section className="relative overflow-hidden bg-gradient-to-b from-[#FFFFFF] via-[#F5F3FF]/75 to-[#F5F3FF]">
      {/* Soft Colorful Pastel Ambient Lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-[-6%] h-[360px] w-[360px] rounded-full bg-[#5146E5]/8 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-[-4%] h-[340px] w-[340px] rounded-full bg-[#0DAB9A]/10 blur-[100px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 left-1/3 h-60 w-60 rounded-full bg-[#F58A35]/10 blur-[95px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-9 pb-14 sm:px-6 sm:pt-12 sm:pb-18 lg:px-8 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-[12px] font-bold tracking-wide text-[#5146E5]">
              <span className="h-1.5 w-6 rounded-full bg-gradient-to-r from-[#5146E5] to-[#0DAB9A]" aria-hidden="true" />
              <span>
                Verified Odisha Rental Platform &middot; {ODISHA_GEOGRAPHY_METADATA.totalDistricts}{' '}
                Districts &middot; {ODISHA_GEOGRAPHY_METADATA.totalBlocks} Blocks
              </span>
            </p>

            <h1
              className="mt-3 max-w-xl font-display font-bold tracking-tight text-[#172033] leading-[1.08]"
              style={{ fontSize: 'clamp(2.35rem, 3.5vw, 3.25rem)' }}
            >
              Find Your Perfect Space in Odisha.
            </h1>

            <p className="mt-4 max-w-lg text-[13px] sm:text-[14px] leading-relaxed text-[#64748B]">
              Browse owner-published homes, bright apartments, PGs, single rooms, student housing,
              and commercial spaces accurately mapped across every district, block, and locality.
            </p>

            {/* Primary Indigo-Purple Gradient & Secondary Outlined CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/odisha-rentals"
                className="btn-gradient-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] sm:text-[14px] font-semibold whitespace-nowrap"
              >
                <span>Explore Properties</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/districts"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E8EAF0] bg-white px-4.5 py-2.5 text-[13px] sm:text-[14px] font-semibold text-[#172033] shadow-xs hover:border-[#5146E5] hover:text-[#5146E5] transition-colors whitespace-nowrap"
              >
                <Compass className="h-4 w-4 text-[#0DAB9A]" aria-hidden="true" />
                <span>Explore Districts</span>
              </Link>
            </div>

            {/* Compact Statistics with Colorful Icons */}
            <dl className="mt-8 grid grid-cols-3 gap-3 sm:gap-4 border-t border-[#E8EAF0] pt-5 tabular-nums">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F5F3FF] text-[#5146E5]">
                  <Home className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-[11px] font-semibold text-[#64748B]">Live Properties</dt>
                  <dd className="mt-0.5 font-mono text-[19px] sm:text-[21px] font-bold text-[#172033]">
                    {listingsLoading ? '—' : totalActiveListings}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border-l border-[#E8EAF0] pl-3 sm:pl-4">
                <span className="mt-0.5 hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6FAF7] text-[#0DAB9A]">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-[11px] font-semibold text-[#64748B]">Odisha Districts</dt>
                  <dd className="mt-0.5 font-mono text-[19px] sm:text-[21px] font-bold text-[#0DAB9A]">
                    {ODISHA_GEOGRAPHY_METADATA.totalDistricts}
                    {activeDistrictsCount > 0 && (
                      <span className="ml-1 font-sans text-[11px] font-medium text-[#64748B]">
                        ({activeDistrictsCount})
                      </span>
                    )}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5 border-l border-[#E8EAF0] pl-3 sm:pl-4">
                <span className="mt-0.5 hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FFF2E8] text-[#F58A35]">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-[11px] font-semibold text-[#64748B]">Blocks &amp; ULBs</dt>
                  <dd className="mt-0.5 font-mono text-[19px] sm:text-[21px] font-bold text-[#172033]">
                    {ODISHA_GEOGRAPHY_METADATA.totalBlocks}
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Right Bright Sunlit Luxury Apartment Photograph + Floating White Info Cards */}
          <div className="relative lg:col-span-6">
            <div className="relative h-full min-h-[290px] overflow-hidden rounded-[18px] border border-[#E8EAF0] bg-[#F0F6FF] shadow-[0_24px_56px_-18px_rgba(23,32,51,0.18)]">
              {!heroImgFailed ? (
                <img
                  src={heroSunlitAptImg}
                  alt="Sunlit luxury modern Indian residential apartment complex with glass balconies and landscaped courtyard in Odisha"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover aspect-[16/10] lg:aspect-auto"
                />
              ) : (
                <div className="flex h-full min-h-[290px] w-full items-center justify-center bg-gradient-to-br from-[#F5F3FF] to-[#F0F6FF] p-8 text-[#172033]">
                  <p className="font-display text-[17px] font-bold">
                    GharSetu Odisha &mdash; Verified Rental Architecture
                  </p>
                </div>
              )}

              {/* Light Soft Bottom Fade Only (Keeps Photograph Bright & Airy) */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#172033]/30 via-transparent to-transparent" />

              {/* Floating White Info Card Top-Left: Verified Location Coverage */}
              <div className="absolute left-3.5 top-3.5 sm:left-4 sm:top-4 rounded-[14px] border border-[#E8EAF0] bg-white/95 px-3.5 py-2.5 backdrop-blur-md shadow-[0_10px_28px_-10px_rgba(23,32,51,0.18)]">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#0DAB9A]" aria-hidden="true" />
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0DAB9A]">
                    Verified Locations
                  </p>
                </div>
                <p className="mt-0.5 font-mono text-[12px] font-bold text-[#172033] tabular-nums">
                  {ODISHA_GEOGRAPHY_METADATA.totalDistricts} Districts &middot;{' '}
                  {ODISHA_GEOGRAPHY_METADATA.totalBlocks} Blocks
                </p>
              </div>

              {/* Floating White Info Card Top-Right: Direct Owner Highlight */}
              <div className="hidden sm:block absolute right-4 top-4 rounded-[14px] border border-[#F58A35]/25 bg-[#FFF2E8]/95 px-3.5 py-2.5 backdrop-blur-md shadow-[0_10px_28px_-10px_rgba(23,32,51,0.14)]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#C05408]">
                  Direct Marketplace
                </p>
                <p className="mt-0.5 text-[12px] font-bold text-[#172033]">
                  Zero Mandatory Renter Login
                </p>
              </div>

              {/* Bottom Floating White Strip inside Showcase */}
              <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4">
                <div className="flex flex-col gap-2 rounded-[14px] border border-[#E8EAF0] bg-white/95 p-3.5 backdrop-blur-md shadow-[0_12px_32px_-12px_rgba(23,32,51,0.2)] sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0DAB9A]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Bhubaneswar &middot; Cuttack &middot; Puri &middot; Rourkela &middot; Sambalpur</span>
                    </div>
                    <p className="mt-0.5 font-display text-[14px] font-bold text-[#172033]">
                      Structured from District to Block, ULB &amp; Locality
                    </p>
                  </div>
                  <Link
                    to="/calculator"
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-[#5146E5] hover:text-[#F58A35] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Rent &amp; EMI Calculator</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating White Property Search Panel */}
      <div className="relative z-10 mx-auto -mt-8 max-w-7xl px-4 pb-10 sm:-mt-10 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSubmit}
          className="surface-glass relative overflow-hidden rounded-[18px] p-4 sm:p-6"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A]"
          />

          {/* Category Tabs Bar */}
          <div className="flex flex-col gap-3 border-b border-[#E8EAF0] pb-4 pt-1 xl:flex-row xl:items-center xl:justify-between">
            <div
              role="tablist"
              aria-label="Rental property types"
              className="flex items-center gap-1.5 overflow-x-auto rounded-[14px] border border-[#E8EAF0] bg-[#F8FAFC] p-1.5 no-scrollbar"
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
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5146E5] ${
                      active
                        ? 'bg-[#5146E5] text-white shadow-sm'
                        : 'text-[#64748B] hover:bg-white hover:text-[#172033]'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white' : 'text-[#5146E5]'}`}
                      aria-hidden={true}
                    />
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

            <div className="flex items-center justify-between gap-4 text-[12px] text-[#64748B]">
              <span className="hidden 2xl:inline truncate max-w-[260px]">{activeTabMeta.hint}</span>
              <Link
                to="/owner/list-property"
                className="inline-flex items-center gap-1 font-bold text-[#F58A35] hover:text-[#5146E5] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Own a property? List free</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Quick District Filter Chips with Subtle Colored Backgrounds */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-b border-[#E8EAF0] pb-3.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#64748B] whitespace-nowrap shrink-0">
              <MapPin className="h-3.5 w-3.5 text-[#0DAB9A]" aria-hidden="true" />
              <span>Quick District:</span>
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
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border px-3 py-1 text-[12px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5146E5] ${
                  districtSlug === ''
                    ? 'border-[#5146E5] bg-[#5146E5] text-white shadow-xs'
                    : 'border-[#E8EAF0] bg-[#F8FAFC] text-[#64748B] hover:border-[#5146E5]/50 hover:text-[#172033]'
                }`}
              >
                <span>All Districts</span>
                {!listingsLoading && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums ${
                      districtSlug === ''
                        ? 'bg-white/22 text-white'
                        : 'bg-white text-[#172033]'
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
                    className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border px-3 py-1 text-[12px] font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0DAB9A] ${
                      selected
                        ? 'border-[#0DAB9A] bg-[#0DAB9A] text-white shadow-xs'
                        : `${dist.pastelClass} hover:border-[#5146E5]`
                    }`}
                  >
                    <span>{dist.name}</span>
                    {!listingsLoading && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums ${
                          selected
                            ? 'bg-white/22 text-white'
                            : dCount > 0
                              ? 'bg-white/90 text-[#0DAB9A]'
                              : 'bg-white/75 text-[#64748B]'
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
                  className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-[#0DAB9A] bg-[#0DAB9A] px-3 py-1 text-[12px] font-semibold text-white whitespace-nowrap shrink-0"
                >
                  <span>{selectedDistrict.name}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            {selectedDistrict && (
              <Link
                to={`/odisha/${selectedDistrict.slug}`}
                className="inline-flex items-center gap-1 text-[12px] font-bold text-[#5146E5] hover:text-[#F58A35] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open {selectedDistrict.name} page</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          {/* Search Controls Grid with Light Grey Input Surfaces & Colorful Icons */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <label htmlFor="hero-district" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                <MapPin className="h-3.5 w-3.5 text-[#5146E5]" aria-hidden="true" />
                <span>District</span>
              </label>
              <select
                id="hero-district"
                value={districtSlug}
                onChange={(e) => {
                  setDistrictSlug(e.target.value);
                  setBlockOrUlb('');
                }}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#172033] focus:border-[#5146E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]/20"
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
              <label htmlFor="hero-block" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                <Building2 className="h-3.5 w-3.5 text-[#0DAB9A]" aria-hidden="true" />
                <span>Block / City / Town</span>
              </label>
              <select
                id="hero-block"
                value={blockOrUlb}
                onChange={(e) => setBlockOrUlb(e.target.value)}
                disabled={!selectedDistrict}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#172033] disabled:opacity-55 focus:border-[#5146E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]/20"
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
              <label htmlFor="hero-budget" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                <Wallet className="h-3.5 w-3.5 text-[#F58A35]" aria-hidden="true" />
                <span>Max Monthly Rent</span>
              </label>
              <select
                id="hero-budget"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#172033] focus:border-[#5146E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]/20"
              >
                <option value="">Any Budget</option>
                <option value="5000">Up to ₹5,000</option>
                <option value="10000">Up to ₹10,000</option>
                <option value="15000">Up to ₹15,000</option>
                <option value="25000">Up to ₹25,000</option>
                <option value="50000">Up to ₹50,000</option>
              </select>
            </div>

            {activeTab === 'pg' || activeTab === 'rooms' ? (
              <div className="lg:col-span-2">
                <label htmlFor="hero-tenant" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                  <BedDouble className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                  <span>Tenant Type</span>
                </label>
                <select
                  id="hero-tenant"
                  value={tenantPref}
                  onChange={(e) => setTenantPref(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#172033] focus:border-[#5146E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]/20"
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
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]"
                >
                  <Store className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                  <span>Use Preference</span>
                </label>
                <select
                  id="hero-commercial-use"
                  value={tenantPref}
                  onChange={(e) => setTenantPref(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#172033] focus:border-[#5146E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]/20"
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
                <label htmlFor="hero-bhk" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                  <Home className="h-3.5 w-3.5 text-[#8B5CF6]" aria-hidden="true" />
                  <span>Configuration</span>
                </label>
                <select
                  id="hero-bhk"
                  value={bhk}
                  onChange={(e) => setBhk(e.target.value)}
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#172033] focus:border-[#5146E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]/20"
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
              <label htmlFor="hero-furnishing" className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
                <Layers className="h-3.5 w-3.5 text-[#0DAB9A]" aria-hidden="true" />
                <span>Furnishing</span>
              </label>
              <select
                id="hero-furnishing"
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-medium text-[#172033] focus:border-[#5146E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]/20"
              >
                <option value="">Any Furnishing</option>
                <option value="Unfurnished">Unfurnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Fully Furnished">Fully Furnished</option>
              </select>
            </div>
          </div>

          {/* Location Keyword Input + Orange/Indigo Search Button */}
          <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0DAB9A]"
                aria-hidden="true"
              />
              <input
                id="hero-query"
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                aria-label="Locality, landmark, or PIN code"
                placeholder="Search locality, landmark, or PIN code (e.g. Patia, Nayapalli, CDA Sector 6, 751024)"
                className="min-h-[46px] w-full rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-[13px] sm:text-[14px] text-[#172033] placeholder:text-[#64748B]/75 focus:border-[#5146E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5146E5]/20"
              />
            </div>

            <button
              type="submit"
              className="btn-gradient-primary inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-[13px] sm:text-[14px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>
                {selectedDistrict ? `Search ${selectedDistrict.name}` : 'Search Properties'}
              </span>
              {liveMatchCount !== null && (
                <span className="rounded-md bg-white/22 px-2 py-0.5 font-mono text-[11px] font-bold leading-none tabular-nums">
                  {liveMatchCount}
                </span>
              )}
            </button>
          </div>

          {/* Interactive Popular Cities Strip */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EAF0] pt-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-bold text-[#64748B]">Popular hubs:</span>
              {QUICK_ODISHA_HUBS.map((hub) => (
                <button
                  key={hub.label}
                  type="button"
                  onClick={() => handleQuickHubClick(hub)}
                  className="rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-1 text-[12px] font-semibold text-[#64748B] hover:border-[#5146E5] hover:bg-[#F5F3FF] hover:text-[#5146E5] transition-colors whitespace-nowrap shrink-0"
                >
                  {hub.label}
                </button>
              ))}
            </div>

            <span className="text-[11px] font-medium text-[#64748B]">
              All 30 districts covered &middot; Browse freely without sign-up
            </span>
          </div>
        </form>
      </div>
    </section>
  );
};
