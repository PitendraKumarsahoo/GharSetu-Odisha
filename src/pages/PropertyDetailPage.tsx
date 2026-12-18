import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  Home,
  MessageCircle,
  Phone,
  Share2,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  getOwnerPublicProfile,
  fetchPropertyBySlugOrId,
  fetchPropertyContact,
  fetchPropertyPhotos,
  fetchPropertyUnits,
  fetchPublicProperties,
  formatINR,
  formatTimestamp,
  incrementPropertyCounter,
  isDisplayableMediaUrl,
  submitListingReport,
  submitVisitorEnquiry,
} from '../lib/marketplaceService';
import { getSavedPropertyIds, toggleSavedPropertyId } from '../lib/localPreferences';
import { REPORT_REASONS, SAFETY_GUIDELINES } from '../data/propertyCatalog';
import { updateSeoMeta } from '../lib/seo';
import {
  OwnerPublicProfile,
  PropertyContact,
  PropertyListing,
  PropertyPhoto,
  PropertyUnit,
} from '../types/marketplace';
import { getAvailabilityDisplay, PropertyCard } from '../components/PropertyCard';
import { NeighborhoodScoreCard } from '../components/NeighborhoodScoreCard';
import { PropertyMapPanel } from '../components/PropertyMapPanel';
import { RentalCalculatorWidget } from '../components/RentalCalculatorWidget';

