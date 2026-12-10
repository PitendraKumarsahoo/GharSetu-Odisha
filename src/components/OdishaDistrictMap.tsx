import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { IndianRupee, Layers, Minus, Plus, RotateCcw } from 'lucide-react';
import { OdishaDistrict } from '../data/odishaGeography';
import { formatINR } from '../lib/marketplaceService';
import {
  DistrictGeoPolygon,
  getOdishaDistrictGeoPolygons,
  ODISHA_GEO_BOUNDS,
  ODISHA_STATE_LATLNGS,
} from '../lib/odishaMapGeometry';

export type DistrictMapMode = 'count' | 'rent';

interface OdishaDistrictMapProps {
  countsByDistrict: Record<string, number>;
  avgRentByDistrict?: Record<string, number>;
  selectedDistrictSlug?: string;
  filteredByMap?: boolean;
  onSelectDistrict?: (district: OdishaDistrict) => void;
  onResetZoom?: () => void;
  navigateOnSelect?: boolean;
}

const MAJOR_LABELS = new Set([
  'khordha',
  'cuttack',
  'puri',
  'ganjam',
  'sundargarh',
  'sambalpur',
  'balasore',
  'koraput',
  'mayurbhanj',
  'kalahandi',
  'angul',
  'malkangiri',
  'keonjhar',
  'balangir',
]);

const DISTRICT_ATLAS_COLORS: Record<string, { fill: string; hover: string }> = {
  sundargarh: { fill: '#FED7AA', hover: '#FDBA74' },
  jharsuguda: { fill: '#BFDBFE', hover: '#93C5FD' },
  sambalpur: { fill: '#D9F99D', hover: '#BEF264' },
  bargarh: { fill: '#FDE68A', hover: '#FCD34D' },
  deogarh: { fill: '#DDD6FE', hover: '#C4B5FD' },
  keonjhar: { fill: '#A7F3D0', hover: '#6EE7B7' },
  mayurbhanj: { fill: '#FDE68A', hover: '#FCD34D' },
  balasore: { fill: '#BFDBFE', hover: '#93C5FD' },
  bhadrak: { fill: '#FED7AA', hover: '#FDBA74' },
  jajpur: { fill: '#DDD6FE', hover: '#C4B5FD' },
  dhenkanal: { fill: '#BFDBFE', hover: '#93C5FD' },
  angul: { fill: '#FED7AA', hover: '#FDBA74' },
  kendrapara: { fill: '#D9F99D', hover: '#BEF264' },
  jagatsinghpur: { fill: '#FDE68A', hover: '#FCD34D' },
  cuttack: { fill: '#A7F3D0', hover: '#6EE7B7' },
  khordha: { fill: '#FED7AA', hover: '#FDBA74' },
  puri: { fill: '#BFDBFE', hover: '#93C5FD' },
  nayagarh: { fill: '#DDD6FE', hover: '#C4B5FD' },
  subarnapur: { fill: '#FED7AA', hover: '#FDBA74' },
  boudh: { fill: '#D9F99D', hover: '#BEF264' },
  balangir: { fill: '#BFDBFE', hover: '#93C5FD' },
  nuapada: { fill: '#D9F99D', hover: '#BEF264' },
  kalahandi: { fill: '#FDE68A', hover: '#FCD34D' },
  kandhamal: { fill: '#A7F3D0', hover: '#6EE7B7' },
  ganjam: { fill: '#FDE68A', hover: '#FCD34D' },
  gajapati: { fill: '#BFDBFE', hover: '#93C5FD' },
  rayagada: { fill: '#DDD6FE', hover: '#C4B5FD' },
  nabarangpur: { fill: '#FED7AA', hover: '#FDBA74' },
  koraput: { fill: '#A7F3D0', hover: '#6EE7B7' },
  malkangiri: { fill: '#FDE68A', hover: '#FCD34D' },
};

