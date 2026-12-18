import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  Clock,
  Heart,
  Home,
  MapPin,
  Share2,
  ShieldCheck,
  Video,
  XCircle,
} from 'lucide-react';
import { PropertyListing } from '../types/marketplace';
import { computeOdishaNeighborhoodScore } from '../data/odishaNeighborhoodData';
import { formatINR, isDisplayableMediaUrl } from '../lib/marketplaceService';
import { getSavedPropertyIds, toggleSavedPropertyId } from '../lib/localPreferences';

interface PropertyCardProps {
  property: PropertyListing;
  onShareClick?: (property: PropertyListing) => void;
}

export function getAvailabilityDisplay(status: PropertyListing['availabilityStatus']) {
  switch (status) {
    case 'available':
      return {
        label: 'Available',
        className: 'bg-[#0DAB9A] text-white',
        textClass: 'text-[#0DAB9A]',
        Icon: CheckCircle2,
      };
    case 'available_soon':
      return {
        label: 'Available Soon',
        className: 'bg-[#F58A35] text-white',
        textClass: 'text-[#E26713]',
        Icon: Clock,
      };
    case 'currently_rented':
      return {
        label: 'Currently Rented',
        className: 'bg-[#E2E8F0] text-[#172033] border border-[#CBD5E1]',
        textClass: 'text-[#64748B]',
        Icon: XCircle,
      };
    case 'under_review':
      return {
        label: 'Under Review',
        className: 'bg-[#5146E5] text-white',
        textClass: 'text-[#5146E5]',
        Icon: Clock,
      };
    default:
      return {
        label: 'Not Available',
        className: 'bg-[#F1F5F9] text-[#64748B] border border-[#E8EAF0]',
        textClass: 'text-[#64748B]',
        Icon: XCircle,
      };
  }
}

