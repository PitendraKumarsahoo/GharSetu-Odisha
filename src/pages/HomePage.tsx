import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Home,
  KeyRound,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import {
  ODISHA_DISTRICTS,
  ODISHA_GEOGRAPHY_METADATA,
  OdishaDistrict,
} from '../data/odishaGeography';
import { MARKETPLACE_FAQS, SAFETY_GUIDELINES } from '../data/propertyCatalog';
import {
  fetchPublicProperties,
  incrementPropertyCounter,
} from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import { PropertyListing } from '../types/marketplace';
import { DistrictPanel } from '../components/DistrictPanel';
import { EmptyState } from '../components/EmptyState';
import { HeroSearch } from '../components/HeroSearch';
import { ListingGridSkeleton } from '../components/ListingSkeleton';
import { OdishaDistrictMap } from '../components/OdishaDistrictMap';
import { PropertyCard } from '../components/PropertyCard';
import ownerCtaImg from '../assets/images/owner_cta_home_1796042323425.jpg';
import coastalCityImg from '../assets/images/odisha_coastal_city_1796042323087.jpg';
import interiorRoomImg from '../assets/images/odisha_interior_room_1796042323969.jpg';

interface DestinationHub {
  title: string;
  subtitle: string;
  districtSlug: string;
  to: string;
}

const POPULAR_DESTINATIONS: DestinationHub[] = [
  {
    title: 'Bhubaneswar',
    subtitle: 'Khordha District · State Capital',
    districtSlug: 'khordha',
    to: '/odisha/khordha?ulb=Bhubaneswar%20Municipal%20Corporation',
  },
  {
    title: 'Cuttack',
    subtitle: 'Cuttack District · Millennium City',
    districtSlug: 'cuttack',
    to: '/odisha/cuttack?ulb=Cuttack%20Municipal%20Corporation',
  },
  {
    title: 'Puri',
    subtitle: 'Puri District · Coastal Hub',
    districtSlug: 'puri',
    to: '/odisha/puri',
  },
  {
    title: 'Berhampur',
    subtitle: 'Ganjam District · South Odisha',
    districtSlug: 'ganjam',
    to: '/odisha/ganjam?ulb=Berhampur%20Municipal%20Corporation',
  },
  {
    title: 'Rourkela',
    subtitle: 'Sundargarh District · Industrial City',
    districtSlug: 'sundargarh',
    to: '/odisha/sundargarh?ulb=Rourkela%20Municipal%20Corporation',
  },
  {
    title: 'Sambalpur',
    subtitle: 'Sambalpur District · Western Odisha',
    districtSlug: 'sambalpur',
    to: '/odisha/sambalpur',
  },
  {
    title: 'Balasore',
    subtitle: 'Balasore District · North Coast',
    districtSlug: 'balasore',
    to: '/odisha/balasore',
  },
  {
    title: 'Angul',
    subtitle: 'Angul District · Central Corridor',
    districtSlug: 'angul',
    to: '/odisha/angul',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Search by Odisha Hierarchy',
    description:
      'Filter across all 30 districts, 314 blocks, municipalities, NACs, localities, and PIN codes.',
  },
  {
    step: '02',
    title: 'Inspect Real Details',
    description:
      'Review transparent monthly rent, security deposit, maintenance charges, and owner photos.',
  },
  {
    step: '03',
    title: 'Connect With Owners Directly',
    description:
      'Call, WhatsApp, or send a structured rental enquiry with zero mandatory renter sign-up.',
  },
  {
    step: '04',
    title: 'Verify In Person Before Paying',
    description:
      'Visit the property during daylight hours and confirm ownership documents before transferring any advance.',
  },
];

