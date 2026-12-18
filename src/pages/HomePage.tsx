import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Home,
  MapPin,
  ShieldAlert,
  ShieldCheck,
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
import balconyLoungeImg from '../assets/images/odisha_balcony_lounge_1797575035671.jpg';
import duplexExteriorImg from '../assets/images/odisha_duplex_exterior_1797575033564.jpg';
import furnishedAptImg from '../assets/images/odisha_furnished_apartment_1797010039160.jpg';
import pgBedroomImg from '../assets/images/odisha_pg_bedroom_1797575034441.jpg';
import singleRoomImg from '../assets/images/odisha_interior_room_1796042323969.jpg';
import studentHousingImg from '../assets/images/odisha_student_housing_1797602543328.jpg';
import officePlazaImg from '../assets/images/odisha_office_plaza_1797575033889.jpg';
import destBhubaneswarImg from '../assets/images/dest_bhubaneswar_skyline_1797603901013.jpg';
import destPuriImg from '../assets/images/dest_puri_coastal_homes_1797603901142.jpg';
import destRourkelaImg from '../assets/images/dest_rourkela_modern_town_1797603898404.jpg';

interface DestinationHub {
  title: string;
  subtitle: string;
  districtSlug: string;
  to: string;
  image: string;
  alt: string;
  pinColorClass: string;
}

const FEATURED_DESTINATIONS: DestinationHub[] = [
  {
    title: 'Bhubaneswar',
    subtitle: 'Khordha District · State Capital & IT Hub',
    districtSlug: 'khordha',
    to: '/odisha/khordha?ulb=Bhubaneswar%20Municipal%20Corporation',
    image: destBhubaneswarImg,
    alt: 'Tree-lined modern residential apartment avenue in Bhubaneswar, Odisha',
    pinColorClass: 'bg-[#F5F3FF] text-[#5146E5] border-[#5146E5]/20',
  },
  {
    title: 'Cuttack',
    subtitle: 'Cuttack District · Millennium City',
    districtSlug: 'cuttack',
    to: '/odisha/cuttack?ulb=Cuttack%20Municipal%20Corporation',
    image: coastalCityImg,
    alt: 'Residential neighborhood homes in Cuttack, Odisha',
    pinColorClass: 'bg-[#E6FAF7] text-[#0DAB9A] border-[#0DAB9A]/20',
  },
  {
    title: 'Puri',
    subtitle: 'Puri District · Coastal Living',
    districtSlug: 'puri',
    to: '/odisha/puri',
    image: destPuriImg,
    alt: 'Sunlit coastal residential homes and palm trees in Puri, Odisha',
    pinColorClass: 'bg-[#F0F6FF] text-[#5146E5] border-[#5146E5]/20',
  },
  {
    title: 'Berhampur',
    subtitle: 'Ganjam District · South Odisha Center',
    districtSlug: 'ganjam',
    to: '/odisha/ganjam?ulb=Berhampur%20Municipal%20Corporation',
    image: balconyLoungeImg,
    alt: 'Sunlit residential apartment balcony in Berhampur, Odisha',
    pinColorClass: 'bg-[#FFF2E8] text-[#F58A35] border-[#F58A35]/20',
  },
  {
    title: 'Rourkela',
    subtitle: 'Sundargarh District · Industrial City',
    districtSlug: 'sundargarh',
    to: '/odisha/sundargarh?ulb=Rourkela%20Municipal%20Corporation',
    image: destRourkelaImg,
    alt: 'Modern residential homes framed by green hills in Rourkela, Odisha',
    pinColorClass: 'bg-[#E6FAF7] text-[#0DAB9A] border-[#0DAB9A]/20',
  },
  {
    title: 'Sambalpur',
    subtitle: 'Sambalpur District · Western Odisha Hub',
    districtSlug: 'sambalpur',
    to: '/odisha/sambalpur',
    image: duplexExteriorImg,
    alt: 'Contemporary independent duplex housing in Sambalpur, Odisha',
    pinColorClass: 'bg-[#F5F3FF] text-[#8B5CF6] border-[#8B5CF6]/20',
  },
];