export const PropertyCard: React.FC<PropertyCardProps> = ({ property, onShareClick }) => {
  const [savedIds, setSavedIds] = useState<string[]>(() => getSavedPropertyIds());
  const [copied, setCopied] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const rawCover =
    property.coverPhotoThumb ||
    property.images?.find((i) => i.isCover)?.url ||
    property.images?.[0]?.url;
  const coverUrl = isDisplayableMediaUrl(rawCover) ? rawCover : '';
  const hasVideo = Boolean(
    isDisplayableMediaUrl(property.video?.url) || isDisplayableMediaUrl(property.videoUrl)
  );
  const photoCount = property.photoCount || (Array.isArray(property.images) ? property.images.length : 0);

  const isSaved = savedIds.includes(property.id);
  const avail = getAvailabilityDisplay(property.availabilityStatus);
  const AvailIcon = avail.Icon;

  const isOwnerVerified =
    property.propertyVerified ||
    (property.ownerBadges || []).some((b) =>
      ['Identity Verified', 'Property Verified'].includes(b)
    );

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSavedIds(toggleSavedPropertyId(property.id));
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/property/${property.slug || property.id}`;
    if (onShareClick) onShareClick(property);
    if (navigator.share) {
      try {
        await navigator.share({
          title: property.title,
          text: `${property.title} in ${property.locality}, ${property.districtName} — ${formatINR(
            property.monthlyRent
          )}/month`,
          url,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const locationChain = [
    property.locality,
    property.ulbName || property.blockName,
    property.districtName,
  ]
    .filter(Boolean)
    .join(', ');

  const neighborhoodScore = computeOdishaNeighborhoodScore(property);

  return (
    <article className="surface-architectural surface-architectural-hover group flex flex-col overflow-hidden rounded-[16px] bg-white">
      <Link
        to={`/property/${property.slug || property.id}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-[#F0F6FF]"
      >
        {coverUrl && !imgError ? (
          <>
            {!imgLoaded && (
              <div className="absolute inset-0 skeleton-shimmer" aria-hidden="true" />
            )}
            <img
              src={coverUrl}
              alt={`${property.title} in ${property.locality}, ${property.districtName}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#172033]/55 via-[#172033]/15 to-transparent" />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F5F3FF] to-[#F0F6FF] px-4 text-center text-[#64748B]">
            <Home className="h-8 w-8 text-[#5146E5]/55" aria-hidden="true" />
            <span className="mt-2 text-[12px] font-medium text-[#64748B]">
              {coverUrl && imgError ? 'Property image unavailable' : 'Photos not uploaded'}
            </span>
          </div>
        )}

        {/* Top Bar Overlay: Status Tag & Save/Share Actions */}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold tracking-wide shadow-sm ${avail.className}`}
          >
            <AvailIcon className="h-3 w-3" aria-hidden="true" />
            {avail.label}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSave}
              aria-label={isSaved ? 'Remove from saved properties' : 'Save property'}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shadow-sm backdrop-blur-md transition-colors ${
                isSaved
                  ? 'border-[#F58A35] bg-[#F58A35] text-white'
                  : 'border-[#E8EAF0] bg-white/92 text-[#172033] hover:bg-white hover:text-[#F58A35]'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share property link"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E8EAF0] bg-white/92 text-[#172033] shadow-sm backdrop-blur-md hover:bg-white hover:text-[#5146E5] transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Overlay: Property Code & Media count */}
        <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-[11px] font-semibold text-white">
          <div className="flex items-center gap-3">
            {photoCount > 0 && coverUrl && !imgError && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#172033]/65 px-2 py-0.5 backdrop-blur-xs">
                <Camera className="h-3 w-3 text-[#0DAB9A]" aria-hidden="true" />
                <span className="tabular-nums">{photoCount}</span>
              </span>
            )}
            {hasVideo && coverUrl && !imgError && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#172033]/65 px-2 py-0.5 backdrop-blur-xs">
                <Video className="h-3 w-3 text-[#8B5CF6]" aria-hidden="true" />
                Video
              </span>
            )}
          </div>

          {copied ? (
            <span className="rounded-md bg-[#0DAB9A] px-2 py-0.5 text-[11px] font-bold text-white shadow-xs">
              Link copied
            </span>
          ) : (
            <span className="rounded-md bg-[#172033]/65 px-2 py-0.5 font-mono text-[10px] tracking-wider text-white/95 backdrop-blur-xs">
              {property.propertyCode}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4.5">
        {/* Rent & Verified Lead Row */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="font-mono text-[19px] font-extrabold text-[#172033] tabular-nums">
            {formatINR(property.monthlyRent)}
            <span className="font-sans text-[12px] font-medium text-[#64748B]"> / month</span>
          </div>
          {isOwnerVerified && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0DAB9A] shrink-0">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0DAB9A]" aria-hidden="true" />
              Verified Owner
            </span>
          )}
        </div>

        <Link
          to={`/property/${property.slug || property.id}`}
          className="mt-1.5 font-display text-[15px] sm:text-[16px] font-bold text-[#172033] line-clamp-1 group-hover:text-[#5146E5] transition-colors"
        >
          {property.title}
        </Link>

        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-[#64748B] line-clamp-1">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0DAB9A]" aria-hidden="true" />
          <span>{locationChain}</span>
        </p>

        {/* Clean Unboxed Specs Line */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#E8EAF0] pt-2.5 text-[12px] text-[#64748B]">
          <span className="font-semibold text-[#172033]">
            {property.bhkLabel || property.propertyType}
          </span>
          {typeof property.bathrooms === 'number' && property.bathrooms > 0 && (
            <>
              <span aria-hidden="true" className="text-[#CBD5E1]">
                ·
              </span>
              <span>{property.bathrooms} Bath</span>
            </>
          )}
          {typeof property.areaSqFt === 'number' && property.areaSqFt > 0 && (
            <>
              <span aria-hidden="true" className="text-[#CBD5E1]">
                ·
              </span>
              <span className="tabular-nums">
                {property.areaSqFt} {property.areaUnit || 'sq ft'}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-[#CBD5E1]">
            ·
          </span>
          <span>{property.furnishingStatus}</span>
        </div>

        <div className="mt-1.5 text-[12px] text-[#64748B] tabular-nums">
          Deposit {formatINR(property.securityDeposit)}
          {property.maintenanceCharge > 0 && (
            <>
              <span aria-hidden="true"> · </span>
              Maintenance {formatINR(property.maintenanceCharge)}
            </>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[10px] border border-[#E8EAF0] bg-[#F5F3FF]/70 px-2.5 py-1.5 text-[11px] text-[#172033]">
          <span className="truncate font-medium text-[#64748B]">
            {neighborhoodScore.tierLabel}
          </span>
          <span className="shrink-0 font-mono font-bold text-[#5146E5] tabular-nums">
            Score {neighborhoodScore.overallScore}/100
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#E8EAF0] pt-3.5 mt-3 text-[12px]">
          <span className="font-medium text-[#64748B] truncate">
            {property.tenantPreferences?.length
              ? `${property.tenantPreferences.slice(0, 2).join(', ')}`
              : 'Direct Owner Listing'}
          </span>
          <Link
            to={`/property/${property.slug || property.id}`}
            className="font-bold text-[#5146E5] group-hover:text-[#F58A35] transition-colors whitespace-nowrap shrink-0"
          >
            View Property &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
};
