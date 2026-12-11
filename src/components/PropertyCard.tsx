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
        className: 'bg-[#0F766E] text-white',
        textClass: 'text-[#0F766E]',
        Icon: CheckCircle2,
      };
    case 'available_soon':
      return {
        label: 'Available Soon',
        className: 'bg-amber-600 text-white',
        textClass: 'text-amber-700',
        Icon: Clock,
      };
    case 'currently_rented':
      return {
        label: 'Currently Rented',
        className: 'bg-slate-800 text-white',
        textClass: 'text-slate-700',
        Icon: XCircle,
      };
    case 'under_review':
      return {
        label: 'Under Review',
        className: 'bg-[#0F3D6E] text-white',
        textClass: 'text-[#0F3D6E]',
        Icon: Clock,
      };
    default:
      return {
        label: 'Not Available',
        className: 'bg-slate-600 text-white',
        textClass: 'text-slate-600',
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
    <article className="surface-architectural surface-architectural-hover group flex flex-col overflow-hidden rounded-2xl">
      <Link
        to={`/property/${property.slug || property.id}`}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-[#EFEAE0]"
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
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#071E36]/75 via-[#071E36]/20 to-transparent" />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F6F3EC] to-[#E9E2D4] px-4 text-center text-slate-500">
            <Home className="h-8 w-8 text-[#0F3D6E]/45" aria-hidden="true" />
            <span className="mt-2 text-xs font-medium text-slate-600">
              {coverUrl && imgError ? 'Property image unavailable' : 'Photos not uploaded'}
            </span>
          </div>
        )}

        {/* Top Bar Overlay: Status Tag & Save/Share Actions */}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold tracking-wide shadow-sm ${avail.className}`}
          >
            <AvailIcon className="h-3 w-3" aria-hidden="true" />
            {avail.label}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSave}
              aria-label={isSaved ? 'Remove from saved properties' : 'Save property'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border shadow-sm transition-colors ${
                isSaved
                  ? 'border-[#EA580C] bg-[#EA580C] text-white'
                  : 'border-white/80 bg-white/95 text-slate-700 hover:bg-white hover:text-[#EA580C]'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share property link"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/80 bg-white/95 text-slate-700 shadow-sm hover:bg-white hover:text-[#0F3D6E] transition-colors"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Overlay: Property Code & Media count */}
        <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-[11px] font-medium text-white">
          <div className="flex items-center gap-3">
            {photoCount > 0 && coverUrl && !imgError && (
              <span className="inline-flex items-center gap-1 drop-shadow-xs">
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">{photoCount}</span>
              </span>
            )}
            {hasVideo && coverUrl && !imgError && (
              <span className="inline-flex items-center gap-1 drop-shadow-xs">
                <Video className="h-3.5 w-3.5" aria-hidden="true" />
                Video
              </span>
            )}
          </div>

          {copied ? (
            <span className="rounded bg-[#071E36]/90 px-2 py-0.5 text-[11px] font-semibold text-white">
              Link copied
            </span>
          ) : (
            <span className="font-mono text-[10px] tracking-wider text-white/85 drop-shadow-xs">
              {property.propertyCode}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {/* Rent & Verified Lead Row */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="font-mono text-xl font-extrabold text-[#071E36] tabular-nums">
            {formatINR(property.monthlyRent)}
            <span className="font-sans text-xs font-medium text-slate-500"> / month</span>
          </div>
          {isOwnerVerified && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified Owner
            </span>
          )}
        </div>

        <Link
          to={`/property/${property.slug || property.id}`}
          className="mt-2 font-display text-base font-bold text-slate-900 line-clamp-1 group-hover:text-[#0F3D6E] transition-colors"
        >
          {property.title}
        </Link>

        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 line-clamp-1">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" aria-hidden="true" />
          <span>{locationChain}</span>
        </p>

        {/* Clean Unboxed Specs Line */}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#EFEAE0] pt-3 text-xs text-slate-600">
          <span className="font-semibold text-slate-900">
            {property.bhkLabel || property.propertyType}
          </span>
          {typeof property.bathrooms === 'number' && property.bathrooms > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                |
              </span>
              <span>{property.bathrooms} Bath</span>
            </>
          )}
          {typeof property.areaSqFt === 'number' && property.areaSqFt > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                |
              </span>
              <span className="tabular-nums">
                {property.areaSqFt} {property.areaUnit || 'sq ft'}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-slate-300">
            |
          </span>
          <span>{property.furnishingStatus}</span>
        </div>

        <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
          Deposit {formatINR(property.securityDeposit)}
          {property.maintenanceCharge > 0 && (
            <>
              <span aria-hidden="true"> · </span>
              Maintenance {formatINR(property.maintenanceCharge)}
            </>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#EFEAE0] bg-[#FAF8F4] px-2.5 py-1.5 text-[11px] text-slate-700">
          <span className="truncate font-medium">
            {neighborhoodScore.tierLabel}
          </span>
          <span className="shrink-0 font-mono font-bold text-[#0F766E] tabular-nums">
            Score {neighborhoodScore.overallScore}/100
          </span>
        </div>

        <div className="mt-auto pt-4 mt-3.5 flex items-center justify-between gap-2 border-t border-[#EFEAE0] text-xs">
          <span className="font-medium text-slate-600 truncate">
            {property.tenantPreferences?.length
              ? `${property.tenantPreferences.slice(0, 2).join(', ')}`
              : 'Direct Owner Listing'}
          </span>
          <Link
            to={`/property/${property.slug || property.id}`}
            className="font-semibold text-[#0F3D6E] group-hover:text-[#EA580C] transition-colors whitespace-nowrap shrink-0"
          >
            View Property &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
};
