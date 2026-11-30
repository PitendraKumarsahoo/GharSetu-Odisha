import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Shield } from 'lucide-react';
import { PropertyListing } from '../types/marketplace';

interface PropertyMapPanelProps {
  property: PropertyListing;
}

export const PropertyMapPanel: React.FC<PropertyMapPanelProps> = ({ property }) => {
  const showFullAddress =
    Boolean(property.address) && property.locationPrivacy !== 'exact_after_contact';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Location & Administrative Area
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            {[
              property.locality,
              property.ulbName || property.blockName,
              property.districtName,
              'Odisha',
            ]
              .filter(Boolean)
              .join(', ')}
            {property.pincode ? ` — ${property.pincode}` : ''}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488]">
          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
          {property.locationPrivacy === 'exact_after_contact'
            ? 'Exact location shared after owner contact'
            : 'Verified Odisha administrative location'}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-slate-500">State</dt>
          <dd className="mt-0.5 font-medium text-slate-900">Odisha</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">District</dt>
          <dd className="mt-0.5 font-medium text-slate-900">
            <Link
              to={`/odisha/${property.districtSlug}`}
              className="text-[#0F3D6E] hover:underline"
            >
              {property.districtName}
            </Link>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Block / Municipality / ULB</dt>
          <dd className="mt-0.5 font-medium text-slate-900">
            {property.blockSlug ? (
              <Link
                to={`/odisha/${property.districtSlug}/${property.blockSlug}`}
                className="text-[#0F3D6E] hover:underline"
              >
                {property.ulbName || `${property.blockName} Block`}
              </Link>
            ) : (
              property.ulbName || property.blockName || '—'
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">PIN Code</dt>
          <dd className="mt-0.5 font-mono font-medium text-slate-900 tabular-nums">
            {property.pincode || '—'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Locality / Village / Town</dt>
          <dd className="mt-0.5 font-medium text-slate-900">{property.locality}</dd>
        </div>
        {property.subdivision && (
          <div>
            <dt className="text-xs text-slate-500">Subdivision</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{property.subdivision}</dd>
          </div>
        )}
        {property.tahasil && (
          <div>
            <dt className="text-xs text-slate-500">Tahasil</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{property.tahasil}</dd>
          </div>
        )}
        {typeof property.approxLat === 'number' && typeof property.approxLng === 'number' && (
          <div>
            <dt className="text-xs text-slate-500">Coordinates (Approx.)</dt>
            <dd className="mt-0.5 font-mono text-xs font-medium text-slate-700 tabular-nums">
              {property.approxLat.toFixed(4)}, {property.approxLng.toFixed(4)}
            </dd>
          </div>
        )}
      </dl>

      {showFullAddress && (
        <p className="mt-3 text-sm text-slate-600">
          <span className="font-medium text-slate-800">Full Address:</span> {property.address}
        </p>
      )}

      {!showFullAddress && property.address && (
        <p className="mt-3 text-xs text-slate-500">
          House / plot address is hidden for owner privacy and shared once you contact the owner.
        </p>
      )}

      {property.landmark && (
        <p className="mt-2 text-sm text-slate-600">
          <span className="font-medium text-slate-800">Nearby Landmark:</span> {property.landmark}
        </p>
      )}

      <div className="mt-4 flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D6E]" aria-hidden="true" />
          <div>
            <p className="font-medium text-slate-800">
              Administrative Area: {property.districtName}
              {property.blockName ? ` · ${property.blockName} Block` : ''}
              {property.ulbName ? ` · ${property.ulbName}` : ''}
            </p>
            <p className="mt-1 leading-relaxed">
              Contact the property owner directly to get directions and schedule a daytime visit.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to={`/odisha/${property.districtSlug}`}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
          >
            More in {property.districtName}
          </Link>
          {property.blockSlug && (
            <Link
              to={`/odisha/${property.districtSlug}/${property.blockSlug}`}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
            >
              More in {property.blockName}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};
