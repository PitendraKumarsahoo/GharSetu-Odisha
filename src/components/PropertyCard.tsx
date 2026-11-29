import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  Share2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { PropertyListing } from '../types/marketplace';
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
        label: 'AVAILABLE',
        className: 'bg-emerald-700 text-white',
        Icon: CheckCircle2,
      };
    case 'available_soon':
      return {
        label: 'AVAILABLE SOON',
        className: 'bg-amber-600 text-white',
        Icon: Clock,
      };
    case 'currently_rented':
      return {
        label: 'CURRENTLY RENTED',
        className: 'bg-slate-800 text-white',
        Icon: XCircle,
      };
    case 'under_review':
      return {
        label: 'UNDER REVIEW',
        className: 'bg-blue-700 text-white',
        Icon: Clock,
      };
    default:
      return {
        label: 'NOT AVAILABLE',
        className: 'bg-slate-600 text-white',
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

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <Link to={`/property/${property.slug || property.id}`} className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {coverUrl && !imgError ? (
          <>
            {!imgLoaded && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-100 text-xs font-medium text-slate-500">
                Loading image...
              </div>
            )}
            <img
              src={coverUrl}
              alt={`${property.title} in ${property.locality}, ${property.districtName}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 px-4 text-center text-slate-500">
            <Home className="h-8 w-8 text-slate-400" aria-hidden="true" />
            <span className="mt-2 text-xs font-medium">
              {coverUrl && imgError ? 'Property image unavailable' : 'Photos not uploaded'}
            </span>
          </div>
        )}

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
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border shadow-sm transition-colors ${
                isSaved
                  ? 'border-[#0F3D6E] bg-[#0F3D6E] text-white'
                  : 'border-white/70 bg-white/95 text-slate-700 hover:bg-white'
              }`}
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share property link"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/70 bg-white/95 text-slate-700 shadow-sm hover:bg-white transition-colors"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {copied && (
          <div className="absolute bottom-3 right-3 rounded-md bg-slate-900/90 px-2.5 py-1 text-xs font-medium text-white">
            Link copied
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Clean unboxed metadata row */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-medium text-[#0F3D6E] truncate">
            {property.propertyType}
            {property.bhkLabel ? ` · ${property.bhkLabel}` : ''}
          </span>
          {isOwnerVerified && (
            <span className="inline-flex items-center gap-1 font-medium text-[#0D9488] shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified
            </span>
          )}
        </div>

        <Link
          to={`/property/${property.slug || property.id}`}
          className="mt-1.5 font-display text-base font-semibold text-slate-900 line-clamp-1 hover:text-[#0F3D6E]"
        >
          {property.title}
        </Link>

        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 line-clamp-1">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{locationChain}</span>
        </p>

        {/* Pricing Block */}
        <div className="mt-3.5 border-t border-slate-100 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
              {formatINR(property.monthlyRent)}
              <span className="font-sans text-xs font-normal text-slate-500"> / month</span>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              Deposit {formatINR(property.securityDeposit)}
            </span>
          </div>
          {property.maintenanceCharge > 0 && (
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Maintenance {formatINR(property.maintenanceCharge)} · Est. monthly{' '}
              <span className="font-medium text-slate-700">
                {formatINR(property.estimatedMonthlyCost)}
              </span>
            </p>
          )}
        </div>

        {/* Clean specifications line */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          {typeof property.bedrooms === 'number' && property.bedrooms > 0 && (
            <>
              <span>{property.bedrooms} Bed</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {typeof property.bathrooms === 'number' && property.bathrooms > 0 && (
            <>
              <span>{property.bathrooms} Bath</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {typeof property.areaSqFt === 'number' && property.areaSqFt > 0 && (
            <>
              <span className="tabular-nums">
                {property.areaSqFt} {property.areaUnit || 'sq ft'}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{property.furnishingStatus}</span>
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-slate-100 text-xs">
          <span className="text-slate-500 truncate">
            {property.tenantPreferences?.length
              ? `For: ${property.tenantPreferences.slice(0, 2).join(', ')}`
              : 'Direct Owner Listing'}
          </span>
          <Link
            to={`/property/${property.slug || property.id}`}
            className="font-semibold text-[#0F3D6E] hover:underline whitespace-nowrap shrink-0"
          >
            View Details &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
};