export const HomePage: React.FC = () => {
  const [listings, setListings] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDistrict, setSelectedDistrict] = useState<OdishaDistrict>(
    () => ODISHA_DISTRICTS.find((d) => d.slug === 'khordha') || ODISHA_DISTRICTS[0]
  );
  const [mapFilteredDistrictSlug, setMapFilteredDistrictSlug] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    updateSeoMeta({
      title: 'GharSetu Odisha — Find Your Place. Make It Home.',
      description:
        'Discover real rental homes, rooms, flats, PGs, and commercial spaces across all 30 districts and 314 blocks of Odisha.',
      canonicalPath: '/',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'GharSetu Odisha',
        url: window.location.origin,
      },
    });
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchPublicProperties()
      .then((data) => {
        if (!mounted) return;
        setListings(data);
        setError(null);
      })
      .catch(() => {
        if (!mounted) return;
        setError('Unable to load listings right now. Please try again.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const availableListings = useMemo(
    () =>
      listings.filter(
        (p) =>
          p.status === 'published' &&
          (p.availabilityStatus === 'available' || p.availabilityStatus === 'available_soon')
      ),
    [listings]
  );

  const displayedListings = useMemo(() => {
    if (!mapFilteredDistrictSlug) return availableListings;
    return availableListings.filter((p) => p.districtSlug === mapFilteredDistrictSlug);
  }, [availableListings, mapFilteredDistrictSlug]);

  const mapFilteredDistrict = useMemo(
    () =>
      mapFilteredDistrictSlug
        ? ODISHA_DISTRICTS.find((d) => d.slug === mapFilteredDistrictSlug) || null
        : null,
    [mapFilteredDistrictSlug]
  );

  const countsByDistrict = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of availableListings) {
      map[item.districtSlug] = (map[item.districtSlug] || 0) + 1;
    }
    return map;
  }, [availableListings]);

  const avgRentByDistrict = useMemo(() => {
    const totals: Record<string, { sum: number; count: number }> = {};
    for (const item of availableListings) {
      if (item.monthlyRent > 0) {
        if (!totals[item.districtSlug]) {
          totals[item.districtSlug] = { sum: 0, count: 0 };
        }
        totals[item.districtSlug].sum += item.monthlyRent;
        totals[item.districtSlug].count += 1;
      }
    }
    const avgMap: Record<string, number> = {};
    for (const [slug, { sum, count }] of Object.entries(totals)) {
      if (count > 0) {
        avgMap[slug] = Math.round(sum / count);
      }
    }
    return avgMap;
  }, [availableListings]);

  const activeDistrictsCount = useMemo(
    () => Object.keys(countsByDistrict).filter((slug) => countsByDistrict[slug] > 0).length,
    [countsByDistrict]
  );

  const distinctOwnersCount = useMemo(() => {
    const set = new Set<string>();
    for (const item of availableListings) {
      if (item.ownerId) set.add(item.ownerId);
    }
    return set.size;
  }, [availableListings]);

  const verifiedListings = useMemo(
    () =>
      availableListings.filter(
        (p) =>
          p.propertyVerified ||
          (p.ownerBadges || []).some((b) =>
            ['Identity Verified', 'Property Verified'].includes(b)
          )
      ),
    [availableListings]
  );

  // Real category counts derived solely from active Firestore records
  const categoryTiles = useMemo(() => {
    const countMatches = (fn: (p: PropertyListing) => boolean) =>
      availableListings.filter(fn).length;

    return [
      {
        label: 'Independent Houses',
        subtitle: 'Full homes & duplexes',
        to: '/odisha-rentals?type=Independent%20House',
        count: countMatches((p) =>
          ['Independent House', 'Villa', 'Duplex', 'Portion of House'].includes(p.propertyType)
        ),
        Icon: Home,
      },
      {
        label: 'Flats & Apartments',
        subtitle: '1, 2, 3+ BHK societies',
        to: '/odisha-rentals?type=Apartment%20%2F%20Flat',
        count: countMatches((p) =>
          ['Apartment / Flat', 'Builder Floor'].includes(p.propertyType)
        ),
        Icon: Building2,
      },
      {
        label: 'Rooms & Single Rooms',
        subtitle: 'Private & shared rooms',
        to: '/odisha-rentals?type=Room',
        count: countMatches((p) =>
          ['Room', 'Single Room', 'Shared Room'].includes(p.propertyType)
        ),
        Icon: KeyRound,
      },
      {
        label: 'PG & Hostels',
        subtitle: 'Meals & bed options',
        to: '/odisha-rentals?type=PG',
        count: countMatches((p) =>
          ['PG', 'Hostel / Accommodation'].includes(p.propertyType)
        ),
        Icon: Users,
      },
      {
        label: 'Family Homes',
        subtitle: 'Preferred for families',
        to: '/odisha-rentals?tenant=Family',
        count: countMatches((p) =>
          (p.tenantPreferences || []).includes('Family')
        ),
        Icon: Home,
      },
      {
        label: 'Student Housing',
        subtitle: 'Near campuses & coaching',
        to: '/odisha-rentals?tenant=Student',
        count: countMatches((p) =>
          (p.tenantPreferences || []).includes('Student')
        ),
        Icon: GraduationCap,
      },
      {
        label: '1 RK & Studios',
        subtitle: 'Compact solo living',
        to: '/odisha-rentals?type=1%20RK',
        count: countMatches((p) => ['1 RK', 'Studio'].includes(p.propertyType)),
        Icon: KeyRound,
      },
      {
        label: 'Commercial Spaces',
        subtitle: 'Shops, offices & godowns',
        to: '/odisha-rentals?category=commercial',
        count: countMatches((p) => p.category === 'commercial'),
        Icon: Store,
      },
    ];
  }, [availableListings]);

  return (
    <div>
      {/* 1. Hero + Tabbed Search + Architectural Visual */}
      <HeroSearch
        totalActiveListings={availableListings.length}
        activeDistrictsCount={activeDistrictsCount}
        availableListings={availableListings}
        countsByDistrict={countsByDistrict}
        listingsLoading={loading}
      />

      {/* 2. Interactive 30-District Map + Selected District Panel */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0D9488]">
              Statewide Administrative Geography
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore Odisha by Location
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
              Select any district on the map to inspect its subdivisions, official blocks, urban
              local bodies, and live available rentals.
            </p>
          </div>
          <Link
            to="/districts"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3D6E] hover:text-[#EA580C] transition-colors whitespace-nowrap"
          >
            <span>View full 30-district directory</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <OdishaDistrictMap
              countsByDistrict={countsByDistrict}
              avgRentByDistrict={avgRentByDistrict}
              selectedDistrictSlug={selectedDistrict.slug}
              filteredByMap={Boolean(mapFilteredDistrictSlug)}
              onSelectDistrict={(dist) => {
                setSelectedDistrict(dist);
                setMapFilteredDistrictSlug(dist.slug);
              }}
              onResetZoom={() => setMapFilteredDistrictSlug(null)}
            />
          </div>
          <div className="lg:col-span-5">
            <DistrictPanel
              district={selectedDistrict}
              activeCount={countsByDistrict[selectedDistrict.slug] || 0}
              listings={availableListings}
              loading={loading}
            />
          </div>
        </div>
      </section>

      {/* 3. What Are You Looking For? — Property Categories */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                What are you looking for?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Browse residential homes, rooms, PGs, and commercial rentals across Odisha.
              </p>
            </div>
            <Link
              to="/odisha-rentals"
              className="text-sm font-semibold text-[#0F3D6E] hover:text-[#EA580C] transition-colors whitespace-nowrap"
            >
              Browse all filters &rarr;
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:gap-4">
            {categoryTiles.map(({ label, subtitle, to, count, Icon }) => (
              <Link
                key={label}
                to={to}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-[#FAF8F5]/70 p-4 sm:p-5 transition-all hover:-translate-y-0.5 hover:border-[#0F3D6E] hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#0F3D6E] group-hover:bg-[#0F3D6E] group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                    {count > 0 ? `${count} live` : 'Explore'}
                  </span>
                </div>
                <div className="mt-4">
                  <p className="font-display text-sm font-bold text-slate-900 group-hover:text-[#0F3D6E]">
                    {label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Homes You Can Move Into — Live Properties */}
      <section id="live-listings-feed" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0D9488]">
              {mapFilteredDistrict
                ? `Filtered by Map Selection · ${mapFilteredDistrict.name} District`
                : 'Real Database Listings'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {mapFilteredDistrict
                ? `Rentals in ${mapFilteredDistrict.name} District`
                : 'Homes you can move into'}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {loading
                ? 'Loading active listings from database...'
                : displayedListings.length > 0
                ? `${displayedListings.length} active ${
                    displayedListings.length === 1 ? 'listing' : 'listings'
                  } currently published${
                    mapFilteredDistrict ? ` in ${mapFilteredDistrict.name}` : ' by Odisha property owners'
                  }.`
                : mapFilteredDistrict
                ? `No published listings in ${mapFilteredDistrict.name} yet.`
                : 'Every property shown here is genuinely submitted by an Odisha owner.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {mapFilteredDistrict && (
              <button
                type="button"
                onClick={() => setMapFilteredDistrictSlug(null)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#0F3D6E] hover:text-[#0F3D6E] transition-colors whitespace-nowrap"
              >
                Show all Odisha ({availableListings.length})
              </button>
            )}
            {displayedListings.length > 0 && (
              <Link
                to={mapFilteredDistrict ? `/odisha/${mapFilteredDistrict.slug}` : '/odisha-rentals'}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3D6E] hover:text-[#EA580C] transition-colors whitespace-nowrap"
              >
                <span>
                  {mapFilteredDistrict
                    ? `Browse all in ${mapFilteredDistrict.name}`
                    : 'View all properties'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-7">
            <ListingGridSkeleton count={3} />
          </div>
        ) : displayedListings.length > 0 ? (
          <>
            {/* Mobile horizontal swipe carousel + Desktop 3-col grid */}
            <div className="mt-7 flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory no-scrollbar md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:pb-0 lg:grid-cols-3">
              {displayedListings.slice(0, 6).map((property) => (
                <div
                  key={property.id}
                  className="w-[84vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none"
                >
                  <PropertyCard
                    property={property}
                    onShareClick={(p) =>
                      incrementPropertyCounter(p.id, 'sharesCount', p.sharesCount || 0)
                    }
                  />
                </div>
              ))}
            </div>
          </>
        ) : mapFilteredDistrict ? (
          <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="font-display text-lg font-bold text-slate-900">
              No rentals published in {mapFilteredDistrict.name} yet
            </p>
            <p className="mt-1.5 text-sm text-slate-600">
              You can view all {availableListings.length} active rentals across Odisha or list your
              property in {mapFilteredDistrict.name}.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setMapFilteredDistrictSlug(null)}
                className="rounded-lg bg-[#0F3D6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A294B] transition-colors"
              >
                Show All Odisha Rentals
              </button>
              <Link
                to="/owner/list-property"
                className="rounded-lg border border-slate-200 bg-[#FAF8F5] px-4 py-2 text-xs font-semibold text-[#EA580C] hover:bg-white transition-colors"
              >
                List Property in {mapFilteredDistrict.name}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-7">
            <EmptyState
              title="No rental properties published yet"
              description="GharSetu Odisha never fills the feed with fake listings. Be the first owner to publish a home, room, PG, or commercial space in your district."
              primaryAction={{ label: 'List Your Property', to: '/owner/list-property' }}
              secondaryAction={{ label: 'Explore 30 Districts', to: '/districts' }}
            />
          </div>
        )}

        {/* Verified Owner Listings Subsection (shown only when real verified listings exist) */}
        {verifiedListings.length > 0 && (
          <div className="mt-14 border-t border-slate-200/80 pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#0D9488]">Reviewed Records</p>
                <h3 className="mt-1 font-display text-xl font-bold text-slate-900 sm:text-2xl">
                  Verified owner &amp; property rentals
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Listings whose owner identity or property records passed verification review.
                </p>
              </div>
              <Link
                to="/odisha-rentals?verified=1"
                className="text-sm font-semibold text-[#0F3D6E] hover:text-[#EA580C] whitespace-nowrap"
              >
                View verified &rarr;
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {verifiedListings.slice(0, 3).map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 5. Popular Odisha Destinations */}
      <section className="border-y border-slate-200/80 bg-[#F3EFE7]/75">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-[#0D9488]">Cities &amp; Growth Corridors</p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Popular rental destinations across Odisha
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Jump directly into Odisha&rsquo;s major urban hubs, education centers, and
                industrial towns, or switch to any of our 30 districts below.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img
                    src={coastalCityImg}
                    alt="Tree-lined residential neighborhood in coastal Odisha"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img
                    src={interiorRoomImg}
                    alt="Bright sunlit bedroom and study space in a modern rental flat"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:col-span-7">
              {POPULAR_DESTINATIONS.map((dest) => {
                const count = countsByDistrict[dest.districtSlug] || 0;
                return (
                  <Link
                    key={dest.title}
                    to={dest.to}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-[#0F3D6E] hover:shadow-sm"
                  >
                    <div>
                      <MapPin className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
                      <h3 className="mt-3 font-display text-base font-bold text-slate-900 group-hover:text-[#0F3D6E]">
                        {dest.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">{dest.subtitle}</p>
                    </div>
                    <p className="mt-4 border-t border-slate-100 pt-2.5 text-xs font-semibold text-[#0F3D6E] tabular-nums">
                      {count > 0
                        ? `${count} active ${count === 1 ? 'listing' : 'listings'}`
                        : 'Browse area →'}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Explore All 30 Odisha Districts Grid */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Explore all 30 Odisha districts
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Drill down from any district to its official blocks, municipalities, NACs, and
                localities.
              </p>
            </div>
            <Link
              to="/districts"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3D6E] hover:text-[#EA580C] whitespace-nowrap"
            >
              <span>Open full directory</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {ODISHA_DISTRICTS.map((dist) => {
              const count = countsByDistrict[dist.slug] || 0;
              return (
                <Link
                  key={dist.slug}
                  to={`/odisha/${dist.slug}`}
                  className="group rounded-xl border border-slate-200 bg-[#FAF8F5]/60 p-3.5 transition-colors hover:border-[#0F3D6E] hover:bg-white"
                >
                  <p className="font-display text-sm font-bold text-slate-900 group-hover:text-[#0F3D6E]">
                    {dist.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {count > 0
                      ? `${count} ${count === 1 ? 'listing' : 'listings'}`
                      : `${dist.blocks.length} blocks · Ready`}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Real Platform Coverage + Owner Acquisition Split + How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16 space-y-14">
        {/* Real Platform Coverage Bar (100% live DB + official state geography) */}
        <dl className="grid grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-[#0F3D6E] p-6 text-white sm:grid-cols-4 sm:p-8">
          <div>
            <dt className="text-xs text-slate-200">Official Odisha Districts</dt>
            <dd className="mt-1 font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {ODISHA_GEOGRAPHY_METADATA.totalDistricts}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-200">Blocks &amp; Tahasils Mapped</dt>
            <dd className="mt-1 font-mono text-2xl font-bold tabular-nums sm:text-3xl">
              {ODISHA_GEOGRAPHY_METADATA.totalBlocks}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-200">Active Live Rentals</dt>
            <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#5EEAD4] sm:text-3xl">
              {loading ? '—' : availableListings.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-200">Active Owners Publishing</dt>
            <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#5EEAD4] sm:text-3xl">
              {loading ? '—' : distinctOwnersCount}
            </dd>
          </div>
        </dl>

        {/* Owner Acquisition Split Banner */}
        <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold text-[#0D9488]">
                For Homeowners &amp; Property Managers
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Have a property to rent in Odisha?
              </h2>
              <p className="mt-3 max-w-xl text-sm text-slate-600 leading-relaxed">
                Publish homes, rooms, flats, PGs, or commercial shops across any district, block,
                or municipality. Stay in full control of tenant enquiries, phone privacy, and
                real-time rented status.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                  <span>Guided listing builder with autosaved drafts and instant live publishing</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                  <span>Choose whether to display your phone number, WhatsApp, or enquiry form only</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                  <span>Mark listings as Rented anytime and reactivate later with history preserved</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 pt-5 border-t border-slate-100">
              <Link
                to="/owner/list-property"
                className="inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#C2410C] transition-colors"
              >
                <span>List Your Property</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/owner-policy"
                className="text-sm font-semibold text-[#0F3D6E] hover:underline"
              >
                Read owner listing guidelines
              </Link>
            </div>
          </div>

          <div className="min-h-[240px] lg:col-span-5">
            <img
              src={ownerCtaImg}
              alt="Sunlit veranda and living room of a modern independent home in Odisha"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* How GharSetu Odisha Works */}
        <div>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#0D9488]">Simple &amp; Transparent</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How GharSetu Odisha works
            </h2>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <span className="font-mono text-sm font-bold text-[#EA580C] tabular-nums">
                  {item.step}.
                </span>
                <h3 className="mt-2.5 font-display text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Renter Safety + FAQ Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-[#B45309]">
                <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                <p className="text-xs font-semibold">Rent With Confidence</p>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                Stay safe before you pay
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-slate-700">
                {SAFETY_GUIDELINES.slice(0, 4).map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-amber-200/80">
              <Link
                to="/safety"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F3D6E] hover:underline"
              >
                <span>Read complete rental safety guide</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
              Frequently Asked Questions
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {MARKETPLACE_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.question} className="py-3.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 hover:text-[#0F3D6E]"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
