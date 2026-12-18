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
  Users,
} from 'lucide-react';
import {
  ODISHA_DISTRICTS,
  ODISHA_GEOGRAPHY_METADATA,
  OdishaBlock,
  OdishaDistrict,
} from '../data/odishaGeography';
import { MARKETPLACE_FAQS, SAFETY_GUIDELINES } from '../data/propertyCatalog';
import {
  incrementPropertyCounter,
  subscribePublicProperties,
} from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import { PropertyListing } from '../types/marketplace';
import { DistrictPanel } from '../components/DistrictPanel';
import { EmptyState } from '../components/EmptyState';
import { HeroSearch } from '../components/HeroSearch';
import { ListingGridSkeleton } from '../components/ListingSkeleton';
import {
  MapFilterState,
  matchesMapPropertyType,
  OdishaDistrictBlockMap,
} from '../components/OdishaDistrictBlockMap';
import { PropertyCard } from '../components/PropertyCard';
import ownerCtaImg from '../assets/images/owner_cta_home_1796042323425.jpg';
import coastalCityImg from '../assets/images/odisha_coastal_city_1796042323087.jpg';
import pgBedroomImg from '../assets/images/odisha_pg_bedroom_1797575034441.jpg';
import duplexExteriorImg from '../assets/images/odisha_duplex_exterior_1797575033564.jpg';
import furnishedAptImg from '../assets/images/odisha_furnished_apartment_1797010039160.jpg';
import officePlazaImg from '../assets/images/odisha_office_plaza_1797575033889.jpg';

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
  const [selectedBlock, setSelectedBlock] = useState<OdishaBlock | null>(null);
  const [mapFilteredDistrictSlug, setMapFilteredDistrictSlug] = useState<string | null>(null);
  const [mapFilteredBlockSlug, setMapFilteredBlockSlug] = useState<string | null>(null);
  const [mapAttrFilters, setMapAttrFilters] = useState<MapFilterState>({
    propertyType: 'all',
    minRent: null,
    maxRent: null,
  });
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
    setLoading(true);
    const unsubscribe = subscribePublicProperties(
      (data) => {
        setListings(data);
        setError(null);
        setLoading(false);
      },
      () => {
        setError('Unable to load listings right now. Please try again.');
        setLoading(false);
      }
    );
    return () => unsubscribe();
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

  const mapAttributeMatchedListings = useMemo(() => {
    return availableListings.filter((p) => {
      if (!matchesMapPropertyType(p, mapAttrFilters.propertyType)) return false;
      if (mapAttrFilters.minRent !== null && p.monthlyRent < mapAttrFilters.minRent) return false;
      if (mapAttrFilters.maxRent !== null && p.monthlyRent > mapAttrFilters.maxRent) return false;
      return true;
    });
  }, [availableListings, mapAttrFilters]);

  const displayedListings = useMemo(() => {
    return mapAttributeMatchedListings.filter((p) => {
      if (mapFilteredDistrictSlug && p.districtSlug !== mapFilteredDistrictSlug) return false;
      if (mapFilteredBlockSlug && p.blockSlug !== mapFilteredBlockSlug) return false;
      return true;
    });
  }, [mapAttributeMatchedListings, mapFilteredDistrictSlug, mapFilteredBlockSlug]);

  const mapFilteredDistrict = useMemo(
    () =>
      mapFilteredDistrictSlug
        ? ODISHA_DISTRICTS.find((d) => d.slug === mapFilteredDistrictSlug) || null
        : null,
    [mapFilteredDistrictSlug]
  );

  const countsByDistrict = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of mapAttributeMatchedListings) {
      map[item.districtSlug] = (map[item.districtSlug] || 0) + 1;
    }
    return map;
  }, [mapAttributeMatchedListings]);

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

  const featuredCategoryCards = useMemo(() => {
    const countMatches = (fn: (p: PropertyListing) => boolean) =>
      availableListings.filter(fn).length;

    return [
      {
        label: 'Independent Homes & Villas',
        subtitle: 'Full homes, duplexes & gated residential avenues',
        to: '/odisha-rentals?type=Independent%20House',
        count: countMatches((p) =>
          ['Independent House', 'Villa', 'Duplex', 'Portion of House'].includes(p.propertyType)
        ),
        image: duplexExteriorImg,
        alt: 'Contemporary Indian independent duplex house with courtyard garden in Odisha',
      },
      {
        label: 'Flats & Furnished Apartments',
        subtitle: 'Sunlit 1, 2, 3+ BHK flats across smart city hubs',
        to: '/odisha-rentals?type=Apartment%20%2F%20Flat',
        count: countMatches((p) =>
          ['Apartment / Flat', 'Builder Floor'].includes(p.propertyType)
        ),
        image: furnishedAptImg,
        alt: 'Spacious sunlit modern furnished apartment living room and terrace',
      },
      {
        label: 'Commercial & Retail Spaces',
        subtitle: 'High-visibility storefronts, offices & godowns',
        to: '/odisha-rentals?category=commercial',
        count: countMatches((p) => p.category === 'commercial'),
        image: officePlazaImg,
        alt: 'Modern glass-facade commercial retail storefront and office plaza in Odisha',
      },
    ];
  }, [availableListings]);

  const secondaryCategoryTiles = useMemo(() => {
    const countMatches = (fn: (p: PropertyListing) => boolean) =>
      availableListings.filter(fn).length;

    return [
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
        count: countMatches((p) => (p.tenantPreferences || []).includes('Family')),
        Icon: Home,
      },
      {
        label: 'Student Housing',
        subtitle: 'Near campuses & coaching',
        to: '/odisha-rentals?tenant=Student',
        count: countMatches((p) => (p.tenantPreferences || []).includes('Student')),
        Icon: GraduationCap,
      },
      {
        label: '1 RK & Studios',
        subtitle: 'Compact solo living',
        to: '/odisha-rentals?type=1%20RK',
        count: countMatches((p) => ['1 RK', 'Studio'].includes(p.propertyType)),
        Icon: Building2,
      },
    ];
  }, [availableListings]);

  return (
    <div className="bg-[#F1F2FC]">
      {/* 1. Dark Navy Hero + Tabbed Search Dock */}
      <HeroSearch
        totalActiveListings={availableListings.length}
        activeDistrictsCount={activeDistrictsCount}
        availableListings={availableListings}
        countsByDistrict={countsByDistrict}
        listingsLoading={loading}
      />

      {/* 2. Interactive 30-District Map + Selected District Panel */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold tracking-wide text-[#4169F5]">
              Statewide Administrative Geography
            </p>
            <h2 className="mt-1 font-display text-[20px] sm:text-[23px] font-bold tracking-tight text-[#17233D]">
              Explore Odisha by Location
            </h2>
            <p className="mt-1.5 max-w-2xl text-[13px] sm:text-[14px] text-[#718096]">
              Select any district on the map to zoom in, switch between property counts and average
              rent heatmaps, and inspect its official blocks and live listings.
            </p>
          </div>
          <Link
            to="/districts"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4169F5] hover:text-[#7955E8] transition-colors whitespace-nowrap"
          >
            <span>View full 30-district directory</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <OdishaDistrictBlockMap
              initialListings={listings}
              selectedDistrictSlug={selectedDistrict.slug}
              selectedBlockSlug={selectedBlock?.slug}
              filteredByMap={Boolean(mapFilteredDistrictSlug)}
              onSelectDistrict={(dist) => {
                setSelectedDistrict(dist);
                setSelectedBlock(null);
                setMapFilteredDistrictSlug(dist.slug);
                setMapFilteredBlockSlug(null);
              }}
              onSelectBlock={(dist, block) => {
                setSelectedDistrict(dist);
                setSelectedBlock(block);
                setMapFilteredDistrictSlug(dist.slug);
                setMapFilteredBlockSlug(block ? block.slug : null);
              }}
              onFilterChange={setMapAttrFilters}
              onResetZoom={() => {
                setSelectedBlock(null);
                setMapFilteredDistrictSlug(null);
                setMapFilteredBlockSlug(null);
              }}
            />
          </div>
          <div className="lg:col-span-5">
            <DistrictPanel
              district={selectedDistrict}
              activeCount={countsByDistrict[selectedDistrict.slug] || 0}
              listings={mapAttributeMatchedListings}
              loading={loading}
              selectedBlock={selectedBlock}
            />
          </div>
        </div>
      </section>

      {/* 3. What Are You Looking For? — Photorealistic Property Categories Showcase */}
      <section className="border-y border-[#17233D]/8 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] font-semibold tracking-wide text-[#16B8A6]">
                Curated Rental Formats
              </p>
              <h2 className="mt-1 font-display text-[20px] sm:text-[23px] font-bold tracking-tight text-[#17233D]">
                What are you looking for?
              </h2>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#718096]">
                Browse residential homes, apartments, student rooms, PGs, and commercial rentals across Odisha.
              </p>
            </div>
            <Link
              to="/odisha-rentals"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4169F5] hover:text-[#7955E8] transition-colors whitespace-nowrap"
            >
              <span>Browse all filters</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Primary Photorealistic Trio */}
          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
            {featuredCategoryCards.map((card) => (
              <Link
                key={card.label}
                to={card.to}
                className="surface-architectural surface-architectural-hover group relative flex min-h-[245px] flex-col justify-end overflow-hidden rounded-[16px] bg-[#101B35]"
              >
                <img
                  src={card.image}
                  alt={card.alt}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101B35]/94 via-[#101B35]/45 to-transparent" />
                <div className="relative p-5 sm:p-6 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-semibold text-[#16B8A6] tabular-nums">
                      {card.count > 0 ? `${card.count} Live Listings` : 'Explore Category'}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-white/80 transition-transform group-hover:translate-x-1 group-hover:text-[#F28A35]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-1.5 font-display text-[17px] font-semibold text-white">
                    {card.label}
                  </h3>
                  <p className="mt-1 text-[12px] text-slate-200">{card.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>

          {/* Secondary Category Tiles */}
          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {secondaryCategoryTiles.map(({ label, subtitle, to, count, Icon }) => (
              <Link
                key={label}
                to={to}
                className="group flex flex-col justify-between rounded-[14px] border border-[#17233D]/8 bg-[#F7F8FE] p-4 transition-all hover:-translate-y-0.5 hover:border-[#4169F5]/45 hover:bg-white hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#4169F5]/15 bg-white text-[#4169F5] group-hover:bg-gradient-to-br group-hover:from-[#4169F5] group-hover:to-[#7955E8] group-hover:text-white transition-all">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#16B8A6] tabular-nums">
                    {count > 0 ? `${count} live` : 'Explore'}
                  </span>
                </div>
                <div className="mt-4">
                  <p className="font-display text-[15px] font-semibold text-[#17233D] group-hover:text-[#4169F5]">
                    {label}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[#718096]">{subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Homes You Can Move Into — Live Properties */}
      <section id="live-listings-feed" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold tracking-wide text-[#4169F5]">
              {mapFilteredDistrict
                ? `Filtered by Map Selection · ${
                    selectedBlock ? `${selectedBlock.name} Block, ` : ''
                  }${mapFilteredDistrict.name} District`
                : 'Live Database Listings'}
            </p>
            <h2 className="mt-1 font-display text-[20px] sm:text-[23px] font-bold tracking-tight text-[#17233D]">
              {mapFilteredDistrict
                ? `Rentals in ${
                    selectedBlock ? `${selectedBlock.name}, ` : ''
                  }${mapFilteredDistrict.name}`
                : 'Homes you can move into'}
            </h2>
            <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#718096]">
              {loading
                ? 'Loading active listings from database...'
                : displayedListings.length > 0
                ? `${displayedListings.length} active ${
                    displayedListings.length === 1 ? 'listing' : 'listings'
                  } currently published${
                    mapFilteredDistrict
                      ? ` in ${selectedBlock ? `${selectedBlock.name}, ` : ''}${mapFilteredDistrict.name}`
                      : ' by Odisha property owners'
                  }.`
                : mapFilteredDistrict
                ? `No published listings in ${
                    selectedBlock ? `${selectedBlock.name}, ` : ''
                  }${mapFilteredDistrict.name} yet.`
                : 'Every property shown here is genuinely submitted by an Odisha owner.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {mapFilteredDistrict && (
              <button
                type="button"
                onClick={() => {
                  setSelectedBlock(null);
                  setMapFilteredDistrictSlug(null);
                  setMapFilteredBlockSlug(null);
                }}
                className="rounded-xl border border-[#17233D]/12 bg-white px-3.5 py-2 text-[12px] font-semibold text-[#17233D] hover:border-[#4169F5] hover:text-[#4169F5] transition-colors whitespace-nowrap"
              >
                Show all Odisha ({availableListings.length})
              </button>
            )}
            {displayedListings.length > 0 && (
              <Link
                to={
                  mapFilteredDistrict
                    ? selectedBlock
                      ? `/odisha/${mapFilteredDistrict.slug}/${selectedBlock.slug}`
                      : `/odisha/${mapFilteredDistrict.slug}`
                    : '/odisha-rentals'
                }
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4169F5] hover:text-[#7955E8] transition-colors whitespace-nowrap"
              >
                <span>
                  {mapFilteredDistrict
                    ? `Browse all in ${selectedBlock ? selectedBlock.name : mapFilteredDistrict.name}`
                    : 'View all properties'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-[13px] text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-7">
            <ListingGridSkeleton count={3} />
          </div>
        ) : displayedListings.length > 0 ? (
          <div className="mt-7 flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory no-scrollbar md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:pb-0 lg:grid-cols-3">
            {displayedListings.slice(0, 6).map((property) => (
              <div
                key={property.id}
                className="w-[84vw] max-w-[340px] shrink-0 snap-start md:w-auto md:max-w-none"
              >
                <PropertyCard
                  property={property}
                  onShareClick={(p) =>
                    incrementPropertyCounter(p.id, 'sharesCount', p.sharesCount || 0, p.ownerId)
                  }
                />
              </div>
            ))}
          </div>
        ) : mapFilteredDistrict ? (
          <div className="surface-architectural mt-7 rounded-[16px] p-8 text-center">
            <p className="font-display text-[17px] font-bold text-[#17233D]">
              No rentals published in {selectedBlock ? `${selectedBlock.name}, ` : ''}
              {mapFilteredDistrict.name} yet
            </p>
            <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#718096]">
              You can view all {availableListings.length} active rentals across Odisha or list your
              property in {mapFilteredDistrict.name}.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedBlock(null);
                  setMapFilteredDistrictSlug(null);
                  setMapFilteredBlockSlug(null);
                }}
                className="btn-gradient-primary rounded-xl px-4 py-2 text-[13px] font-semibold"
              >
                Show All Odisha Rentals
              </button>
              <Link
                to="/owner/list-property"
                className="rounded-xl border border-[#17233D]/12 bg-[#F1F2FC] px-4 py-2 text-[13px] font-semibold text-[#F28A35] hover:bg-white transition-colors"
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

        {/* Verified Owner Listings Subsection */}
        {verifiedListings.length > 0 && (
          <div className="mt-14 border-t border-[#17233D]/10 pt-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[12px] font-semibold tracking-wide text-[#16B8A6]">
                  Reviewed Records
                </p>
                <h3 className="mt-1 font-display text-[20px] sm:text-[23px] font-bold text-[#17233D]">
                  Verified owner &amp; property rentals
                </h3>
                <p className="mt-1 text-[13px] sm:text-[14px] text-[#718096]">
                  Listings whose owner identity or property records passed verification review.
                </p>
              </div>
              <Link
                to="/odisha-rentals?verified=1"
                className="text-[13px] font-semibold text-[#4169F5] hover:text-[#7955E8] whitespace-nowrap"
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
      <section className="border-y border-[#17233D]/8 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-[12px] font-semibold tracking-wide text-[#4169F5]">
                Cities &amp; Growth Corridors
              </p>
              <h2 className="font-display text-[20px] sm:text-[23px] font-bold tracking-tight text-[#17233D]">
                Popular rental destinations across Odisha
              </h2>
              <p className="text-[13px] sm:text-[14px] text-[#718096] leading-relaxed">
                Jump directly into Odisha&rsquo;s major urban hubs, education centers, and
                industrial towns, or explore any of our 30 districts below.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="surface-architectural overflow-hidden rounded-[14px]">
                  <img
                    src={coastalCityImg}
                    alt="Tree-lined residential neighborhood in coastal Odisha"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
                <div className="surface-architectural overflow-hidden rounded-[14px]">
                  <img
                    src={pgBedroomImg}
                    alt="Bright modern Indian bedroom and study room in a student and working professional accommodation"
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
                    className="surface-architectural surface-architectural-hover group flex flex-col justify-between rounded-[14px] p-4"
                  >
                    <div>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F1F2FC] text-[#4169F5] group-hover:bg-[#4169F5] group-hover:text-white transition-colors">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-3 font-display text-[15px] font-semibold text-[#17233D] group-hover:text-[#4169F5]">
                        {dest.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#718096]">{dest.subtitle}</p>
                    </div>
                    <p className="mt-4 border-t border-[#F1F2FC] pt-2.5 font-mono text-[12px] font-semibold text-[#16B8A6] tabular-nums">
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
      <section className="border-b border-[#17233D]/8 bg-[#F1F2FC]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] font-semibold tracking-wide text-[#7955E8]">
                Complete 30-District Index
              </p>
              <h2 className="mt-1 font-display text-[20px] sm:text-[23px] font-bold tracking-tight text-[#17233D]">
                Explore all 30 Odisha districts
              </h2>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#718096]">
                Drill down from any district to its official blocks, municipalities, NACs, and
                localities.
              </p>
            </div>
            <Link
              to="/districts"
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4169F5] hover:text-[#7955E8] whitespace-nowrap"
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
                  className="group rounded-[14px] border border-[#17233D]/9 bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:border-[#4169F5] hover:shadow-md"
                >
                  <p className="font-display text-[14px] font-semibold text-[#17233D] group-hover:text-[#4169F5]">
                    {dist.name}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#718096] tabular-nums">
                    {count > 0 ? (
                      <span className="font-semibold text-[#16B8A6]">
                        {count} {count === 1 ? 'listing' : 'listings'}
                      </span>
                    ) : (
                      `${dist.blocks.length} blocks · Ready`
                    )}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Real Platform Coverage + Owner Acquisition Split + How It Works */}
      <section className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        {/* Deep Navy Real Platform Coverage Bar */}
        <dl className="banner-coastal-navy grid grid-cols-2 gap-6 rounded-[18px] border border-white/10 p-6 text-white shadow-[0_20px_48px_-16px_rgba(16,27,53,0.5)] sm:grid-cols-4 sm:p-8">
          <div>
            <dt className="text-[12px] font-medium text-slate-300">Official Odisha Districts</dt>
            <dd className="mt-1 font-mono text-[26px] sm:text-[30px] font-bold text-white tabular-nums">
              {ODISHA_GEOGRAPHY_METADATA.totalDistricts}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-slate-300">Blocks &amp; Tahasils Mapped</dt>
            <dd className="mt-1 font-mono text-[26px] sm:text-[30px] font-bold text-white tabular-nums">
              {ODISHA_GEOGRAPHY_METADATA.totalBlocks}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-slate-300">Active Live Rentals</dt>
            <dd className="mt-1 font-mono text-[26px] sm:text-[30px] font-bold tabular-nums text-[#16B8A6]">
              {loading ? '—' : availableListings.length}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-slate-300">Active Owners Publishing</dt>
            <dd className="mt-1 font-mono text-[26px] sm:text-[30px] font-bold tabular-nums text-[#F28A35]">
              {loading ? '—' : distinctOwnersCount}
            </dd>
          </div>
        </dl>

        {/* Owner Acquisition Split Banner */}
        <div className="surface-architectural grid grid-cols-1 items-stretch overflow-hidden rounded-[18px] lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
            <div>
              <p className="text-[12px] font-semibold tracking-wide text-[#4169F5]">
                For Homeowners &amp; Property Managers
              </p>
              <h2 className="mt-1.5 font-display text-[20px] sm:text-[23px] font-bold tracking-tight text-[#17233D]">
                Have a property to rent in Odisha?
              </h2>
              <p className="mt-3 max-w-xl text-[13px] sm:text-[14px] text-[#718096] leading-relaxed">
                Publish homes, rooms, flats, PGs, or commercial shops across any district, block,
                or municipality. Stay in full control of tenant enquiries, phone privacy, and
                real-time rented status.
              </p>

              <ul className="mt-6 space-y-3 text-[13px] sm:text-[14px] text-[#17233D]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16B8A6]" aria-hidden="true" />
                  <span>Guided listing builder with autosaved drafts and instant live publishing</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16B8A6]" aria-hidden="true" />
                  <span>Choose whether to display your phone number, WhatsApp, or enquiry form only</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16B8A6]" aria-hidden="true" />
                  <span>Mark listings as Rented anytime and reactivate later with history preserved</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#F1F2FC] pt-5">
              <Link
                to="/owner/list-property"
                className="btn-cta-orange inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-[13px] sm:text-[14px] font-semibold"
              >
                <span>List Your Property</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/owner-policy"
                className="text-[13px] font-semibold text-[#4169F5] hover:text-[#7955E8] hover:underline"
              >
                Read owner listing guidelines
              </Link>
            </div>
          </div>

          <div className="min-h-[260px] lg:col-span-5">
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
            <p className="text-[12px] font-semibold tracking-wide text-[#16B8A6]">
              Simple &amp; Transparent
            </p>
            <h2 className="mt-1 font-display text-[20px] sm:text-[23px] font-bold tracking-tight text-[#17233D]">
              How GharSetu Odisha works
            </h2>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <div
                key={item.step}
                className="surface-architectural rounded-[16px] p-6"
              >
                <span className="inline-flex rounded-lg bg-[#F1F2FC] px-2.5 py-1 font-mono text-[12px] font-bold text-[#4169F5] tabular-nums">
                  {item.step}
                </span>
                <h3 className="mt-3 font-display text-[16px] font-semibold text-[#17233D]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[13px] text-[#718096] leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Renter Safety + FAQ Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-[16px] border border-[#F28A35]/25 bg-white p-6 sm:p-8 shadow-sm lg:col-span-5">
            <div>
              <div className="flex items-center gap-2 text-[#F28A35]">
                <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                <p className="text-[12px] font-semibold tracking-wide">Rent With Confidence</p>
              </div>
              <h2 className="mt-2 font-display text-[20px] font-bold text-[#17233D]">
                Stay safe before you pay
              </h2>
              <ul className="mt-4 space-y-3 text-[13px] text-[#17233D]">
                {SAFETY_GUIDELINES.slice(0, 4).map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <ShieldCheck
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#16B8A6]"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed text-[#718096]">{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-[#F1F2FC] pt-4">
              <Link
                to="/safety"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#4169F5] hover:text-[#7955E8] hover:underline"
              >
                <span>Read complete rental safety guide</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="surface-architectural rounded-[16px] p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-display text-[20px] font-bold text-[#17233D]">
              Frequently Asked Questions
            </h2>
            <div className="mt-4 divide-y divide-[#F1F2FC]">
              {MARKETPLACE_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.question} className="py-3.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left text-[14px] font-semibold text-[#17233D] hover:text-[#4169F5]"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#718096] transition-transform ${
                          isOpen ? 'rotate-180 text-[#4169F5]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2 text-[13px] text-[#718096] leading-relaxed">{item.answer}</p>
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
