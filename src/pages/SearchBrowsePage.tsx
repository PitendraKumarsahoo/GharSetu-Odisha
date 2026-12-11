import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MapPin, SlidersHorizontal, X } from 'lucide-react';
import {
  ODISHA_DISTRICTS,
  getBlockInDistrict,
  getDistrictBySlug,
  getLocalitiesForDistrict,
} from '../data/odishaGeography';
import {
  BHK_OPTIONS,
  COMMERCIAL_AMENITIES,
  PROPERTY_TYPES,
  RESIDENTIAL_AMENITIES,
  TENANT_PREFERENCES,
} from '../data/propertyCatalog';
import {
  fetchActiveCustomGeography,
  fetchPublicProperties,
  filterAndSortProperties,
  incrementPropertyCounter,
} from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import {
  CustomGeographyItem,
  FurnishingStatus,
  PropertyCategory,
  PropertyListing,
  SearchFilters,
  SortOption,
} from '../types/marketplace';
import { EmptyState } from '../components/EmptyState';
import { ListingGridSkeleton } from '../components/ListingSkeleton';
import { PropertyCard } from '../components/PropertyCard';

const PAGE_SIZE = 12;

export const SearchBrowsePage: React.FC = () => {
  const { districtSlug: routeDistrict, blockSlug: routeBlock, localitySlug: routeLocality } =
    useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [allListings, setAllListings] = useState<PropertyListing[]>([]);
  const [customGeo, setCustomGeo] = useState<CustomGeographyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  const filters: SearchFilters = useMemo(() => {
    const amenitiesParam = searchParams.get('amenities') || '';
    return {
      query: searchParams.get('q') || '',
      districtSlug: routeDistrict || searchParams.get('district') || '',
      blockSlug: routeBlock || searchParams.get('block') || '',
      ulbName: searchParams.get('ulb') || '',
      locality: routeLocality
        ? decodeURIComponent(routeLocality).replace(/-/g, ' ')
        : searchParams.get('locality') || '',
      category: (searchParams.get('category') as PropertyCategory | '') || '',
      propertyType: searchParams.get('type') || '',
      minRent: searchParams.get('minRent') || '',
      maxRent: searchParams.get('maxRent') || '',
      bhk: searchParams.get('bhk') || '',
      furnishing: (searchParams.get('furnishing') as FurnishingStatus | '') || '',
      floorGroup: searchParams.get('floor') || '',
      tenantPreference: searchParams.get('tenant') || '',
      amenities: amenitiesParam ? amenitiesParam.split(',').filter(Boolean) : [],
      availability:
        (searchParams.get('avail') as SearchFilters['availability']) || 'available_only',
      verifiedOnly: searchParams.get('verified') === '1',
      sort: (searchParams.get('sort') as SortOption) || 'relevant',
    };
  }, [routeDistrict, routeBlock, routeLocality, searchParams]);

  const activeDistrict = useMemo(
    () => getDistrictBySlug(filters.districtSlug),
    [filters.districtSlug]
  );
  const activeBlock = useMemo(
    () =>
      filters.districtSlug && filters.blockSlug
        ? getBlockInDistrict(filters.districtSlug, filters.blockSlug)
        : undefined,
    [filters.districtSlug, filters.blockSlug]
  );

  useEffect(() => {
    const locationLabel = [
      filters.locality,
      activeBlock ? `${activeBlock.name} Block` : filters.ulbName,
      activeDistrict ? `${activeDistrict.name} District` : 'Odisha',
    ]
      .filter(Boolean)
      .join(', ');

    updateSeoMeta({
      title: `Rental Properties in ${locationLabel} — GharSetu Odisha`,
      description: `Browse verified homes, flats, rooms, PGs, and commercial rentals in ${locationLabel}. Filter by rent, BHK, furnishing, and tenant preference.`,
      canonicalPath: window.location.pathname,
    });
  }, [activeDistrict, activeBlock, filters.locality, filters.ulbName]);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([fetchPublicProperties(), fetchActiveCustomGeography().catch(() => [])])
      .then(([propsData, geoData]) => {
        if (!mounted) return;
        setAllListings(propsData);
        setCustomGeo(geoData);
        setError(null);
      })
      .catch(() => {
        if (!mounted) return;
        setError('Unable to load properties. Please try again.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const results = useMemo(
    () => filterAndSortProperties(allListings, filters),
    [allListings, filters]
  );

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const pagedResults = useMemo(
    () => results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [results, page]
  );

  const blockListingCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!activeDistrict) return counts;
    for (const item of allListings) {
      if (
        item.districtSlug === activeDistrict.slug &&
        item.status === 'published' &&
        (item.availabilityStatus === 'available' || item.availabilityStatus === 'available_soon') &&
        item.blockSlug
      ) {
        counts[item.blockSlug] = (counts[item.blockSlug] || 0) + 1;
      }
    }
    return counts;
  }, [allListings, activeDistrict]);

  const districtLocalities = useMemo(() => {
    if (!activeDistrict) return [];
    const fromCustom = getLocalitiesForDistrict(
      activeDistrict.slug,
      customGeo,
      activeBlock?.slug
    ).map((g) => g.localityName);
    const fromProps = allListings
      .filter(
        (p) =>
          p.districtSlug === activeDistrict.slug &&
          (!activeBlock || p.blockSlug === activeBlock.slug)
      )
      .map((p) => p.locality);
    return Array.from(new Set([...fromCustom, ...fromProps])).filter(Boolean);
  }, [activeDistrict, activeBlock, customGeo, allListings]);

  const updateQueryParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    setSearchParams(next, { state: { preserveScroll: true } });
  };

  const handleDistrictChange = (newDistrict: string) => {
    const next = new URLSearchParams(searchParams);
    next.delete('block');
    next.delete('ulb');
    next.delete('district');
    const qs = next.toString();
    if (newDistrict) {
      navigate(`/odisha/${newDistrict}${qs ? `?${qs}` : ''}`);
    } else {
      navigate(`/odisha-rentals${qs ? `?${qs}` : ''}`);
    }
  };

  const handleBlockChange = (newBlock: string) => {
    if (!activeDistrict) return;
    const next = new URLSearchParams(searchParams);
    next.delete('block');
    next.delete('ulb');
    const qs = next.toString();
    if (newBlock.startsWith('ulb:')) {
      next.set('ulb', newBlock.slice(4));
      navigate(`/odisha/${activeDistrict.slug}?${next.toString()}`);
    } else if (newBlock) {
      navigate(`/odisha/${activeDistrict.slug}/${newBlock}${qs ? `?${qs}` : ''}`);
    } else {
      navigate(`/odisha/${activeDistrict.slug}${qs ? `?${qs}` : ''}`);
    }
  };

  const clearAllFilters = () => {
    navigate('/odisha-rentals');
  };

  const toggleAmenity = (amenity: string) => {
    const exists = filters.amenities.includes(amenity);
    const next = exists
      ? filters.amenities.filter((a) => a !== amenity)
      : [...filters.amenities, amenity];
    updateQueryParam({ amenities: next.length ? next.join(',') : null });
  };

  const quickChips = [
    {
      label: 'Under ₹5,000',
      active: filters.maxRent === '5000',
      onClick: () =>
        updateQueryParam({ maxRent: filters.maxRent === '5000' ? null : '5000', minRent: null }),
    },
    {
      label: 'Under ₹10,000',
      active: filters.maxRent === '10000',
      onClick: () =>
        updateQueryParam({ maxRent: filters.maxRent === '10000' ? null : '10000', minRent: null }),
    },
    {
      label: '1 BHK',
      active: filters.bhk === '1 BHK',
      onClick: () => updateQueryParam({ bhk: filters.bhk === '1 BHK' ? null : '1 BHK' }),
    },
    {
      label: '2 BHK',
      active: filters.bhk === '2 BHK',
      onClick: () => updateQueryParam({ bhk: filters.bhk === '2 BHK' ? null : '2 BHK' }),
    },
    {
      label: '3 BHK',
      active: filters.bhk === '3 BHK',
      onClick: () => updateQueryParam({ bhk: filters.bhk === '3 BHK' ? null : '3 BHK' }),
    },
    {
      label: 'Family',
      active: filters.tenantPreference === 'Family',
      onClick: () =>
        updateQueryParam({ tenant: filters.tenantPreference === 'Family' ? null : 'Family' }),
    },
    {
      label: 'Bachelor',
      active: filters.tenantPreference === 'Bachelor',
      onClick: () =>
        updateQueryParam({ tenant: filters.tenantPreference === 'Bachelor' ? null : 'Bachelor' }),
    },
    {
      label: 'Furnished',
      active: filters.furnishing === 'Fully Furnished',
      onClick: () =>
        updateQueryParam({
          furnishing: filters.furnishing === 'Fully Furnished' ? null : 'Fully Furnished',
        }),
    },
    {
      label: 'Parking',
      active: filters.amenities.includes('Parking'),
      onClick: () => toggleAmenity('Parking'),
    },
    {
      label: 'Pet Friendly',
      active: filters.amenities.includes('Pet Friendly'),
      onClick: () => toggleAmenity('Pet Friendly'),
    },
    {
      label: 'Available Now',
      active: filters.availability === 'available_only',
      onClick: () => updateQueryParam({ avail: 'available_only' }),
    },
    {
      label: 'Verified Owner',
      active: filters.verifiedOnly,
      onClick: () => updateQueryParam({ verified: filters.verifiedOnly ? null : '1' }),
    },
  ];

  const availableAmenitiesList =
    filters.category === 'commercial' ? COMMERCIAL_AMENITIES : RESIDENTIAL_AMENITIES;

  const filterFormContent = (
    <div className="space-y-5">
      <div>
        <label htmlFor="f-query" className="block text-xs font-semibold text-slate-700">
          Keyword / Locality / PIN
        </label>
        <input
          id="f-query"
          type="text"
          value={filters.query}
          onChange={(e) => updateQueryParam({ q: e.target.value || null })}
          placeholder="Search locality, landmark, PIN..."
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="f-district" className="block text-xs font-semibold text-slate-700">
          District
        </label>
        <select
          id="f-district"
          value={filters.districtSlug}
          onChange={(e) => handleDistrictChange(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        >
          <option value="">All 30 Odisha Districts</option>
          {ODISHA_DISTRICTS.map((d) => (
            <option key={d.slug} value={d.slug}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {activeDistrict && (
        <div>
          <label htmlFor="f-block" className="block text-xs font-semibold text-slate-700">
            Block / Urban Local Body
          </label>
          <select
            id="f-block"
            value={filters.ulbName ? `ulb:${filters.ulbName}` : filters.blockSlug || ''}
            onChange={(e) => handleBlockChange(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
          >
            <option value="">All Blocks &amp; Towns in {activeDistrict.name}</option>
            <optgroup label="Urban Local Bodies">
              {activeDistrict.ulbs.map((u) => (
                <option key={u.name} value={`ulb:${u.name}`}>
                  {u.name}
                </option>
              ))}
            </optgroup>
            <optgroup label={`Blocks (${activeDistrict.blocks.length})`}>
              {activeDistrict.blocks.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name} Block
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      )}

      <div>
        <label htmlFor="f-category" className="block text-xs font-semibold text-slate-700">
          Category
        </label>
        <select
          id="f-category"
          value={filters.category}
          onChange={(e) => updateQueryParam({ category: e.target.value || null, type: null })}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        >
          <option value="">All Categories</option>
          <option value="residential">Residential</option>
          <option value="commercial">Commercial</option>
          <option value="other">Other (Land / Parking)</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-type" className="block text-xs font-semibold text-slate-700">
          Property Type
        </label>
        <select
          id="f-type"
          value={filters.propertyType}
          onChange={(e) => updateQueryParam({ type: e.target.value || null })}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        >
          <option value="">Any Property Type</option>
          {PROPERTY_TYPES.filter(
            (t) => !filters.category || t.category === filters.category
          ).map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <span className="block text-xs font-semibold text-slate-700">Monthly Rent (₹)</span>
        <div className="mt-1.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            aria-label="Minimum monthly rent"
            placeholder="Min ₹"
            value={filters.minRent}
            onChange={(e) => updateQueryParam({ minRent: e.target.value || null })}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm tabular-nums focus:border-[#0F3D6E] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            aria-label="Maximum monthly rent"
            placeholder="Max ₹"
            value={filters.maxRent}
            onChange={(e) => updateQueryParam({ maxRent: e.target.value || null })}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm tabular-nums focus:border-[#0F3D6E] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="f-bhk" className="block text-xs font-semibold text-slate-700">
          BHK Configuration
        </label>
        <select
          id="f-bhk"
          value={filters.bhk}
          onChange={(e) => updateQueryParam({ bhk: e.target.value || null })}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        >
          <option value="">Any BHK</option>
          {BHK_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-furnishing" className="block text-xs font-semibold text-slate-700">
          Furnishing
        </label>
        <select
          id="f-furnishing"
          value={filters.furnishing}
          onChange={(e) => updateQueryParam({ furnishing: e.target.value || null })}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        >
          <option value="">Any Furnishing</option>
          <option value="Unfurnished">Unfurnished</option>
          <option value="Semi-Furnished">Semi-Furnished</option>
          <option value="Fully Furnished">Fully Furnished</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-floor" className="block text-xs font-semibold text-slate-700">
          Floor
        </label>
        <select
          id="f-floor"
          value={filters.floorGroup}
          onChange={(e) => updateQueryParam({ floor: e.target.value || null })}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        >
          <option value="">Any Floor</option>
          <option value="ground">Ground Floor</option>
          <option value="1-3">1st – 3rd Floor</option>
          <option value="4-6">4th – 6th Floor</option>
          <option value="7+">7th+ Floor</option>
        </select>
      </div>

      <div>
        <label htmlFor="f-tenant" className="block text-xs font-semibold text-slate-700">
          Tenant Preference
        </label>
        <select
          id="f-tenant"
          value={filters.tenantPreference}
          onChange={(e) => updateQueryParam({ tenant: e.target.value || null })}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        >
          <option value="">Any Tenant</option>
          {TENANT_PREFERENCES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="f-avail" className="block text-xs font-semibold text-slate-700">
          Availability
        </label>
        <select
          id="f-avail"
          value={filters.availability}
          onChange={(e) => updateQueryParam({ avail: e.target.value })}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0F3D6E] focus:outline-none"
        >
          <option value="available_only">Available Properties Only</option>
          <option value="available_soon">Available Soon</option>
          <option value="include_rented">Include Rented / Unavailable</option>
        </select>
      </div>

      <div>
        <span className="block text-xs font-semibold text-slate-700">Amenities</span>
        <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1">
          {availableAmenitiesList.slice(0, 12).map((amenity) => (
            <label key={amenity} className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={filters.amenities.includes(amenity)}
                onChange={() => toggleAmenity(amenity)}
                className="h-4 w-4 rounded border-slate-300 text-[#0F3D6E] focus:ring-[#0F3D6E]"
              />
              <span>{amenity}</span>
            </label>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs font-medium text-slate-800">
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={(e) => updateQueryParam({ verified: e.target.checked ? '1' : null })}
          className="h-4 w-4 rounded border-slate-300 text-[#0F3D6E] focus:ring-[#0F3D6E]"
        />
        <span>Verified owner or property only</span>
      </label>

      <button
        type="button"
        onClick={clearAllFilters}
        className="w-full rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
      >
        Clear All Filters
      </button>
    </div>
  );

  const headingTitle = activeBlock
    ? `Rentals in ${activeBlock.name} Block, ${activeDistrict?.name}`
    : filters.ulbName && activeDistrict
    ? `Rentals in ${filters.ulbName}, ${activeDistrict.name}`
    : activeDistrict
    ? `${activeDistrict.name} Rental Properties`
    : 'Rental Properties Across Odisha';

  const headingSubtitle = activeDistrict
    ? `Find homes, rooms, flats, PGs, and commercial spaces across ${activeDistrict.name} district (${activeDistrict.blocks.length} official blocks · ${activeDistrict.ulbs.length} urban local bodies).`
    : 'Search across all 30 districts, 314 blocks, towns, and localities of Odisha.';

  const hasActiveFilters = Boolean(
    filters.districtSlug ||
      filters.query ||
      filters.propertyType ||
      filters.maxRent ||
      filters.minRent ||
      filters.bhk ||
      filters.furnishing ||
      filters.tenantPreference ||
      filters.amenities.length > 0 ||
      filters.verifiedOnly
  );

  return (
    <div>
      {/* Coastal Navy Location Banner Header */}
      <div className="banner-coastal-navy relative overflow-hidden border-b border-[#143B64] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#0D9488] via-[#C89B54] to-[#EA580C]"
        />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <Link to="/" className="hover:text-white transition-colors">
              Odisha
            </Link>
            <span>/</span>
            <Link to="/odisha-rentals" className="hover:text-white transition-colors">
              Rentals
            </Link>
            {activeDistrict && (
              <>
                <span>/</span>
                <Link
                  to={`/odisha/${activeDistrict.slug}`}
                  className="hover:text-white transition-colors"
                >
                  {activeDistrict.name}
                </Link>
              </>
            )}
            {activeBlock && (
              <>
                <span>/</span>
                <span className="font-semibold text-[#5EEAD4]">{activeBlock.name} Block</span>
              </>
            )}
          </nav>

          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {headingTitle}
              </h1>
              <p className="mt-1.5 max-w-3xl text-sm text-slate-200">{headingSubtitle}</p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4 text-[#5EEAD4]" aria-hidden="true" />
                Filters
              </button>

              <select
                aria-label="Sort listings"
                value={filters.sort}
                onChange={(e) => updateQueryParam({ sort: e.target.value })}
                className="rounded-xl border border-white/20 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-[#5EEAD4] focus:outline-none"
              >
                <option value="relevant">Sort: Recommended</option>
                <option value="newest">Sort: Newest</option>
                <option value="rent_asc">Sort: Rent Low to High</option>
                <option value="rent_desc">Sort: Rent High to Low</option>
                <option value="updated">Sort: Recently Updated</option>
              </select>
            </div>
          </div>

          {/* Quick Interactive Filter Controls */}
          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {quickChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.onClick}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  chip.active
                    ? 'border-[#EA580C] bg-[#EA580C] text-white shadow-xs'
                    : 'border-white/20 bg-white/10 text-slate-100 hover:bg-white/20'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* District Block / ULB Explorer Strip */}
        {activeDistrict && !activeBlock && (
          <div className="surface-architectural mb-8 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                <h2 className="font-display text-base font-extrabold text-[#071E36]">
                  Explore {activeDistrict.name} by Block &amp; Urban Local Body
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Subdivisions: {activeDistrict.subdivisions.join(', ')}
              </span>
            </div>

            {activeDistrict.ulbs.length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-2">
                {activeDistrict.ulbs.map((u) => (
                  <button
                    key={u.name}
                    type="button"
                    onClick={() =>
                      updateQueryParam({ ulb: filters.ulbName === u.name ? null : u.name })
                    }
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      filters.ulbName === u.name
                        ? 'border-[#0D9488] bg-[#0D9488] text-white'
                        : 'border-[#E5DFD3] bg-[#F6F3EC] text-slate-700 hover:border-[#0F3D6E] hover:bg-white'
                    }`}
                  >
                    {u.name}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6">
              {activeDistrict.blocks.map((block) => {
                const count = blockListingCounts[block.slug] || 0;
                return (
                  <Link
                    key={block.slug}
                    to={`/odisha/${activeDistrict.slug}/${block.slug}`}
                    className="rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] px-3 py-2 text-xs transition-colors hover:border-[#0F3D6E] hover:bg-white"
                  >
                    <p className="font-semibold text-slate-900 truncate">{block.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                      {count > 0 ? `${count} active` : '0 listings'}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Known Localities in District/Block */}
        {districtLocalities.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-700">Localities:</span>
            {districtLocalities.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => updateQueryParam({ locality: filters.locality === loc ? null : loc })}
                className={`rounded-lg border px-2.5 py-1 font-medium transition-colors ${
                  filters.locality === loc
                    ? 'border-[#0F3D6E] bg-[#0F3D6E] text-white'
                    : 'border-[#E5DFD3] bg-white text-slate-700 hover:border-[#0F3D6E]'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
        )}

        {/* Main Split: Desktop Sidebar Filters + Listing Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="hidden lg:block lg:col-span-3">
            <div className="surface-architectural sticky top-24 rounded-2xl p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                <h2 className="font-display text-base font-extrabold text-[#071E36]">
                  Filter Rentals
                </h2>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-[#EA580C] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
              {filterFormContent}
            </div>
          </aside>

          <div className="lg:col-span-9">
            {/* Result Count Bar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
              <span className="tabular-nums font-bold text-[#071E36]">
                {loading
                  ? 'Searching Odisha listings...'
                  : `${results.length} ${results.length === 1 ? 'rental' : 'rentals'} found${
                      activeDistrict ? ` in ${activeDistrict.name}` : ' across Odisha'
                    }`}
              </span>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-[#0F3D6E] hover:text-[#EA580C]"
                >
                  Reset all filters
                </button>
              )}
            </div>

            {error && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                {error}
              </div>
            )}

            {loading ? (
              <ListingGridSkeleton count={6} />
            ) : pagedResults.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                  {pagedResults.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      onShareClick={(p) =>
                        incrementPropertyCounter(p.id, 'sharesCount', p.sharesCount || 0, p.ownerId)
                      }
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-[#D8D0C1] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F6F3EC] disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="rounded-lg border border-[#D8D0C1] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F6F3EC] disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            ) : (
              <EmptyState
                title={
                  activeBlock
                    ? `No rental properties listed in ${activeBlock.name} Block yet`
                    : activeDistrict
                    ? `No properties listed in ${activeDistrict.name} matching these filters`
                    : 'No properties match your current filters'
                }
                description={
                  activeBlock || activeDistrict
                    ? 'Be the first owner to list a verified rental property in this area.'
                    : 'Try clearing some filters, expanding to the whole district, or adjusting your rent range.'
                }
                primaryAction={{ label: 'List Your Property', to: '/owner/list-property' }}
                secondaryAction={{ label: 'Clear All Filters', onClick: clearAllFilters }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filter Bottom Sheet / Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-slate-950/60 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter properties"
        >
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-t-2xl border-t border-[#E5DFD3] bg-white p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
              <h2 className="font-display text-lg font-extrabold text-[#071E36]">
                Filter Properties
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#F6F3EC]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterFormContent}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-5 w-full rounded-xl bg-[#EA580C] py-3 text-sm font-semibold text-white shadow-sm"
            >
              Show {results.length} {results.length === 1 ? 'Property' : 'Properties'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