const RENT_HEATMAP_TIERS: Array<{
  label: string;
  maxRent: number;
  fill: string;
  hover: string;
  darkText: boolean;
}> = [
  { label: '≤₹6k', maxRent: 6000, fill: '#FEF9C3', hover: '#FEF08A', darkText: true },
  { label: '₹6k–10k', maxRent: 10000, fill: '#FDE68A', hover: '#FCD34D', darkText: true },
  { label: '₹10k–16k', maxRent: 16000, fill: '#FDBA74', hover: '#FB923C', darkText: true },
  { label: '₹16k–25k', maxRent: 25000, fill: '#F97316', hover: '#EA580C', darkText: false },
  { label: '₹25k+', maxRent: Infinity, fill: '#C2410C', hover: '#9A3412', darkText: false },
];

function getRentHeatmapStyle(avgRent?: number): {
  fill: string;
  hover: string;
  darkText: boolean;
} {
  if (!avgRent || avgRent <= 0) {
    return { fill: '#F1F5F9', hover: '#E2E8F0', darkText: true };
  }
  const tier =
    RENT_HEATMAP_TIERS.find((t) => avgRent <= t.maxRent) ||
    RENT_HEATMAP_TIERS[RENT_HEATMAP_TIERS.length - 1];
  return { fill: tier.fill, hover: tier.hover, darkText: tier.darkText };
}

function formatCompactRent(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) {
    const k = amount / 1000;
    return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return formatINR(amount);
}

const CHILIKA_LAKE_LATLNGS: [number, number][] = [
  [19.86, 85.47],
  [19.79, 85.56],
  [19.65, 85.39],
  [19.57, 85.2],
  [19.64, 85.13],
  [19.77, 85.26],
];

