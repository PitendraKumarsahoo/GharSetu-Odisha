import React, { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { MapPin, Shield } from 'lucide-react';
import { getOdishaDistrictGeoPolygons } from '../lib/odishaMapGeometry';
import { PropertyListing } from '../types/marketplace';
import 'leaflet/dist/leaflet.css';

interface PropertyMapPanelProps {
  property: PropertyListing;
}

const ESRI_TOPO_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';

const TRANSPARENT_TILE_FALLBACK =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export const PropertyMapPanel: React.FC<PropertyMapPanelProps> = ({ property }) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const showFullAddress =
    Boolean(property.address) && property.locationPrivacy !== 'exact_after_contact';

  const districtGeo = useMemo(() => {
    const polys = getOdishaDistrictGeoPolygons();
    return polys.find((p) => p.district.slug === property.districtSlug) || null;
  }, [property.districtSlug]);

  const hasApproxCoords =
    typeof property.approxLat === 'number' &&
    typeof property.approxLng === 'number' &&
    Number.isFinite(property.approxLat) &&
    Number.isFinite(property.approxLng);

  const mapCenter: [number, number] = useMemo(() => {
    if (
      typeof property.approxLat === 'number' &&
      typeof property.approxLng === 'number' &&
      Number.isFinite(property.approxLat) &&
      Number.isFinite(property.approxLng)
    ) {
      return [property.approxLat, property.approxLng];
    }
    if (districtGeo) return districtGeo.center;
    return [20.2961, 85.8245];
  }, [property.approxLat, property.approxLng, districtGeo]);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: mapCenter,
      zoom: hasApproxCoords ? 13 : 9,
      scrollWheelZoom: false,
      attributionControl: false,
    });

    L.tileLayer(ESRI_TOPO_URL, {
      maxZoom: 18,
      errorTileUrl: TRANSPARENT_TILE_FALLBACK,
    }).addTo(map);

    if (districtGeo) {
      L.polygon(districtGeo.latLngs, {
        color: '#0F3D6E',
        weight: 2,
        fillColor: '#0D9488',
        fillOpacity: 0.12,
      }).addTo(map);
    }

    L.circle(mapCenter, {
      radius: hasApproxCoords ? 900 : 8000,
      color: '#EA580C',
      weight: 2,
      fillColor: '#EA580C',
      fillOpacity: 0.22,
    }).addTo(map);

    return () => {
      map.remove();
    };
  }, [mapCenter, hasApproxCoords, districtGeo]);

  return (
    <section className="surface-architectural overflow-hidden rounded-2xl">
      <div className="border-b border-[#EFEAE0] bg-[#FAF8F4] px-5 py-4 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Location &amp; Administrative Area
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
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
            <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {property.locationPrivacy === 'exact_after_contact'
              ? 'Exact location shared after owner contact'
              : 'Verified Odisha administrative location'}
          </span>
        </div>
      </div>

      {/* Zero-API-Key Realistic Esri Map Preview */}
      <div className="relative h-[220px] w-full border-b border-[#EFEAE0] bg-[#DCE8F0]">
        <div ref={mapContainerRef} className="h-full w-full z-0" />

        <div className="pointer-events-none absolute bottom-2.5 left-3 z-[450] rounded-lg border border-white/60 bg-[#071E36]/90 px-3 py-1.5 text-[11px] font-medium text-white shadow-sm backdrop-blur-xs">
          {hasApproxCoords
            ? `Approximate vicinity near ${property.locality}, ${property.districtName}`
            : `${property.districtName} District administrative zone`}
        </div>
      </div>

      <div className="p-5 sm:p-6">
        <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500">State</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">Odisha</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">District</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              <Link
                to={`/odisha/${property.districtSlug}`}
                className="text-[#0F3D6E] hover:text-[#EA580C] hover:underline"
              >
                {property.districtName}
              </Link>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Block / Municipality / ULB</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">
              {property.blockSlug ? (
                <Link
                  to={`/odisha/${property.districtSlug}/${property.blockSlug}`}
                  className="text-[#0F3D6E] hover:text-[#EA580C] hover:underline"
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
            <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums">
              {property.pincode || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Locality / Village / Town</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{property.locality}</dd>
          </div>
          {property.subdivision && (
            <div>
              <dt className="text-xs text-slate-500">Subdivision</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{property.subdivision}</dd>
            </div>
          )}
          {property.tahasil && (
            <div>
              <dt className="text-xs text-slate-500">Tahasil</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{property.tahasil}</dd>
            </div>
          )}
          {hasApproxCoords && (
            <div>
              <dt className="text-xs text-slate-500">Coordinates (Approx.)</dt>
              <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {property.approxLat!.toFixed(4)}, {property.approxLng!.toFixed(4)}
              </dd>
            </div>
          )}
        </dl>

        {showFullAddress && (
          <p className="mt-4 text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Full Address:</span> {property.address}
          </p>
        )}

        {!showFullAddress && property.address && (
          <p className="mt-4 text-xs text-slate-500">
            House / plot address is hidden for owner privacy and shared once you contact the owner.
          </p>
        )}

        {property.landmark && (
          <p className="mt-2 text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Nearby Landmark:</span>{' '}
            {property.landmark}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#E5DFD3] bg-[#F6F3EC] p-4 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D6E]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900">
                Administrative Area: {property.districtName}
                {property.blockName ? ` · ${property.blockName} Block` : ''}
                {property.ulbName ? ` · ${property.ulbName}` : ''}
              </p>
              <p className="mt-1 leading-relaxed text-slate-600">
                Contact the property owner directly to get exact directions and schedule a daytime
                visit.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              to={`/odisha/${property.districtSlug}`}
              className="rounded-lg border border-[#D8D0C1] bg-white px-3 py-1.5 font-semibold text-[#0F3D6E] hover:border-[#0F3D6E] transition-colors"
            >
              More in {property.districtName}
            </Link>
            {property.blockSlug && (
              <Link
                to={`/odisha/${property.districtSlug}/${property.blockSlug}`}
                className="rounded-lg border border-[#D8D0C1] bg-white px-3 py-1.5 font-semibold text-[#0F3D6E] hover:border-[#0F3D6E] transition-colors"
              >
                More in {property.blockName}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
