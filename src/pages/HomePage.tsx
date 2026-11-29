import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  Home,
  KeyRound,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  Store,
  Users,
  Warehouse,
} from 'lucide-react';
import { ODISHA_DISTRICTS, getDistrictBySlug } from '../data/odishaGeography';
import { MARKETPLACE_FAQS, SAFETY_GUIDELINES } from '../data/propertyCatalog';
import {
  fetchPublicProperties,
  incrementPropertyCounter,
} from '../lib/marketplaceService';
import { recordRecentSearch } from '../lib/localPreferences';
import { updateSeoMeta } from '../lib/seo';
import { PropertyListing } from '../types/marketplace';
import { OdishaDistrictMap } from '../components/OdishaDistrictMap';
import { PropertyCard } from '../components/PropertyCard';
import { ListingGridSkeleton } from '../components/ListingSkeleton';

const CATEGORY_CARDS = [
  { label: 'Independent House', value: 'Independent House', Icon: Home },
  { label: 'Apartment / Flat', value: 'Apartment / Flat', Icon: Building2 },
  { label: 'Room / Single Room', value: 'Room', Icon: KeyRound },
  { label: 'PG / Hostel', value: 'PG', Icon: Users },
  { label: '1 RK / Studio', value: '1 RK', Icon: Home },
  { label: 'Shop / Showroom', value: 'Shop', Icon: Store },
  { label: 'Office Space', value: 'Office', Icon: Building2 },
  { label: 'Warehouse / Godown', value: 'Warehouse', Icon: Warehouse },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [listings, setListings] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search box state
  const [districtSlug, setDistrictSlug] = useState('');
  const [blockOrUlb, setBlockOrUlb] = useState('');
  const [queryText, setQueryText] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    updateSeoMeta({
      title: 'GharSetu Odisha — Find a Place. Make It Home.',
      description:
        'Explore verified homes, flats, rooms, PGs, shops, and commercial spaces for rent across all 30 districts and 314 blocks of Odisha.',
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

  const countsByDistrict = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of availableListings) {
      map[item.districtSlug] = (map[item.districtSlug] || 0) + 1;
    }
    return map;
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

  const selectedDistrict = useMemo(() => getDistrictBySlug(districtSlug), [districtSlug]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (queryText.trim()) params.set('q', queryText.trim());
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
    ].filter(Boolean);
    if (labelParts.length > 0) {
      recordRecentSearch(labelParts.join(' · '), finalUrl);
    }
    navigate(finalUrl);
  };

  return (
    <div>
      {/* Hero Split Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-sm font-semibold text-[#0D9488]">
                Odisha Rental Discovery · District &rarr; Block / ULB &rarr; Locality
              </p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                Find a place to rent anywhere in Odisha.
              </h1>
              <p className="mt-4 max-w-2xl text-base text-slate-600 leading-relaxed">
                Explore homes, rooms, flats, PGs, shops, and commercial spaces published directly by
                property owners across all 30 districts and 314 blocks of Odisha.
              </p>

              {/* Search Form */}
              <form
                onSubmit={handleHeroSearch}
                className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="hero-district"
                      className="block text-xs font-medium text-slate-700"
                    >
                      District (30 Districts)
                    </label>
                    <select
                      id="hero-district"
                      value={districtSlug}
                      onChange={(e) => {
                        setDistrictSlug(e.target.value);
                        setBlockOrUlb('');
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#0F3D6E] focus:outline-none"
                    >
                      <option value="">All of Odisha</option>
                      {ODISHA_DISTRICTS.map((d) => (
                        <option key={d.slug} value={d.slug}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="hero-block"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Block or Urban Body
                    </label>
                    <select
                      id="hero-block"
                      value={blockOrUlb}
                      onChange={(e) => setBlockOrUlb(e.target.value)}
                      disabled={!selectedDistrict}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-[#0F3D6E] focus:outline-none"
                    >
                      <option value="">
                        {selectedDistrict ? 'Any Block / Town' : 'Select district first'}
                      </option>
                      {selectedDistrict && selectedDistrict.ulbs.length > 0 && (
                        <optgroup label="Urban Local Bodies (Cities / Towns / NACs)">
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

                  <div>
                    <label
                      htmlFor="hero-query"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Locality, Landmark, or PIN
                    </label>
                    <input
                      id="hero-query"
                      type="text"
                      value={queryText}
                      onChange={(e) => setQueryText(e.target.value)}
                      placeholder="e.g. Patia, Bidanasi, 751024"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F3D6E] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F3D6E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2E54] transition-colors whitespace-nowrap"
                  >
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Search Properties
                  </button>
                  <Link
                    to="/owner/list-property"
                    className="text-sm font-semibold text-[#0F3D6E] hover:underline whitespace-nowrap"
                  >
                    Are you an owner? List your property &rarr;
                  </Link>
                </div>
              </form>

              <p className="mt-4 text-xs text-slate-500">
                No renter account required to browse, search, view photos, or contact property
                owners.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <OdishaDistrictMap countsByDistrict={countsByDistrict} />
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Property Type */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Browse by Property Type
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Residential homes, rooms, PGs, and commercial spaces across rural and urban Odisha.
            </p>
          </div>
          <Link
            to="/odisha-rentals"
            className="text-sm font-semibold text-[#0F3D6E] hover:underline whitespace-nowrap"
          >
            All filters &rarr;
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {CATEGORY_CARDS.map(({ label, value, Icon }) => (
            <Link
              key={value}
              to={`/odisha-rentals?type=${encodeURIComponent(value)}`}
              className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-[#0F3D6E] hover:shadow-sm"
            >
              <Icon className="h-5 w-5 text-[#0F3D6E]" aria-hidden="true" />
              <span className="mt-3 text-xs font-semibold text-slate-900 leading-snug">
                {label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Listed Properties (Real DB Data Only) */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Available Rental Properties
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {loading
                ? 'Loading active listings from database...'
                : availableListings.length > 0
                ? `${availableListings.length} active ${
                    availableListings.length === 1 ? 'listing' : 'listings'
                  } currently available across Odisha.`
                : 'Live listings published by Odisha property owners appear here.'}
            </p>
          </div>
          {availableListings.length > 0 && (
            <Link
              to="/odisha-rentals"
              className="text-sm font-semibold text-[#0F3D6E] hover:underline whitespace-nowrap"
            >
              View all listings &rarr;
            </Link>
          )}
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-6">
            <ListingGridSkeleton count={3} />
          </div>
        ) : availableListings.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {availableListings.slice(0, 6).map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                onShareClick={(p) =>
                  incrementPropertyCounter(p.id, 'sharesCount', p.sharesCount || 0)
                }
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center sm:p-12">
            <MapPin className="mx-auto h-9 w-9 text-[#0F3D6E]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
              No rental properties available yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
              GharSetu Odisha publishes only genuine owner-submitted properties. Be the first
              property owner to list a home, room, PG, or commercial space in your district.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/owner/list-property"
                className="inline-flex items-center rounded-lg bg-[#0F3D6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2E54] transition-colors"
              >
                List Your Property
              </Link>
              <Link
                to="/districts"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Explore Odisha Districts
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Verified Owner Listings (only shown when real verified listings exist) */}
      {verifiedListings.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Verified Owner & Property Listings
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Listings whose owner identity or property records passed verification review.
              </p>
            </div>
            <Link
              to="/odisha-rentals?verified=1"
              className="text-sm font-semibold text-[#0F3D6E] hover:underline whitespace-nowrap"
            >
              View verified &rarr;
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {verifiedListings.slice(0, 3).map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </section>
      )}

      {/* Explore All 30 Odisha Districts */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Explore Rentals Across Odisha
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Browse any of the 30 official districts and drill down into blocks, towns, and
                localities.
              </p>
            </div>
            <Link
              to="/districts"
              className="text-sm font-semibold text-[#0F3D6E] hover:underline whitespace-nowrap"
            >
              Open full directory &rarr;
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {ODISHA_DISTRICTS.map((dist) => {
              const count = countsByDistrict[dist.slug] || 0;
              return (
                <Link
                  key={dist.slug}
                  to={`/odisha/${dist.slug}`}
                  className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-[#0F3D6E] hover:bg-white"
                >
                  <p className="font-display text-sm font-semibold text-slate-900">{dist.name}</p>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    {count > 0
                      ? `${count} ${count === 1 ? 'listing' : 'listings'}`
                      : 'Be the first to list'}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works + Owner CTA + Safety */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Owner Acquisition Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#0D9488]">For Property Owners in Odisha</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                Reach genuine rent seekers directly
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Publish homes, rooms, PGs, or commercial spaces across any Odisha district, block,
                or town. Manage enquiries, upload real property photos, and mark your property as
                rented the moment it is occupied.
              </p>
              <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                  <span>Structured 12-step listing builder with draft saving & preview</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                  <span>Control phone visibility, WhatsApp, and enquiry preferences</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
                  <span>Preserve rental history and reactivate properties anytime</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <Link
                to="/owner/list-property"
                className="inline-flex items-center rounded-lg bg-[#0F3D6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2E54] transition-colors"
              >
                List Your Property
              </Link>
            </div>
          </div>

          {/* Safety Guidance Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#D97706]">Renter Safety First</p>
              <h2 className="mt-2 font-display text-2xl font-bold text-slate-900">
                Verify before you pay
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                {SAFETY_GUIDELINES.slice(0, 4).map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <ShieldAlert
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100">
              <Link
                to="/safety"
                className="text-sm font-semibold text-[#0F3D6E] hover:underline"
              >
                Read complete safety guidelines &rarr;
              </Link>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-12 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900">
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
      </section>
    </div>
  );
};