const SECONDARY_HUBS: Array<{ title: string; subtitle: string; districtSlug: string; to: string }> = [
  {
    title: 'Balasore',
    subtitle: 'North Coastal Corridor',
    districtSlug: 'balasore',
    to: '/odisha/balasore',
  },
  {
    title: 'Angul',
    subtitle: 'Central Industrial Belt',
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
    badgeClass: 'bg-[#F5F3FF] text-[#5146E5] border-[#5146E5]/20',
  },
  {
    step: '02',
    title: 'Inspect Real Details',
    description:
      'Review transparent monthly rent, security deposit, maintenance charges, and owner photos.',
    badgeClass: 'bg-[#E6FAF7] text-[#0DAB9A] border-[#0DAB9A]/20',
  },
  {
    step: '03',
    title: 'Connect With Owners Directly',
    description:
      'Call, WhatsApp, or send a structured rental enquiry with zero mandatory renter sign-up.',
    badgeClass: 'bg-[#FFF2E8] text-[#E26713] border-[#F58A35]/20',
  },
  {
    step: '04',
    title: 'Verify In Person Before Paying',
    description:
      'Visit the property during daylight hours and confirm ownership documents before transferring any advance.',
    badgeClass: 'bg-[#F0F6FF] text-[#5146E5] border-[#5146E5]/20',
  },
];