const TRANSPARENT_TILE_FALLBACK =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export const OdishaDistrictMap: React.FC<OdishaDistrictMapProps> = ({
  countsByDistrict,
  avgRentByDistrict = {},
  selectedDistrictSlug,
  filteredByMap,
  onSelectDistrict,
  onResetZoom,
  navigateOnSelect = false,
}) => {
  const navigate = useNavigate();
  const geoPolygons = useMemo(() => getOdishaDistrictGeoPolygons(), []);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const polygonLayersRef = useRef<Record<string, L.Polygon>>({});
  const markerLayersRef = useRef<Record<string, L.CircleMarker>>({});
  const haloLayersRef = useRef<Record<string, L.CircleMarker>>({});
  const labelLayersRef = useRef<Record<string, L.Marker>>({});
  const baseZoomRef = useRef<number>(7);
  const prevFilteredRef = useRef<boolean | undefined>(filteredByMap);

  const [mapMode, setMapMode] = useState<DistrictMapMode>('count');
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [internalSelected, setInternalSelected] = useState<string>('khordha');
  const [isZoomedIntoDistrict, setIsZoomedIntoDistrict] = useState<boolean>(false);
  const [currentZoom, setCurrentZoom] = useState<number>(7);

  const activeSlug = selectedDistrictSlug ?? internalSelected;
  const displaySlug = hoveredSlug || activeSlug;
  const displayGeo =
    geoPolygons.find((g) => g.district.slug === displaySlug) || geoPolygons[0];
  const displayCount = displayGeo ? countsByDistrict[displayGeo.district.slug] || 0 : 0;
  const displayAvgRent = displayGeo ? avgRentByDistrict[displayGeo.district.slug] || 0 : 0;

  const onSelectRef = useRef(onSelectDistrict);
  onSelectRef.current = onSelectDistrict;
  const navigateOnSelectRef = useRef(navigateOnSelect);
  navigateOnSelectRef.current = navigateOnSelect;

  const prefersReducedMotion = useCallback(() => {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }, []);

  const focusDistrictBounds = useCallback(
    (geo: DistrictGeoPolygon) => {
      const map = mapRef.current;
      const poly = polygonLayersRef.current[geo.district.slug];
      if (!map) return;

      const targetBounds = poly ? poly.getBounds() : L.latLngBounds(geo.bounds);
      if (prefersReducedMotion()) {
        map.fitBounds(targetBounds, {
          padding: [34, 34],
          maxZoom: 9,
          animate: false,
        });
      } else {
        map.flyToBounds(targetBounds, {
          padding: [34, 34],
          maxZoom: 9,
          duration: 0.72,
          easeLinearity: 0.25,
        });
      }
      setIsZoomedIntoDistrict(true);
    },
    [prefersReducedMotion]
  );

  // Initialize Leaflet Map & Layers once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const odishaBounds = L.latLngBounds(ODISHA_GEO_BOUNDS);
    const maxPanBounds = odishaBounds.pad(0.28);

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
      maxBounds: maxPanBounds,
      maxBoundsViscosity: 0.85,
      minZoom: 6.2,
      maxZoom: 10.5,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
    });

    map.fitBounds(odishaBounds, { padding: [14, 14], animate: false });
    const initialZoom = map.getZoom();
    baseZoomRef.current = initialZoom;
    setCurrentZoom(initialZoom);

    // Subtle real map tile layer underneath with silent offline fallback
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      opacity: 0.48,
      errorTileUrl: TRANSPARENT_TILE_FALLBACK,
    }).addTo(map);

    // Outer Odisha perimeter border
    L.polygon(ODISHA_STATE_LATLNGS, {
      color: '#1E293B',
      weight: 2.5,
      fillColor: '#CBD5E1',
      fillOpacity: 0.2,
      interactive: false,
    }).addTo(map);

    // Create 30 interactive district polygons
    geoPolygons.forEach((geo) => {
      const slug = geo.district.slug;
      const palette = DISTRICT_ATLAS_COLORS[slug] || {
        fill: '#E2E8F0',
        hover: '#CBD5E1',
      };

      const poly = L.polygon(geo.latLngs, {
        color: '#475569',
        weight: 1.1,
        fillColor: palette.fill,
        fillOpacity: 0.9,
        lineJoin: 'round',
      }).addTo(map);

      poly.on('mouseover', () => {
        setHoveredSlug(slug);
        poly.bringToFront();
        haloLayersRef.current[slug]?.bringToFront();
        markerLayersRef.current[slug]?.bringToFront();
        labelLayersRef.current[slug]?.setZIndexOffset(500);
      });

      poly.on('mouseout', () => {
        setHoveredSlug((prev) => (prev === slug ? null : prev));
        labelLayersRef.current[slug]?.setZIndexOffset(0);
      });

      poly.on('click', () => {
        setInternalSelected(slug);
        focusDistrictBounds(geo);
        if (onSelectRef.current) {
          onSelectRef.current(geo.district);
        }
        if (navigateOnSelectRef.current || !onSelectRef.current) {
          navigate(`/odisha/${slug}`);
        }
      });

      polygonLayersRef.current[slug] = poly;

      // Subtle active-listing halo
      const halo = L.circleMarker([geo.district.lat, geo.district.lng], {
        radius: 9,
        stroke: false,
        fillColor: '#EA580C',
        fillOpacity: 0,
        interactive: false,
      }).addTo(map);
      haloLayersRef.current[slug] = halo;

      // District pin
      const marker = L.circleMarker([geo.district.lat, geo.district.lng], {
        radius: 3.5,
        color: '#FFFFFF',
        weight: 1.2,
        fillColor: '#1E293B',
        fillOpacity: 1,
        interactive: false,
      }).addTo(map);
      markerLayersRef.current[slug] = marker;

      // Crisp centered district label (populated safely via DOM textContent)
      const label = L.marker([geo.district.lat, geo.district.lng], {
        interactive: false,
        icon: L.divIcon({
          className: 'odisha-map-label',
          iconSize: [120, 20],
          iconAnchor: [60, 22],
          html: '<span></span>',
        }),
      }).addTo(map);
      labelLayersRef.current[slug] = label;
    });

    // Chilika Lake geographic overlay
    L.polygon(CHILIKA_LAKE_LATLNGS, {
      color: '#FFFFFF',
      weight: 1,
      fillColor: '#0284C7',
      fillOpacity: 0.78,
      interactive: false,
    }).addTo(map);

    map.on('zoomend', () => {
      const z = map.getZoom();
      setCurrentZoom(z);
      setIsZoomedIntoDistrict(z > baseZoomRef.current + 0.35);
    });

    mapRef.current = map;

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize();
      map.fitBounds(odishaBounds, { padding: [14, 14], animate: false });
      baseZoomRef.current = map.getZoom();
      setCurrentZoom(map.getZoom());
    });

    return () => {
      cancelAnimationFrame(rafId);
      map.remove();
      mapRef.current = null;
      polygonLayersRef.current = {};
      markerLayersRef.current = {};
      haloLayersRef.current = {};
      labelLayersRef.current = {};
    };
  }, [geoPolygons, focusDistrictBounds, navigate]);

  // Smoothly return to full Odisha bounds if parent clears map filter externally
  useEffect(() => {
    const wasFiltered = prevFilteredRef.current;
    prevFilteredRef.current = filteredByMap;
    if (wasFiltered && filteredByMap === false && mapRef.current) {
      const bounds = L.latLngBounds(ODISHA_GEO_BOUNDS);
      if (prefersReducedMotion()) {
        mapRef.current.fitBounds(bounds, { padding: [14, 14], animate: false });
      } else {
        mapRef.current.flyToBounds(bounds, {
          padding: [14, 14],
          duration: 0.6,
          easeLinearity: 0.25,
        });
      }
      setIsZoomedIntoDistrict(false);
    }
  }, [filteredByMap, prefersReducedMotion]);

  // Sync polygon fills, active listing halos, and zoom-aware labels whenever mode or data updates
  useEffect(() => {
    const showAllLabels = currentZoom >= baseZoomRef.current + 0.75;

    geoPolygons.forEach((geo) => {
      const slug = geo.district.slug;
      const poly = polygonLayersRef.current[slug];
      const marker = markerLayersRef.current[slug];
      const halo = haloLayersRef.current[slug];
      const label = labelLayersRef.current[slug];
      if (!poly || !marker || !halo || !label) return;

      const count = countsByDistrict[slug] || 0;
      const avgRent = avgRentByDistrict[slug] || 0;
      const hasListings = count > 0;
      const isSelected = activeSlug === slug;
      const isHovered = hoveredSlug === slug;

      let fillColor = '#E2E8F0';
      let strokeColor = '#475569';
      let strokeWeight = 1;
      let useWhiteText = false;

      if (mapMode === 'rent') {
        const heat = getRentHeatmapStyle(avgRent);
        fillColor = isHovered ? heat.hover : heat.fill;
        if (isSelected) {
          strokeColor = '#0F3D6E';
          strokeWeight = 3;
        } else if (isHovered) {
          strokeColor = '#0F3D6E';
          strokeWeight = 2;
        } else {
          strokeColor = '#64748B';
          strokeWeight = 1;
        }
        useWhiteText = !heat.darkText;
      } else {
        const palette = DISTRICT_ATLAS_COLORS[slug] || {
          fill: '#E2E8F0',
          hover: '#CBD5E1',
        };
        fillColor = isSelected ? '#0F3D6E' : isHovered ? palette.hover : palette.fill;
        strokeColor = isSelected ? '#FFFFFF' : isHovered ? '#0F3D6E' : '#475569';
        strokeWeight = isSelected ? 2.6 : isHovered ? 2 : 1;
        useWhiteText = isSelected;
      }

      poly.setStyle({
        fillColor,
        fillOpacity: mapMode === 'rent' ? (avgRent > 0 ? 0.92 : 0.72) : isSelected ? 0.94 : 0.88,
        color: strokeColor,
        weight: strokeWeight,
      });

      if (isSelected || isHovered) {
        poly.bringToFront();
      }

      halo.setStyle({
        fillOpacity:
          mapMode === 'count' && hasListings && !isSelected
            ? 0.26
            : mapMode === 'rent' && isSelected
              ? 0.22
              : 0,
      });
      if (halo.options.fillOpacity && halo.options.fillOpacity > 0) halo.bringToFront();

      marker.setStyle({
        radius: isSelected ? 4.8 : hasListings ? 4 : 2.5,
        fillColor: isSelected
          ? '#0F3D6E'
          : mapMode === 'rent'
            ? avgRent > 0
              ? '#0F3D6E'
              : '#94A3B8'
            : hasListings
              ? '#EA580C'
              : '#1E293B',
        color: '#FFFFFF',
        weight: isSelected || hasListings ? 1.4 : 0.9,
      });
      marker.bringToFront();

      const shouldShowLabel =
        isSelected ||
        isHovered ||
        (mapMode === 'rent' && avgRent > 0) ||
        MAJOR_LABELS.has(slug) ||
        showAllLabels;

      let labelText = geo.district.name;
      if (mapMode === 'rent') {
        if (avgRent > 0 && (isSelected || isHovered || showAllLabels || MAJOR_LABELS.has(slug))) {
          labelText = `${geo.district.name} · ${formatCompactRent(avgRent)}`;
        }
      } else if (hasListings && (isSelected || isHovered || showAllLabels)) {
        labelText = `${geo.district.name} (${count})`;
      }

      const el = label.getElement();
      if (el) {
        el.style.display = shouldShowLabel ? 'flex' : 'none';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.pointerEvents = 'none';

        let span = el.querySelector('span');
        if (!span) {
          span = document.createElement('span');
          el.appendChild(span);
        }
        span.textContent = labelText;
        span.style.fontFamily = 'var(--font-sans, sans-serif)';
        span.style.fontSize = isSelected || isHovered ? '11px' : '10px';
        span.style.fontWeight = isSelected || isHovered ? '700' : '600';
        span.style.color = useWhiteText ? '#FFFFFF' : '#0F172A';
        span.style.textShadow = useWhiteText
          ? '0 1px 3px rgba(15, 23, 42, 0.85)'
          : '0 1px 2px rgba(255, 255, 255, 0.95), 0 0 4px rgba(255, 255, 255, 0.9)';
        span.style.whiteSpace = 'nowrap';
      }
    });
  }, [
    geoPolygons,
    countsByDistrict,
    avgRentByDistrict,
    mapMode,
    activeSlug,
    hoveredSlug,
    currentZoom,
  ]);

  const handleZoomIn = () => {
    mapRef.current?.zoomIn(0.5);
  };

  const handleZoomOut = () => {
    const map = mapRef.current;
    if (!map) return;
    if (map.getZoom() - 0.5 <= baseZoomRef.current + 0.15) {
      map.flyToBounds(L.latLngBounds(ODISHA_GEO_BOUNDS), {
        padding: [14, 14],
        duration: prefersReducedMotion() ? 0 : 0.55,
      });
      return;
    }
    map.zoomOut(0.5);
  };

  const handleReset = () => {
    const map = mapRef.current;
    if (map) {
      const bounds = L.latLngBounds(ODISHA_GEO_BOUNDS);
      if (prefersReducedMotion()) {
        map.fitBounds(bounds, { padding: [14, 14], animate: false });
      } else {
        map.flyToBounds(bounds, {
          padding: [14, 14],
          duration: 0.6,
          easeLinearity: 0.25,
        });
      }
    }
    setIsZoomedIntoDistrict(false);
    if (onResetZoom) onResetZoom();
  };

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      {/* Header + Mode Switch + Zoom Controls */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#0D9488]">
            {mapMode === 'rent' ? 'District Avg. Rental Heatmap' : 'Interactive Leaflet Atlas'}
          </p>
          <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900">
            All 30 Districts of Odisha
          </h3>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
          {/* Mode Toggle: Property Count vs Avg Rental Price Heatmap */}
          <div
            role="group"
            aria-label="Map coloring mode"
            className="inline-flex items-center rounded-lg border border-slate-200 bg-[#F3EFE7] p-0.5"
          >
            <button
              type="button"
              aria-pressed={mapMode === 'count'}
              onClick={() => setMapMode('count')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mapMode === 'count'
                  ? 'bg-[#0F3D6E] text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Property Count</span>
            </button>
            <button
              type="button"
              aria-pressed={mapMode === 'rent'}
              onClick={() => setMapMode('rent')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mapMode === 'rent'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Avg. Rent</span>
            </button>
          </div>

          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-[#FAF8F5] p-0.5">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in map"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={currentZoom <= baseZoomRef.current + 0.05}
              aria-label="Zoom out map"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white disabled:opacity-40 transition-colors"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset map view"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-700 hover:bg-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Hovered / Selected District Metric Strip */}
      {displayGeo && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-[#FAF8F5] px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-[#0F3D6E]">
              {displayGeo.district.name}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600">{displayGeo.district.region} Odisha</span>
          </div>
          <div className="font-mono font-semibold text-slate-800 tabular-nums">
            {mapMode === 'rent' ? (
              displayAvgRent > 0 ? (
                <span>
                  Avg {formatINR(displayAvgRent)}/mo ({displayCount}{' '}
                  {displayCount === 1 ? 'listing' : 'listings'})
                </span>
              ) : (
                <span className="font-sans font-normal text-slate-500">
                  No active rental price data yet
                </span>
              )
            ) : displayCount > 0 ? (
              <span>
                {displayCount} active {displayCount === 1 ? 'listing' : 'listings'}
              </span>
            ) : (
              <span className="font-sans font-normal text-slate-500">
                {displayGeo.district.blocks.length} blocks · 0 active listings
              </span>
            )}
          </div>
        </div>
      )}

      {/* Interactive Leaflet Map Viewport (isolated stacking context) */}
      <div className="relative isolate my-3.5 h-[380px] w-full overflow-hidden rounded-xl border border-slate-200/80 bg-[#E6F2FA]">
        {isZoomedIntoDistrict && (
          <div className="pointer-events-auto absolute right-3 top-3 z-[800] flex items-center gap-2 rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs backdrop-blur-xs">
            <span className="text-[#0F3D6E]">
              {displayGeo ? displayGeo.district.name : 'Zoomed'}
            </span>
            <span className="text-slate-300">|</span>
            <button
              type="button"
              onClick={handleReset}
              className="text-[#EA580C] hover:underline"
            >
              Reset bounds
            </button>
          </div>
        )}

        <div
          ref={containerRef}
          aria-label="Interactive 30-district Leaflet map of Odisha"
          className="h-full w-full [&_.leaflet-container]:bg-[#E6F2FA]"
        />
      </div>

      {/* Dynamic Legend matching active Map Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        {mapMode === 'rent' ? (
          <div className="flex flex-wrap items-center gap-3">
            {RENT_HEATMAP_TIERS.map((tier) => (
              <span key={tier.label} className="inline-flex items-center gap-1.5 tabular-nums">
                <span
                  className="h-3 w-3 rounded-sm border border-slate-300/80"
                  style={{ backgroundColor: tier.fill }}
                  aria-hidden="true"
                />
                {tier.label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-sm border border-slate-300 bg-[#F1F5F9]"
                aria-hidden="true"
              />
              No data
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#0F3D6E]" aria-hidden="true" />
              Selected district
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-[#EA580C]/25"
                aria-hidden="true"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#EA580C]" />
              </span>
              Has active rentals
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center overflow-hidden rounded-sm border border-slate-300">
                <span className="h-3 w-1.5 bg-[#A7F3D0]" />
                <span className="h-3 w-1.5 bg-[#FED7AA]" />
                <span className="h-3 w-1.5 bg-[#FDE68A]" />
                <span className="h-3 w-1.5 bg-[#BFDBFE]" />
              </span>
              30-district atlas view
            </span>
          </div>
        )}

        <span className="text-[11px] text-slate-500">
          Click any district to fly to bounds &amp; filter listings
        </span>
      </div>
    </div>
  );
};