export const PropertyDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [property, setProperty] = useState<PropertyListing | null>(null);
  const [photos, setPhotos] = useState<PropertyPhoto[]>([]);
  const [units, setUnits] = useState<PropertyUnit[]>([]);
  const [ownerPub, setOwnerPub] = useState<OwnerPublicProfile | null>(null);
  const [similar, setSimilar] = useState<PropertyListing[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [loadedUrls, setLoadedUrls] = useState<Record<string, boolean>>({});
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [videoError, setVideoError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(() => getSavedPropertyIds());
  const [shareCopied, setShareCopied] = useState(false);

  const [contactInfo, setContactInfo] = useState<PropertyContact | null>(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [contactRevealed, setContactRevealed] = useState(false);

  const [enqName, setEnqName] = useState('');
  const [enqPhone, setEnqPhone] = useState('');
  const [enqTenantType, setEnqTenantType] = useState('Family');
  const [enqOccupants, setEnqOccupants] = useState('2');
  const [enqMoveIn, setEnqMoveIn] = useState('');
  const [enqBudget, setEnqBudget] = useState('');
  const [enqMessage, setEnqMessage] = useState('');
  const [enqSubmitting, setEnqSubmitting] = useState(false);
  const [enqStatus, setEnqStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNote, setReportNote] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(true);
    setError(null);
    setContactRevealed(false);
    setContactInfo(null);
    setActivePhotoIdx(0);
    setLoadedUrls({});
    setFailedUrls({});
    setVideoError(false);

    fetchPropertyBySlugOrId(slug)
      .then(async (prop) => {
        if (!mounted) return;
        if (!prop) {
          setProperty(null);
          setLoading(false);
          return;
        }
        setProperty(prop);

        const [photosRes, unitsRes, ownerRes, allPub] = await Promise.all([
          fetchPropertyPhotos(prop.id).catch(() => []),
          prop.multiUnitEnabled ? fetchPropertyUnits(prop.id).catch(() => []) : Promise.resolve([]),
          getOwnerPublicProfile(prop.ownerId).catch(() => null),
          fetchPublicProperties().catch(() => []),
        ]);
        if (!mounted) return;

        const mergedPhotos: PropertyPhoto[] = [];
        const seenUrls = new Set<string>();

        if (Array.isArray(prop.images)) {
          prop.images.forEach((img, idx) => {
            if (!isDisplayableMediaUrl(img?.url) || seenUrls.has(img.url)) return;
            seenUrls.add(img.url);
            mergedPhotos.push({
              id: `doc_img_${idx}`,
              propertyId: prop.id,
              ownerUid: prop.ownerId,
              thumbUrl: isDisplayableMediaUrl(img.thumbUrl) ? img.thumbUrl : img.url,
              mediumUrl: isDisplayableMediaUrl(img.mediumUrl) ? img.mediumUrl : img.url,
              largeUrl: img.url,
              category: img.category || (idx === 0 ? 'Cover / Exterior' : 'Property Photo'),
              caption: img.caption || '',
              order: idx,
              isCover: idx === 0 ? true : Boolean(img.isCover),
              createdAt: prop.createdAt,
            });
          });
        }

        photosRes.forEach((p) => {
          if (!isDisplayableMediaUrl(p.largeUrl) || seenUrls.has(p.largeUrl)) return;
          seenUrls.add(p.largeUrl);
          mergedPhotos.push(p);
        });

        setPhotos(mergedPhotos);
        setUnits(unitsRes);
        setOwnerPub(ownerRes);
        setSimilar(
          allPub
            .filter(
              (other) =>
                other.id !== prop.id &&
                other.status === 'published' &&
                other.availabilityStatus === 'available' &&
                other.districtSlug === prop.districtSlug
            )
            .slice(0, 3)
        );

        updateSeoMeta({
          title: `${prop.title} in ${prop.locality}, ${prop.districtName} — GharSetu Odisha`,
          description: `${prop.propertyType} for rent in ${prop.locality}, ${prop.districtName} at ${formatINR(
            prop.monthlyRent
          )}/month. ${prop.furnishingStatus}.`,
          canonicalPath: `/property/${prop.slug || prop.id}`,
          ogImage: mergedPhotos[0]?.largeUrl || (isDisplayableMediaUrl(prop.coverPhotoThumb) ? prop.coverPhotoThumb : undefined),
          structuredData: {
            '@context': 'https://schema.org',
            '@type': 'Accommodation',
            name: prop.title,
            description: prop.description || prop.title,
            address: {
              '@type': 'PostalAddress',
              addressLocality: prop.locality,
              addressRegion: 'Odisha',
              postalCode: prop.pincode || undefined,
              addressCountry: 'IN',
            },
          },
        });

        incrementPropertyCounter(prop.id, 'viewsCount', prop.viewsCount || 0, prop.ownerId);
      })
      .catch(() => {
        if (!mounted) return;
        setError('Unable to load this property right now. Please try again.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight' && photos.length > 0) {
        setActivePhotoIdx((idx) => (idx + 1) % photos.length);
      }
      if (e.key === 'ArrowLeft' && photos.length > 0) {
        setActivePhotoIdx((idx) => (idx - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, photos.length]);

  const handleRevealContact = async () => {
    if (!property) return;
    if (contactInfo) {
      setContactRevealed(true);
      return;
    }
    setContactLoading(true);
    try {
      const info = await fetchPropertyContact(property.id);
      setContactInfo(info);
      setContactRevealed(true);
    } catch {
      setContactRevealed(true);
    } finally {
      setContactLoading(false);
    }
  };

  const handleShare = async () => {
    if (!property) return;
    const url = window.location.href;
    incrementPropertyCounter(property.id, 'sharesCount', property.sharesCount || 0, property.ownerId);
    if (navigator.share) {
      try {
        await navigator.share({
          title: property.title,
          text: `${property.title} — ${formatINR(property.monthlyRent)}/month in ${
            property.locality
          }, ${property.districtName}`,
          url,
        });
        return;
      } catch {
        // Fallback
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!property) return;
    if (enqName.trim().length < 2) {
      setEnqStatus({ type: 'err', msg: 'Please enter your name.' });
      return;
    }
    if (!/^[0-9+\-\s]{8,16}$/.test(enqPhone.trim())) {
      setEnqStatus({ type: 'err', msg: 'Please enter a valid mobile number.' });
      return;
    }

    setEnqSubmitting(true);
    setEnqStatus(null);
    try {
      await submitVisitorEnquiry({
        property,
        visitorName: enqName,
        visitorPhone: enqPhone,
        tenantType: enqTenantType,
        occupantsCount: Number(enqOccupants) || 1,
        moveInDate: enqMoveIn || undefined,
        budget: enqBudget ? Number(enqBudget) : undefined,
        message: enqMessage,
      });
      setEnqStatus({
        type: 'ok',
        msg: 'Your enquiry has been sent to the property owner.',
      });
      setEnqMessage('');
    } catch {
      setEnqStatus({
        type: 'err',
        msg: 'Unable to send your enquiry right now. Please try again.',
      });
    } finally {
      setEnqSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!property) return;
    setReportSubmitting(true);
    try {
      await submitListingReport({
        property,
        reason: reportReason,
        explanation: reportNote,
      });
      setReportMsg('Thank you. Your report has been submitted for moderator review.');
      setReportNote('');
    } catch {
      setReportMsg('Unable to submit report right now. Please try again.');
    } finally {
      setReportSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="h-5 w-64 rounded-[10px] skeleton-shimmer" />
        <div className="h-80 w-full rounded-[16px] skeleton-shimmer" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 h-64 rounded-[16px] skeleton-shimmer" />
          <div className="h-64 rounded-[16px] skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="surface-architectural rounded-[18px] p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] border border-[#E8EAF0] bg-[#F5F3FF] text-[#5146E5]">
            <Home className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-[22px] sm:text-[26px] font-bold text-[#172033] tracking-tight">
            {error ? 'Unable to load listing' : 'Property listing not found'}
          </h1>
          <p className="mt-2 text-[13px] sm:text-[14px] text-[#64748B]">
            {error || 'This listing may have been removed, archived, or the link may be incorrect.'}
          </p>
          <Link
            to="/odisha-rentals"
            className="btn-gradient-primary mt-6 inline-flex rounded-[12px] px-5 py-2.5 text-[13px] sm:text-[14px] font-semibold"
          >
            Browse Available Properties
          </Link>
        </div>
      </div>
    );
  }

  const avail = getAvailabilityDisplay(property.availabilityStatus);
  const AvailIcon = avail.Icon;
  const isSaved = savedIds.includes(property.id);
  const isRented =
    property.status === 'rented' || property.availabilityStatus === 'currently_rented';

  const whatsappUrl =
    contactInfo?.allowWhatsApp && contactInfo.whatsappNumber
      ? `https://wa.me/${contactInfo.whatsappNumber.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}?text=${encodeURIComponent(
          `Hello, I saw your property "${property.title}" (${property.propertyCode}) on GharSetu Odisha and would like to enquire.`
        )}`
      : null;

  const inputClass =
    'mt-1 w-full rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#172033] placeholder:text-[#64748B]/70 focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#5146E5]/15';

  return (
    <div className="bg-[#FFFFFF] text-[#172033]">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[12px] text-[#64748B]">
          <Link to="/" className="hover:text-[#5146E5] transition-colors">
            Odisha
          </Link>
          <span>/</span>
          <Link to={`/odisha/${property.districtSlug}`} className="hover:text-[#5146E5] transition-colors">
            {property.districtName}
          </Link>
          {property.blockSlug && (
            <>
              <span>/</span>
              <Link
                to={`/odisha/${property.districtSlug}/${property.blockSlug}`}
                className="hover:text-[#5146E5] transition-colors"
              >
                {property.blockName} Block
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-mono text-[#172033] font-semibold">{property.propertyCode}</span>
        </nav>

        {/* Rented / Unavailable Notice */}
        {isRented && (
          <div className="mt-4 flex items-center gap-3 rounded-[14px] border border-[#E8EAF0] bg-[#F5F3FF] p-4 text-[13px] text-[#172033]">
            <AvailIcon className="h-5 w-5 shrink-0 text-[#5146E5]" aria-hidden="true" />
            <div>
              <p className="font-semibold">Currently Rented — Not Available</p>
              <p className="text-[12px] text-[#64748B]">
                The owner has marked this property as rented. Browse similar available listings in{' '}
                <Link
                  to={`/odisha/${property.districtSlug}`}
                  className="font-semibold text-[#5146E5] underline"
                >
                  {property.districtName}
                </Link>
                .
              </p>
            </div>
          </div>
        )}

        {/* Gallery */}
        <section className="mt-5">
          {photos.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
              <div className="surface-architectural relative overflow-hidden rounded-[16px] bg-[#F1F5F9] lg:col-span-8 aspect-[16/10]">
                {(() => {
                  const activePhoto = photos[activePhotoIdx] || photos[0];
                  const mainSrc = activePhoto?.largeUrl || '';
                  const isFailed = !mainSrc || failedUrls[mainSrc];
                  const isLoaded = Boolean(loadedUrls[mainSrc]);

                  if (isFailed) {
                    return (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#F1F5F9] px-4 text-center text-[#64748B]">
                        <Home className="h-9 w-9 text-[#5146E5]/50" aria-hidden="true" />
                        <p className="mt-2 text-[13px] font-medium">Property image unavailable</p>
                      </div>
                    );
                  }

                  return (
                    <>
                      {!isLoaded && (
                        <div className="absolute inset-0 skeleton-shimmer" aria-hidden="true" />
                      )}
                      <img
                        src={mainSrc}
                        alt={`${property.title} — ${activePhoto?.category || 'Photo'}`}
                        referrerPolicy="no-referrer"
                        onLoad={() => setLoadedUrls((prev) => ({ ...prev, [mainSrc]: true }))}
                        onError={() => setFailedUrls((prev) => ({ ...prev, [mainSrc]: true }))}
                        onClick={() => setLightboxOpen(true)}
                        className={`h-full w-full cursor-zoom-in object-cover transition-opacity duration-200 ${
                          isLoaded ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    </>
                  );
                })()}
                <div className="absolute bottom-3 left-3 rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF]/92 px-3 py-1 text-[11px] font-semibold text-[#172033] shadow-sm backdrop-blur-xs">
                  {photos[activePhotoIdx]?.category} · {activePhotoIdx + 1} / {photos.length}
                </div>
                {photos.length > 1 && (
                  <div className="absolute inset-y-0 right-3 flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() =>
                        setActivePhotoIdx((i) => (i - 1 + photos.length) % photos.length)
                      }
                      className="rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF]/92 p-2 text-[#172033] shadow-md hover:bg-[#F5F3FF] transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => setActivePhotoIdx((i) => (i + 1) % photos.length)}
                      className="rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF]/92 p-2 text-[#172033] shadow-md hover:bg-[#F5F3FF] transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2.5 lg:col-span-4 lg:grid-cols-2 lg:content-start">
                {photos.slice(0, 6).map((photo, idx) => {
                  const thumbSrc = photo.thumbUrl || photo.largeUrl;
                  const thumbFailed = !thumbSrc || failedUrls[thumbSrc];
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`relative aspect-[4/3] overflow-hidden rounded-[14px] border bg-[#F1F5F9] transition-all ${
                        activePhotoIdx === idx
                          ? 'border-[#5146E5] ring-2 ring-[#5146E5]/40'
                          : 'border-[#E8EAF0] opacity-85 hover:opacity-100'
                      }`}
                    >
                      {thumbFailed ? (
                        <span className="flex h-full w-full items-center justify-center px-1 text-[11px] font-medium text-[#64748B]">
                          Image unavailable
                        </span>
                      ) : (
                        <img
                          src={thumbSrc}
                          alt={photo.category}
                          referrerPolicy="no-referrer"
                          onError={() => setFailedUrls((prev) => ({ ...prev, [thumbSrc]: true }))}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="surface-architectural flex h-64 flex-col items-center justify-center rounded-[16px] text-[#64748B]">
              <Home className="h-10 w-10 text-[#5146E5]/50" aria-hidden="true" />
              <p className="mt-2 text-[13px] font-medium">Photos not uploaded by owner yet</p>
            </div>
          )}
        </section>

        {/* Main Content + Sticky Contact Sidebar */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Primary Header Card */}
            <section className="surface-architectural rounded-[16px] p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 text-[11px] font-bold ${avail.className}`}
                  >
                    <AvailIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {avail.label}
                  </span>
                  <span className="text-[12px] font-semibold text-[#172033]">
                    {property.propertyType}
                    {property.bhkLabel ? ` · ${property.bhkLabel}` : ''}
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B]">{property.propertyCode}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSavedIds(toggleSavedPropertyId(property.id))}
                    className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                      isSaved
                        ? 'border-[#F58A35] bg-[#FFF2E8] text-[#C05408] font-bold'
                        : 'border-[#E8EAF0] bg-[#FFFFFF] text-[#172033] hover:bg-[#F5F3FF] hover:border-[#5146E5]/50'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3.5 py-1.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F5F3FF] hover:border-[#5146E5]/50 transition-colors"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {shareCopied ? 'Copied' : 'Share'}
                  </button>
                </div>
              </div>

              <h1 className="mt-3.5 font-display text-[26px] sm:text-[30px] font-extrabold text-[#172033] leading-tight tracking-tight">
                {property.title}
              </h1>
              <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#64748B]">
                {[property.locality, property.ulbName || property.blockName, property.districtName, 'Odisha']
                  .filter(Boolean)
                  .join(', ')}
                {property.pincode ? ` — ${property.pincode}` : ''}
              </p>

              {/* Key Specs Strip */}
              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[#E8EAF0] pt-5 sm:grid-cols-4">
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Monthly Rent</dt>
                  <dd className="mt-0.5 font-mono text-[20px] font-extrabold text-[#097B6E] tabular-nums">
                    {formatINR(property.monthlyRent)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Security Deposit</dt>
                  <dd className="mt-0.5 font-mono text-[16px] font-bold text-[#172033] tabular-nums">
                    {formatINR(property.securityDeposit)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Furnishing</dt>
                  <dd className="mt-0.5 text-[13px] sm:text-[14px] font-semibold text-[#172033]">
                    {property.furnishingStatus}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Available From</dt>
                  <dd className="mt-0.5 text-[13px] sm:text-[14px] font-semibold text-[#172033]">
                    {property.availableFrom || 'Immediate'}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Description & Overview */}
            {property.description && (
              <section className="surface-architectural rounded-[16px] p-5 sm:p-6">
                <h2 className="font-display text-[20px] sm:text-[22px] font-bold text-[#172033]">
                  Property Overview
                </h2>
                <p className="mt-3 whitespace-pre-line text-[13px] sm:text-[14px] text-[#64748B] leading-relaxed">
                  {property.description}
                </p>
              </section>
            )}

            {/* Detailed Property Specifications */}
            <section className="surface-architectural rounded-[16px] p-5 sm:p-6">
              <h2 className="font-display text-[20px] sm:text-[22px] font-bold text-[#172033]">
                Property &amp; Room Details
              </h2>
              <dl className="mt-4 grid grid-cols-2 gap-y-4 gap-x-6 text-[13px] sm:text-[14px] sm:grid-cols-3">
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Property Type</dt>
                  <dd className="mt-0.5 font-semibold text-[#172033]">{property.propertyType}</dd>
                </div>
                {property.bedrooms ? (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Bedrooms</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033] tabular-nums">
                      {property.bedrooms}
                    </dd>
                  </div>
                ) : null}
                {property.bathrooms ? (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Bathrooms</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033] tabular-nums">
                      {property.bathrooms}
                    </dd>
                  </div>
                ) : null}
                {property.balconies ? (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Balconies</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033] tabular-nums">
                      {property.balconies}
                    </dd>
                  </div>
                ) : null}
                {property.areaSqFt ? (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Area</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033] tabular-nums">
                      {property.areaSqFt} {property.areaUnit || 'sq ft'}
                    </dd>
                  </div>
                ) : null}
                {property.floorLabel && (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Floor</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033]">
                      {property.floorLabel}
                      {property.totalFloors ? ` of ${property.totalFloors}` : ''}
                    </dd>
                  </div>
                )}
                {property.facing && (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Facing</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033]">{property.facing}</dd>
                  </div>
                )}
                {property.parkingType && (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Parking</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033]">{property.parkingType}</dd>
                  </div>
                )}
                {property.propertyAge && (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Property Age</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033]">{property.propertyAge}</dd>
                  </div>
                )}
                {property.roadWidthFt ? (
                  <div>
                    <dt className="text-[11px] font-medium text-[#64748B]">Road Width</dt>
                    <dd className="mt-0.5 font-semibold text-[#172033] tabular-nums">
                      {property.roadWidthFt} ft
                    </dd>
                  </div>
                ) : null}
              </dl>

              {property.pgDetails && Object.keys(property.pgDetails).length > 0 && (
                <div className="mt-5 border-t border-[#E8EAF0] pt-4">
                  <h3 className="text-[13px] font-semibold text-[#172033]">Room / PG Configuration</h3>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-[#64748B]">
                    {property.pgDetails.bedCount ? <span>Beds: {property.pgDetails.bedCount}</span> : null}
                    {property.pgDetails.bedType && <span>{property.pgDetails.bedType}</span>}
                    {property.pgDetails.bathroomType && <span>{property.pgDetails.bathroomType}</span>}
                    {property.pgDetails.mealsIncluded && <span>Meals Included</span>}
                    {property.pgDetails.wifiIncluded && <span>Wi-Fi Included</span>}
                    {property.pgDetails.laundryIncluded && <span>Laundry</span>}
                    {property.pgDetails.housekeepingIncluded && <span>Housekeeping</span>}
                  </div>
                </div>
              )}

              {property.commercialDetails && Object.keys(property.commercialDetails).length > 0 && (
                <div className="mt-5 border-t border-[#E8EAF0] pt-4">
                  <h3 className="text-[13px] font-semibold text-[#172033]">Commercial Specifications</h3>
                  <div className="mt-2 space-y-1 text-[12px] text-[#64748B]">
                    {property.commercialDetails.frontageFt ? (
                      <p>Frontage: {property.commercialDetails.frontageFt} ft</p>
                    ) : null}
                    {property.commercialDetails.suitableUses?.length ? (
                      <p>Suitable Use: {property.commercialDetails.suitableUses.join(', ')}</p>
                    ) : null}
                  </div>
                </div>
              )}
            </section>

            {/* Transparent Rent Breakdown */}
            <section className="surface-architectural rounded-[16px] p-5 sm:p-6">
              <h2 className="font-display text-[20px] sm:text-[22px] font-bold text-[#172033]">
                Rent &amp; Cost Breakdown
              </h2>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-[13px] sm:text-[14px] sm:grid-cols-3">
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Monthly Rent</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#172033] tabular-nums">
                    {formatINR(property.monthlyRent)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Maintenance Charge</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#172033] tabular-nums">
                    {formatINR(property.maintenanceCharge)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Estimated Monthly Cost</dt>
                  <dd className="mt-0.5 font-mono font-bold text-[#097B6E] tabular-nums">
                    {formatINR(property.estimatedMonthlyCost)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Security Deposit</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#172033] tabular-nums">
                    {formatINR(property.securityDeposit)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Electricity</dt>
                  <dd className="mt-0.5 font-semibold text-[#172033]">
                    {property.electricityArrangement || 'Separate Meter'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-[#64748B]">Water</dt>
                  <dd className="mt-0.5 font-semibold text-[#172033]">
                    {property.waterCharge || 'Included'}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-[12px] text-[#64748B]">
                {property.brokerageApplicable
                  ? `Brokerage applicable: ${formatINR(property.brokerageAmount || 0)}`
                  : 'Direct Owner Listing — No platform brokerage claimed.'}
              </p>
            </section>

            {/* Interactive Tenant Affordability & Landlord Yield Calculator */}
            <RentalCalculatorWidget property={property} />

            {/* Furnishing & Amenities */}
            {((property.furnishingItems && property.furnishingItems.length > 0) ||
              (property.amenities && property.amenities.length > 0)) && (
              <section className="surface-architectural rounded-[16px] p-5 sm:p-6 space-y-5">
                {property.amenities && property.amenities.length > 0 && (
                  <div>
                    <h2 className="font-display text-[20px] sm:text-[22px] font-bold text-[#172033]">
                      Amenities
                    </h2>
                    <div className="mt-3 grid grid-cols-2 gap-2.5 text-[13px] text-[#64748B] sm:grid-cols-3">
                      {property.amenities.map((a) => (
                        <div key={a} className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0DAB9A]" aria-hidden="true" />
                          <span className="text-[#172033]">{a}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {property.furnishingItems && property.furnishingItems.length > 0 && (
                  <div className="border-t border-[#E8EAF0] pt-4">
                    <h3 className="text-[13px] font-bold text-[#172033]">
                      Included Furnishings ({property.furnishingStatus})
                    </h3>
                    <p className="mt-2 text-[13px] text-[#64748B]">
                      {property.furnishingItems.join(' · ')}
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Tenant Preferences & Property Rules */}
            <section className="surface-architectural rounded-[16px] p-5 sm:p-6">
              <h2 className="font-display text-[20px] sm:text-[22px] font-bold text-[#172033]">
                Tenant Preferences &amp; Rules
              </h2>
              <div className="mt-3 text-[13px] sm:text-[14px] text-[#64748B]">
                <p>
                  <span className="font-semibold text-[#172033]">Preferred Tenants:</span>{' '}
                  {property.tenantPreferences?.length
                    ? property.tenantPreferences.join(', ')
                    : 'Any Suitable Tenant'}
                </p>
                {property.minRentalPeriodMonths ? (
                  <p className="mt-1.5">
                    <span className="font-semibold text-[#172033]">Minimum Rental Period:</span>{' '}
                    {property.minRentalPeriodMonths} months
                  </p>
                ) : null}
                {property.rules && (
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#64748B]">
                    <span>Pets: {property.rules.petsAllowed ? 'Allowed' : 'Not preferred'}</span>
                    <span>·</span>
                    <span>Smoking: {property.rules.smokingAllowed ? 'Allowed' : 'Not allowed'}</span>
                    <span>·</span>
                    <span>
                      Non-veg cooking:{' '}
                      {property.rules.nonVegAllowed !== false ? 'Allowed' : 'Vegetarian preferred'}
                    </span>
                    {property.rules.noticePeriodDays ? (
                      <>
                        <span>·</span>
                        <span>Notice Period: {property.rules.noticePeriodDays} days</span>
                      </>
                    ) : null}
                  </div>
                )}
                {property.rules?.notes && (
                  <p className="mt-2 text-[12px] text-[#64748B]">{property.rules.notes}</p>
                )}
              </div>
            </section>

            {/* Multi-unit Inventory (if enabled) */}
            {property.multiUnitEnabled && units.length > 0 && (
              <section className="surface-architectural rounded-[16px] p-5 sm:p-6">
                <h2 className="font-display text-[20px] sm:text-[22px] font-bold text-[#172033]">
                  Available Units in This Property ({units.length})
                </h2>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[#E8EAF0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        <th className="py-2 pr-4">Unit</th>
                        <th className="py-2 pr-4">Floor</th>
                        <th className="py-2 pr-4">Type</th>
                        <th className="py-2 pr-4">Rent</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8EAF0]">
                      {units.map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 pr-4 font-semibold text-[#172033]">{u.unitNumber}</td>
                          <td className="py-2.5 pr-4 text-[#64748B]">{u.floorLabel}</td>
                          <td className="py-2.5 pr-4 text-[#64748B]">{u.unitType}</td>
                          <td className="py-2.5 pr-4 font-mono tabular-nums text-[#172033]">
                            {formatINR(u.monthlyRent)}
                          </td>
                          <td className="py-2.5 text-[12px] font-semibold capitalize text-[#097B6E]">
                            {u.availabilityStatus.replace('_', ' ')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Optional Video */}
            {(() => {
              const activeVideoUrl = isDisplayableMediaUrl(property.video?.url)
                ? property.video!.url
                : isDisplayableMediaUrl(property.videoUrl)
                ? property.videoUrl!
                : '';
              if (!activeVideoUrl) return null;
              return (
                <section className="surface-architectural rounded-[16px] p-5 sm:p-6">
                  <h2 className="font-display text-[20px] sm:text-[22px] font-bold text-[#172033]">
                    Property Video
                  </h2>
                  {videoError ? (
                    <div className="mt-3 flex h-48 items-center justify-center rounded-[14px] border border-[#E8EAF0] bg-[#F8FAFC] text-[13px] font-medium text-[#64748B]">
                      Property video unavailable
                    </div>
                  ) : (
                    <video
                      src={activeVideoUrl}
                      controls
                      preload="metadata"
                      onError={() => setVideoError(true)}
                      className="mt-3 w-full max-h-96 rounded-[14px] bg-[#172033]"
                    />
                  )}
                </section>
              );
            })()}

            {/* Location & Administrative Details */}
            <PropertyMapPanel property={property} />

            {/* Neighborhood Amenity Score Card */}
            <NeighborhoodScoreCard property={property} />

            {/* Safety Section */}
            <section className="rounded-[16px] border border-[#F58A35]/30 bg-[#FFF2E8] p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#F58A35]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-[16px] font-bold text-[#172033]">
                    Safety Before You Pay
                  </h2>
                  <ul className="mt-2 space-y-1.5 text-[12px] text-[#64748B]">
                    {SAFETY_GUIDELINES.map((g, i) => (
                      <li key={i}>• {g}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => {
                      setReportMsg(null);
                      setReportOpen(true);
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-rose-700 hover:text-rose-800 hover:underline"
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    Report suspicious or inaccurate listing
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Sidebar: Owner Info, Contact Actions & Enquiry Form */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="sticky top-24 space-y-6">
              {/* Owner Card */}
              <div className="surface-architectural overflow-hidden rounded-[16px]">
                <div className="border-b border-[#E8EAF0] bg-gradient-to-r from-[#F5F3FF] via-[#F0F6FF] to-[#FFFFFF] px-5 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#097B6E]">
                        {ownerPub?.ownerType || property.ownerType || 'Property Owner'}
                      </p>
                      <h2 className="mt-0.5 font-display text-[17px] font-bold text-[#172033]">
                        {ownerPub?.displayName || property.ownerName}
                      </h2>
                    </div>
                    {ownerPub?.identityVerified || property.propertyVerified ? (
                      <span className="inline-flex items-center gap-1 rounded-[8px] border border-[#0DAB9A]/30 bg-[#E6FAF7] px-2.5 py-0.5 text-[11px] font-semibold text-[#097B6E]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Verified
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="p-5">
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] font-medium text-[#64748B]">
                    {ownerPub?.phoneVerified && <span className="text-[#097B6E]">✓ Phone Verified</span>}
                    {ownerPub?.emailVerified && <span className="text-[#097B6E]">✓ Email Verified</span>}
                    {ownerPub?.identityVerified && <span className="text-[#097B6E]">✓ Identity Verified</span>}
                    {property.propertyVerified && <span className="text-[#097B6E]">✓ Property Verified</span>}
                    {!ownerPub?.phoneVerified &&
                      !ownerPub?.identityVerified &&
                      !property.propertyVerified && <span>Verification pending / basic account</span>}
                  </div>

                  {Boolean(ownerPub?.memberSince) && (
                    <p className="mt-2 text-[11px] text-[#64748B]">
                      Member since {formatTimestamp(ownerPub?.memberSince)}
                    </p>
                  )}

                  {!isRented && (
                    <div className="mt-4 space-y-2.5 border-t border-[#E8EAF0] pt-4">
                      {!contactRevealed ? (
                        <button
                          type="button"
                          onClick={handleRevealContact}
                          disabled={contactLoading}
                          className="btn-gradient-primary flex w-full items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-[13px] sm:text-[14px] font-semibold disabled:opacity-60"
                        >
                          <Phone className="h-4 w-4" aria-hidden="true" />
                          {contactLoading ? 'Checking contact options...' : 'Contact Owner'}
                        </button>
                      ) : (
                        <div className="space-y-2 rounded-[14px] border border-[#E8EAF0] bg-[#F8FAFC] p-3 text-[13px]">
                          {contactInfo?.showPhone && contactInfo.contactPhone ? (
                            <a
                              href={`tel:${contactInfo.contactPhone}`}
                              className="btn-gradient-primary flex w-full items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-[13px] font-semibold"
                            >
                              <Phone className="h-4 w-4" />
                              Call {contactInfo.contactPhone}
                            </a>
                          ) : (
                            <p className="text-[12px] text-[#64748B]">
                              Owner prefers enquiries via the form below rather than direct phone calls.
                            </p>
                          )}

                          {whatsappUrl && (
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#0DAB9A] px-4 py-2 text-[13px] font-bold text-white hover:brightness-105 transition-all"
                            >
                              <MessageCircle className="h-4 w-4" />
                              WhatsApp Owner
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Direct Enquiry Form */}
              {!isRented && (
                <div className="surface-architectural relative overflow-hidden rounded-[16px] p-5">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#F58A35]"
                  />
                  <h2 className="pt-1 font-display text-[17px] font-bold text-[#172033]">
                    Send Enquiry to Owner
                  </h2>
                  <p className="mt-1 text-[12px] text-[#64748B]">
                    No renter account needed. Your details go directly to this property owner.
                  </p>

                  <form onSubmit={handleEnquirySubmit} className="mt-4 space-y-3">
                    <div>
                      <label htmlFor="enq-name" className="block text-[12px] font-medium text-[#172033]">
                        Your Name *
                      </label>
                      <input
                        id="enq-name"
                        type="text"
                        required
                        value={enqName}
                        onChange={(e) => setEnqName(e.target.value)}
                        placeholder="Full name"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label htmlFor="enq-phone" className="block text-[12px] font-medium text-[#172033]">
                        Mobile Number *
                      </label>
                      <input
                        id="enq-phone"
                        type="tel"
                        required
                        value={enqPhone}
                        onChange={(e) => setEnqPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className={inputClass}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="enq-type" className="block text-[12px] font-medium text-[#172033]">
                          Tenant Type
                        </label>
                        <select
                          id="enq-type"
                          value={enqTenantType}
                          onChange={(e) => setEnqTenantType(e.target.value)}
                          className={inputClass}
                        >
                          <option value="Family">Family</option>
                          <option value="Bachelor">Bachelor</option>
                          <option value="Working Professional">Working Professional</option>
                          <option value="Student">Student</option>
                          <option value="Couple">Couple</option>
                          <option value="Business">Business</option>
                          <option value="Commercial">Commercial</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="enq-occ" className="block text-[12px] font-medium text-[#172033]">
                          Occupants
                        </label>
                        <input
                          id="enq-occ"
                          type="number"
                          min={1}
                          max={30}
                          value={enqOccupants}
                          onChange={(e) => setEnqOccupants(e.target.value)}
                          className={`${inputClass} tabular-nums`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="enq-move" className="block text-[12px] font-medium text-[#172033]">
                          Move-in Date
                        </label>
                        <input
                          id="enq-move"
                          type="date"
                          value={enqMoveIn}
                          onChange={(e) => setEnqMoveIn(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="enq-budget" className="block text-[12px] font-medium text-[#172033]">
                          Budget (₹)
                        </label>
                        <input
                          id="enq-budget"
                          type="number"
                          min={0}
                          value={enqBudget}
                          onChange={(e) => setEnqBudget(e.target.value)}
                          placeholder="Optional"
                          className={`${inputClass} tabular-nums`}
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="enq-msg" className="block text-[12px] font-medium text-[#172033]">
                        Message
                      </label>
                      <textarea
                        id="enq-msg"
                        rows={3}
                        value={enqMessage}
                        onChange={(e) => setEnqMessage(e.target.value)}
                        placeholder="Preferred visit time or questions..."
                        className={inputClass}
                      />
                    </div>

                    {enqStatus && (
                      <div
                        className={`rounded-[10px] border p-3 text-[12px] ${
                          enqStatus.type === 'ok'
                            ? 'border-[#0DAB9A]/30 bg-[#E6FAF7] text-[#097B6E]'
                            : 'border-rose-200 bg-rose-50 text-rose-700'
                        }`}
                      >
                        {enqStatus.msg}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={enqSubmitting}
                      className="btn-cta-orange w-full rounded-[12px] py-2.5 text-[13px] sm:text-[14px] disabled:opacity-60"
                    >
                      {enqSubmitting ? 'Sending...' : 'Send Enquiry'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section className="mt-12 border-t border-[#E8EAF0] pt-10">
            <h2 className="font-display text-[20px] sm:text-[23px] font-bold text-[#172033]">
              More Available Rentals in {property.districtName}
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3">
              {similar.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}

        {/* Full-Screen Photo Viewer */}
        {lightboxOpen && photos.length > 0 && (
          <div
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#172033]/92 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Property photo gallery"
          >
            <div className="flex w-full max-w-5xl items-center justify-between text-white pb-3">
              <span className="text-[13px] font-medium">
                {photos[activePhotoIdx]?.category} ({activePhotoIdx + 1} of {photos.length})
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close full-screen viewer"
                className="rounded-[10px] bg-white/15 p-2 hover:bg-white/25 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative flex max-h-[80vh] w-full max-w-5xl items-center justify-center">
              {(() => {
                const lbUrl = photos[activePhotoIdx]?.largeUrl || '';
                if (!lbUrl || failedUrls[lbUrl]) {
                  return (
                    <div className="flex h-72 w-full max-w-xl items-center justify-center rounded-[14px] bg-[#FFFFFF] text-[13px] font-medium text-[#64748B]">
                      Property image unavailable
                    </div>
                  );
                }
                return (
                  <img
                    src={lbUrl}
                    alt={photos[activePhotoIdx]?.category}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedUrls((prev) => ({ ...prev, [lbUrl]: true }))}
                    className="max-h-[80vh] w-auto rounded-[14px] object-contain"
                  />
                );
              })()}
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => setActivePhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                    className="absolute left-2 rounded-full border border-[#E8EAF0] bg-[#FFFFFF]/90 p-2.5 text-[#172033] shadow-md hover:bg-[#FFFFFF]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setActivePhotoIdx((i) => (i + 1) % photos.length)}
                    className="absolute right-2 rounded-full border border-[#E8EAF0] bg-[#FFFFFF]/90 p-2.5 text-[#172033] shadow-md hover:bg-[#FFFFFF]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Report Listing Modal */}
        {reportOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/50 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-title"
          >
            <div className="surface-architectural w-full max-w-md overflow-hidden rounded-[18px]">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#F58A35]" />
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <h3 id="report-title" className="font-display text-[17px] font-bold text-[#172033]">
                    Report Listing ({property.propertyCode})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="rounded-[10px] p-1.5 text-[#64748B] hover:bg-[#F5F3FF] hover:text-[#172033]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {reportMsg ? (
                  <div className="mt-4 space-y-4">
                    <p className="text-[13px] text-[#64748B]">{reportMsg}</p>
                    <button
                      type="button"
                      onClick={() => setReportOpen(false)}
                      className="btn-gradient-primary w-full rounded-[12px] py-2.5 text-[13px] font-semibold"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
                    <div>
                      <label htmlFor="rep-reason" className="block text-[12px] font-medium text-[#172033]">
                        Reason for Report
                      </label>
                      <select
                        id="rep-reason"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        className={inputClass}
                      >
                        {REPORT_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="rep-note" className="block text-[12px] font-medium text-[#172033]">
                        Details (optional)
                      </label>
                      <textarea
                        id="rep-note"
                        rows={3}
                        value={reportNote}
                        onChange={(e) => setReportNote(e.target.value)}
                        placeholder="Share specific details for our moderation team..."
                        className={inputClass}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReportOpen(false)}
                        className="rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] px-4 py-2 text-[13px] font-medium text-[#172033] hover:bg-[#F5F3FF]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={reportSubmitting}
                        className="rounded-[10px] bg-rose-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