const DISTRICT_ICON_ACCENTS = [
  'text-[#5146E5] bg-[#F5F3FF] border-[#5146E5]/20',
  'text-[#0DAB9A] bg-[#E6FAF7] border-[#0DAB9A]/20',
  'text-[#F58A35] bg-[#FFF2E8] border-[#F58A35]/20',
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
      title: 'GharSetu Odisha — Find Your Perfect Space in Odisha',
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

  const propertyCategoryCards = useMemo(() => {
    const countMatches = (fn: (p: PropertyListing) => boolean) =>
      availableListings.filter(fn).length;

    return [
      {
        label: 'Independent Homes & Villas',
        tag: 'Family & Duplex',
        badgeClass: 'bg-[#5146E5] text-white',
        subtitle: 'Full houses, duplexes & gated residential avenues',
        to: '/odisha-rentals?type=Independent%20House',
        count: countMatches((p) =>
          ['Independent House', 'Villa', 'Duplex', 'Portion of House'].includes(p.propertyType)
        ),
        image: duplexExteriorImg,
        alt: 'Contemporary Indian independent duplex house with courtyard garden in Odisha',
      },
      {
        label: 'Flats & Apartments',
        tag: 'Society Living',
        badgeClass: 'bg-[#8B5CF6] text-white',
        subtitle: 'Sunlit 1, 2, 3+ BHK flats across urban centers',
        to: '/odisha-rentals?type=Apartment%20%2F%20Flat',
        count: countMatches((p) =>
          ['Apartment / Flat', 'Builder Floor'].includes(p.propertyType)
        ),
        image: furnishedAptImg,
        alt: 'Modern furnished apartment living room and sunlit balcony in Odisha',
      },
      {
        label: 'PG & Hostels',
        tag: 'Shared & Meals',
        badgeClass: 'bg-[#0DAB9A] text-white',
        subtitle: 'Furnished beds, shared rooms & meal-ready stays',
        to: '/odisha-rentals?type=PG',
        count: countMatches((p) =>
          ['PG', 'Hostel / Accommodation'].includes(p.propertyType)
        ),
        image: pgBedroomImg,
        alt: 'Organized modern paying guest and hostel room in Odisha',
      },
      {
        label: 'Single Rooms',
        tag: '1 RK & Studios',
        badgeClass: 'bg-[#F58A35] text-white',
        subtitle: 'Private 1 RK, studios & compact solo rooms',
        to: '/odisha-rentals?type=Room',
        count: countMatches((p) =>
          ['Room', 'Single Room', 'Shared Room', '1 RK', 'Studio'].includes(p.propertyType)
        ),
        image: singleRoomImg,
        alt: 'Clean sunlit Indian single room and studio rental space',
      },
      {
        label: 'Student Housing',
        tag: 'Near Campuses',
        badgeClass: 'bg-[#5146E5] text-white',
        subtitle: 'Study-friendly stays near colleges & coaching hubs',
        to: '/odisha-rentals?tenant=Student',
        count: countMatches((p) => (p.tenantPreferences || []).includes('Student')),
        image: studentHousingImg,
        alt: 'Bright student study room with desk and bookshelf near campus in Odisha',
      },
      {
        label: 'Commercial Spaces',
        tag: 'Retail & Offices',
        badgeClass: 'bg-[#0DAB9A] text-white',
        subtitle: 'High-visibility storefronts, offices & godowns',
        to: '/odisha-rentals?category=commercial',
        count: countMatches((p) => p.category === 'commercial'),
        image: officePlazaImg,
        alt: 'Modern glass-facade commercial retail storefront and office plaza in Odisha',
      },
    ];
  }, [availableListings]);

  return (
    <div className="bg-[#FFFFFF] text-[#172033]">
      {/* 1. Bright White / Soft Lavender Hero + Floating White Search Dock */}
      <HeroSearch
        totalActiveListings={availableListings.length}
        activeDistrictsCount={activeDistrictsCount}
        availableListings={availableListings}
        countsByDistrict={countsByDistrict}
        listingsLoading={loading}
      />

      {/* 2. Interactive Odisha District Explorer (Soft Blue Band) */}
      <section className="border-y border-[#E8EAF0] bg-[#F0F6FF]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold tracking-wide text-[#0DAB9A]">
                Statewide Administrative Geography
              </p>
              <h2 className="mt-1 font-display text-[25px] sm:text-[28px] font-bold tracking-tight text-[#172033]">
                Explore Odisha by Location
              </h2>
              <p className="mt-1.5 max-w-2xl text-[13px] sm:text-[14px] text-[#64748B]">
                Select any district on the map to zoom in, switch between property counts and average
                rent heatmaps, and inspect its official blocks and live listings.
              </p>
            </div>
            <Link
              to="/districts"
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#5146E5] hover:text-[#F58A35] transition-colors whitespace-nowrap"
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
        </div>
      </section>

      {/* 3. Colorful White Property Category Cards (All 6 Core Categories) */}
      <section className="bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold tracking-wide text-[#5146E5]">
                Curated Rental Formats
              </p>
              <h2 className="mt-1 font-display text-[25px] sm:text-[28px] font-bold tracking-tight text-[#172033]">
                What are you looking for?
              </h2>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#64748B]">
                Browse independent homes, apartments, PGs, single rooms, student stays, and commercial spaces across Odisha.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/odisha-rentals?tenant=Family"
                className="text-[12px] font-bold text-[#64748B] hover:text-[#5146E5] transition-colors whitespace-nowrap"
              >
                Family Homes &rarr;
              </Link>
              <Link
                to="/odisha-rentals"
                className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0DAB9A] hover:text-[#5146E5] transition-colors whitespace-nowrap"
              >
                <span>Browse all filters</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {propertyCategoryCards.map((card) => (
              <Link
                key={card.label}
                to={card.to}
                className="surface-architectural surface-architectural-hover group flex flex-col overflow-hidden rounded-[16px] bg-white"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F0F6FF]">
                  <img
                    src={card.image}
                    alt={card.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#172033]/35 to-transparent" />
                  <span
                    className={`absolute left-3.5 top-3.5 rounded-lg px-2.5 py-1 text-[11px] font-bold shadow-sm ${card.badgeClass}`}
                  >
                    {card.tag}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0DAB9A] tabular-nums">
                        {card.count > 0 ? `${card.count} Live Listings` : 'Explore Category'}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-[#64748B] transition-transform group-hover:translate-x-1 group-hover:text-[#5146E5]"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="mt-1.5 font-display text-[16px] font-bold text-[#172033] group-hover:text-[#5146E5] transition-colors">
                      {card.label}
                    </h3>
                    <p className="mt-1 text-[12px] text-[#64748B]">{card.subtitle}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Homes You Can Move Into — Live Properties (Very Light Lavender Band) */}
      <section id="live-listings-feed" className="border-y border-[#E8EAF0] bg-[#F5F3FF]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold tracking-wide text-[#5146E5]">
                {mapFilteredDistrict
                  ? `Filtered by Map Selection · ${
                      selectedBlock ? `${selectedBlock.name} Block, ` : ''
                    }${mapFilteredDistrict.name} District`
                  : 'Live Database Listings'}
              </p>
              <h2 className="mt-1 font-display text-[25px] sm:text-[28px] font-bold tracking-tight text-[#172033]">
                {mapFilteredDistrict
                  ? `Rentals in ${
                      selectedBlock ? `${selectedBlock.name}, ` : ''
                    }${mapFilteredDistrict.name}`
                  : 'Homes you can move into'}
              </h2>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#64748B]">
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
                  className="rounded-xl border border-[#E8EAF0] bg-white px-3.5 py-2 text-[12px] font-bold text-[#172033] hover:border-[#5146E5] hover:text-[#5146E5] transition-colors whitespace-nowrap shadow-xs"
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
                  className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0DAB9A] hover:text-[#5146E5] transition-colors whitespace-nowrap"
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
            <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700">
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
            <div className="surface-architectural mt-7 rounded-[16px] bg-white p-8 text-center">
              <p className="font-display text-[17px] font-bold text-[#172033]">
                No rentals published in {selectedBlock ? `${selectedBlock.name}, ` : ''}
                {mapFilteredDistrict.name} yet
              </p>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#64748B]">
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
                  className="btn-cta-orange rounded-xl px-4 py-2 text-[13px]"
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
            <div className="mt-14 border-t border-[#E8EAF0] pt-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[12px] font-bold tracking-wide text-[#0DAB9A]">
                    Reviewed Records
                  </p>
                  <h3 className="mt-1 font-display text-[22px] sm:text-[25px] font-bold text-[#172033]">
                    Verified owner &amp; property rentals
                  </h3>
                  <p className="mt-1 text-[13px] sm:text-[14px] text-[#64748B]">
                    Listings whose owner identity or property records passed verification review.
                  </p>
                </div>
                <Link
                  to="/odisha-rentals?verified=1"
                  className="text-[13px] font-bold text-[#5146E5] hover:text-[#F58A35] whitespace-nowrap"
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
        </div>
      </section>

      {/* 5. Popular Odisha Destinations (Photographic White Showcase Cards) */}
      <section className="bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold tracking-wide text-[#0DAB9A]">
                Cities &amp; Growth Corridors
              </p>
              <h2 className="mt-1 font-display text-[25px] sm:text-[28px] font-bold tracking-tight text-[#172033]">
                Popular rental destinations across Odisha
              </h2>
              <p className="mt-1.5 max-w-2xl text-[13px] sm:text-[14px] text-[#64748B]">
                Explore Bhubaneswar, Cuttack, Puri, Berhampur, Rourkela, and Sambalpur with direct
                access to municipal bodies, neighborhoods, and live rental listings.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {SECONDARY_HUBS.map((hub) => (
                <Link
                  key={hub.title}
                  to={hub.to}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-1.5 text-[12px] font-semibold text-[#172033] hover:border-[#5146E5] hover:text-[#5146E5] transition-colors"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#0DAB9A]" aria-hidden="true" />
                  <span>{hub.title}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_DESTINATIONS.map((dest) => {
              const count = countsByDistrict[dest.districtSlug] || 0;
              return (
                <Link
                  key={dest.title}
                  to={dest.to}
                  className="surface-architectural surface-architectural-hover group flex flex-col overflow-hidden rounded-[16px] bg-white"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F0F6FF]">
                    <img
                      src={dest.image}
                      alt={dest.alt}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex flex-1 items-center justify-between gap-3 p-4.5">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${dest.pinColorClass}`}
                      >
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-[16px] font-bold text-[#172033] group-hover:text-[#5146E5] transition-colors">
                          {dest.title}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-[#64748B] truncate">{dest.subtitle}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-[12px] font-bold text-[#0DAB9A] tabular-nums">
                        {count > 0 ? `${count} live` : 'Explore'}
                      </p>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#5146E5] group-hover:text-[#F58A35]">
                        Open <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Explore All 30 Odisha Districts Compact Grid (Soft Blue Band) */}
      <section className="border-y border-[#E8EAF0] bg-[#F0F6FF]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[12px] font-bold tracking-wide text-[#5146E5]">
                Complete 30-District Index
              </p>
              <h2 className="mt-1 font-display text-[25px] sm:text-[28px] font-bold tracking-tight text-[#172033]">
                Explore all 30 Odisha districts
              </h2>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#64748B]">
                Drill down from any district to its official blocks, municipalities, NACs, and
                localities. Selected districts highlight in royal indigo and teal.
              </p>
            </div>
            <Link
              to="/districts"
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#5146E5] hover:text-[#F58A35] whitespace-nowrap"
            >
              <span>Open full directory</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {ODISHA_DISTRICTS.map((dist, index) => {
              const count = countsByDistrict[dist.slug] || 0;
              const isSelected = selectedDistrict.slug === dist.slug;
              const iconAccent = DISTRICT_ICON_ACCENTS[index % DISTRICT_ICON_ACCENTS.length];
              return (
                <Link
                  key={dist.slug}
                  to={`/odisha/${dist.slug}`}
                  className={`group rounded-[14px] border bg-white p-3.5 transition-all hover:-translate-y-0.5 shadow-xs ${
                    isSelected
                      ? 'border-[#5146E5] ring-2 ring-[#5146E5]/15 shadow-[0_12px_26px_-10px_rgba(81,70,229,0.22)]'
                      : 'border-[#E8EAF0] hover:border-[#5146E5]/55 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${
                        isSelected
                          ? 'border-[#5146E5] bg-[#5146E5] text-white'
                          : iconAccent
                      }`}
                    >
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    {isSelected && (
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#0DAB9A]">
                        Selected
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-2.5 font-display text-[14px] font-bold transition-colors ${
                      isSelected
                        ? 'text-[#5146E5]'
                        : 'text-[#172033] group-hover:text-[#5146E5]'
                    }`}
                  >
                    {dist.name}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#64748B] tabular-nums">
                    {count > 0 ? (
                      <span className="font-bold text-[#0DAB9A]">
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

      {/* 7. Real Platform Coverage + Owner Acquisition Split + How It Works + Safety */}
      <section className="bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          {/* Platform Coverage Stat Bar */}
          <dl className="grid grid-cols-2 gap-6 rounded-[18px] border border-[#E8EAF0] bg-gradient-to-r from-[#F5F3FF] via-[#F0F6FF] to-[#FFF2E8]/60 p-6 shadow-xs sm:grid-cols-4 sm:p-8">
            <div>
              <dt className="text-[12px] font-semibold text-[#64748B]">Official Odisha Districts</dt>
              <dd className="mt-1 font-mono text-[26px] sm:text-[30px] font-bold text-[#172033] tabular-nums">
                {ODISHA_GEOGRAPHY_METADATA.totalDistricts}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] font-semibold text-[#64748B]">Blocks &amp; Tahasils Mapped</dt>
              <dd className="mt-1 font-mono text-[26px] sm:text-[30px] font-bold text-[#5146E5] tabular-nums">
                {ODISHA_GEOGRAPHY_METADATA.totalBlocks}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] font-semibold text-[#64748B]">Active Live Rentals</dt>
              <dd className="mt-1 font-mono text-[26px] sm:text-[30px] font-bold tabular-nums text-[#0DAB9A]">
                {loading ? '—' : availableListings.length}
              </dd>
            </div>
            <div>
              <dt className="text-[12px] font-semibold text-[#64748B]">Active Owners Publishing</dt>
              <dd className="mt-1 font-mono text-[26px] sm:text-[30px] font-bold tabular-nums text-[#F58A35]">
                {loading ? '—' : distinctOwnersCount}
              </dd>
            </div>
          </dl>

          {/* Owner Acquisition Split Banner */}
          <div className="surface-elevated grid grid-cols-1 items-stretch overflow-hidden rounded-[18px] bg-white lg:grid-cols-12">
            <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
              <div>
                <p className="text-[12px] font-bold tracking-wide text-[#5146E5]">
                  For Homeowners &amp; Property Managers
                </p>
                <h2 className="mt-1.5 font-display text-[25px] sm:text-[28px] font-bold tracking-tight text-[#172033]">
                  Have a property to rent in Odisha?
                </h2>
                <p className="mt-3 max-w-xl text-[13px] sm:text-[14px] text-[#64748B] leading-relaxed">
                  Publish homes, rooms, flats, PGs, or commercial shops across any district, block,
                  or municipality. Stay in full control of tenant enquiries, phone privacy, and
                  real-time rented status.
                </p>

                <ul className="mt-6 space-y-3 text-[13px] sm:text-[14px] text-[#172033]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0DAB9A]" aria-hidden="true" />
                    <span>Guided listing builder with autosaved drafts and instant live publishing</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0DAB9A]" aria-hidden="true" />
                    <span>Choose whether to display your phone number, WhatsApp, or enquiry form only</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0DAB9A]" aria-hidden="true" />
                    <span>Mark listings as Rented anytime and reactivate later with history preserved</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-[#E8EAF0] pt-5">
                <Link
                  to="/owner/list-property"
                  className="btn-cta-orange inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-[13px] sm:text-[14px]"
                >
                  <span>List Your Property</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/owner-policy"
                  className="text-[13px] font-bold text-[#5146E5] hover:text-[#0DAB9A] hover:underline"
                >
                  Read owner listing guidelines
                </Link>
              </div>
            </div>

            <div className="relative min-h-[260px] lg:col-span-5">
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
              <p className="text-[12px] font-bold tracking-wide text-[#0DAB9A]">
                Simple &amp; Transparent
              </p>
              <h2 className="mt-1 font-display text-[25px] sm:text-[28px] font-bold tracking-tight text-[#172033]">
                How GharSetu Odisha works
              </h2>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="surface-architectural rounded-[16px] bg-white p-6"
                >
                  <span
                    className={`inline-flex rounded-lg border px-2.5 py-1 font-mono text-[12px] font-bold tabular-nums ${item.badgeClass}`}
                  >
                    {item.step}
                  </span>
                  <h3 className="mt-3 font-display text-[16px] font-bold text-[#172033]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] text-[#64748B] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Renter Safety (Soft Peach Highlight) + FAQ Grid */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-[16px] border border-[#F58A35]/30 bg-[#FFF2E8] p-6 sm:p-8 shadow-xs lg:col-span-5">
              <div>
                <div className="flex items-center gap-2 text-[#E26713]">
                  <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <p className="text-[12px] font-bold tracking-wide">Rent With Confidence</p>
                </div>
                <h2 className="mt-2 font-display text-[22px] font-bold text-[#172033]">
                  Stay safe before you pay
                </h2>
                <ul className="mt-4 space-y-3 text-[13px] text-[#172033]">
                  {SAFETY_GUIDELINES.slice(0, 4).map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <ShieldCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#0DAB9A]"
                        aria-hidden="true"
                      />
                      <span className="leading-relaxed text-[#172033]/85">{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 border-t border-[#F58A35]/20 pt-4">
                <Link
                  to="/safety"
                  className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#5146E5] hover:text-[#E26713] hover:underline"
                >
                  <span>Read complete rental safety guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="surface-architectural rounded-[16px] bg-white p-6 sm:p-8 lg:col-span-7">
              <h2 className="font-display text-[22px] font-bold text-[#172033]">
                Frequently Asked Questions
              </h2>
              <div className="mt-4 divide-y divide-[#E8EAF0]">
                {MARKETPLACE_FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.question} className="py-3.5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 text-left text-[14px] font-semibold text-[#172033] hover:text-[#5146E5]"
                      >
                        <span>{item.question}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
                            isOpen ? 'rotate-180 text-[#5146E5]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-[13px] text-[#64748B] leading-relaxed">{item.answer}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
