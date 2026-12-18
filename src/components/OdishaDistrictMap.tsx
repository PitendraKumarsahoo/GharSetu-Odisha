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
} from '../lib/odishaMapGeometry';

export type DistrictMapMode = 'count' | 'rent';
export type BasemapStyle = 'topo' | 'satellite' | 'terrain';

interface OdishaDistrictMapProps {
  countsByDistrict: Record<string, number>;
  avgRentByDistrict?: Record<string, number>;
  selectedDistrictSlug?: string;
  filteredByMap?: boolean;
  onSelectDistrict?: (district: OdishaDistrict) => void;
  onResetZoom?: () => void;
  navigateOnSelect?: boolean;
}

const BASEMAP_LAYERS: Record<BasemapStyle, { label: string; url: string; opacity: number }> = {
  topo: {
    label: 'Map',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    opacity: 0.94,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    opacity: 0.96,
  },
  terrain: {
    label: 'Terrain',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}',
    opacity: 0.92,
  },
};

const DISTRICT_ATLAS_COLORS: Record<string, { fill: string; hover: string }> = {
  sundargarh: { fill: '#FDBA74', hover: '#FB923C' },
  jharsuguda: { fill: '#93C5FD', hover: '#60A5FA' },
  sambalpur: { fill: '#BEF264', hover: '#A3E635' },
  bargarh: { fill: '#FDE68A', hover: '#FCD34D' },
  deogarh: { fill: '#C4B5FD', hover: '#A78BFA' },
  keonjhar: { fill: '#6EE7B7', hover: '#34D399' },
  mayurbhanj: { fill: '#FCD34D', hover: '#FBBF24' },
  balasore: { fill: '#93C5FD', hover: '#60A5FA' },
  bhadrak: { fill: '#FDBA74', hover: '#FB923C' },
  jajpur: { fill: '#C4B5FD', hover: '#A78BFA' },
  dhenkanal: { fill: '#93C5FD', hover: '#60A5FA' },
  angul: { fill: '#FDBA74', hover: '#FB923C' },
  kendrapara: { fill: '#BEF264', hover: '#A3E635' },
  jagatsinghpur: { fill: '#FDE68A', hover: '#FCD34D' },
  cuttack: { fill: '#6EE7B7', hover: '#34D399' },
  khordha: { fill: '#FDBA74', hover: '#FB923C' },
  puri: { fill: '#93C5FD', hover: '#60A5FA' },
  nayagarh: { fill: '#C4B5FD', hover: '#A78BFA' },
  subarnapur: { fill: '#FDBA74', hover: '#FB923C' },
  boudh: { fill: '#BEF264', hover: '#A3E635' },
  balangir: { fill: '#93C5FD', hover: '#60A5FA' },
  nuapada: { fill: '#BEF264', hover: '#A3E635' },
  kalahandi: { fill: '#FDE68A', hover: '#FCD34D' },
  kandhamal: { fill: '#6EE7B7', hover: '#34D399' },
  ganjam: { fill: '#FDE68A', hover: '#FCD34D' },
  gajapati: { fill: '#93C5FD', hover: '#60A5FA' },
  rayagada: { fill: '#C4B5FD', hover: '#A78BFA' },
  nabarangpur: { fill: '#FDBA74', hover: '#FB923C' },
  koraput: { fill: '#6EE7B7', hover: '#34D399' },
  malkangiri: { fill: '#FDE68A', hover: '#FCD34D' },
};

const RENT_HEATMAP_TIERS: Array<{
  label: string;
  maxRent: number;
  fill: string;
  hover: string;
}> = [
  { label: '≤₹6k', maxRent: 6000, fill: '#FEF08A', hover: '#FDE047' },
  { label: '₹6k–10k', maxRent: 10000, fill: '#FCD34D', hover: '#FBBF24' },
  { label: '₹10k–16k', maxRent: 16000, fill: '#FB923C', hover: '#F97316' },
  { label: '₹16k–25k', maxRent: 25000, fill: '#EA580C', hover: '#C2410C' },
  { label: '₹25k+', maxRent: Infinity, fill: '#9A3412', hover: '#7C2D12' },
];

function getRentHeatmapStyle(avgRent?: number): {
  fill: string;
  hover: string;
} {
  if (!avgRent || avgRent <= 0) {
    return { fill: '#E2E8F0', hover: '#CBD5E1' };
  }
  const tier =
    RENT_HEATMAP_TIERS.find((t) => avgRent <= t.maxRent) ||
    RENT_HEATMAP_TIERS[RENT_HEATMAP_TIERS.length - 1];
  return { fill: tier.fill, hover: tier.hover };
}

function formatCompactRent(amount: number): string {
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) {
    const k = amount / 1000;
    return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return formatINR(amount);
}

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
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const polygonLayersRef = useRef<Record<string, L.Polygon>>({});
  const labelLayersRef = useRef<Record<string, L.Marker>>({});
  const baseZoomRef = useRef<number>(7);
  const prevFilteredRef = useRef<boolean | undefined>(filteredByMap);

  const [mapMode, setMapMode] = useState<DistrictMapMode>('count');
  const [basemapStyle, setBasemapStyle] = useState<BasemapStyle>('topo');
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
          maxZoom: 9.25,
          animate: false,
        });
      } else {
        map.flyToBounds(targetBounds, {
          padding: [34, 34],
          maxZoom: 9.25,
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
    const maxPanBounds = odishaBounds.pad(0.24);

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
      maxBounds: maxPanBounds,
      maxBoundsViscosity: 0.85,
      minZoom: 6.2,
      maxZoom: 11,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
    });

    map.fitBounds(odishaBounds, { padding: [14, 14], animate: false });
    const initialZoom = map.getZoom();
    baseZoomRef.current = initialZoom;
    setCurrentZoom(initialZoom);

    // Public ArcGIS topographic basemap (zero API key required)
    const initialBasemap = BASEMAP_LAYERS.topo;
    const tileLayer = L.tileLayer(initialBasemap.url, {
      opacity: initialBasemap.opacity,
      maxZoom: 18,
      errorTileUrl: TRANSPARENT_TILE_FALLBACK,
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    // Create all 30 real Odisha district GeoJSON polygons
    geoPolygons.forEach((geo) => {
      const slug = geo.district.slug;
      const palette = DISTRICT_ATLAS_COLORS[slug] || {
        fill: '#E2E8F0',
        hover: '#CBD5E1',
      };

      const poly = L.polygon(geo.latLngs, {
        color: '#1E293B',
        weight: 1.25,
        fillColor: palette.fill,
        fillOpacity: 0.44,
        lineJoin: 'round',
      }).addTo(map);

      poly.on('mouseover', () => {
        setHoveredSlug(slug);
        poly.bringToFront();
        labelLayersRef.current[slug]?.setZIndexOffset(950);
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

      // Always-visible centered cartographic label pill for ALL 30 districts
      const label = L.marker(geo.center, {
        interactive: true,
        icon: L.divIcon({
          className: 'odisha-district-badge-wrap',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: '<div class="odisha-district-badge"></div>',
        }),
      }).addTo(map);

      label.on('click', () => {
        setInternalSelected(slug);
        focusDistrictBounds(geo);
        if (onSelectRef.current) {
          onSelectRef.current(geo.district);
        }
        if (navigateOnSelectRef.current || !onSelectRef.current) {
          navigate(`/odisha/${slug}`);
        }
      });

      label.on('mouseover', () => {
        setHoveredSlug(slug);
        poly.bringToFront();
        label.setZIndexOffset(950);
      });

      label.on('mouseout', () => {
        setHoveredSlug((prev) => (prev === slug ? null : prev));
        label.setZIndexOffset(0);
      });

      labelLayersRef.current[slug] = label;
    });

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
      tileLayerRef.current = null;
      polygonLayersRef.current = {};
      labelLayersRef.current = {};
    };
  }, [geoPolygons, focusDistrictBounds, navigate]);

  // Swap basemap tile layer cleanly when user switches Map / Satellite / Terrain
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const cfg = BASEMAP_LAYERS[basemapStyle];
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const nextLayer = L.tileLayer(cfg.url, {
      opacity: cfg.opacity,
      maxZoom: 18,
      errorTileUrl: TRANSPARENT_TILE_FALLBACK,
    });
    nextLayer.addTo(map);
    nextLayer.bringToBack();
    tileLayerRef.current = nextLayer;
  }, [basemapStyle]);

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

  // Sync polygon fills and all 30 district name badges cleanly
  useEffect(() => {
    const isZoomedIn = currentZoom >= baseZoomRef.current + 0.65;
    const isSatellite = basemapStyle === 'satellite';

    geoPolygons.forEach((geo) => {
      const slug = geo.district.slug;
      const poly = polygonLayersRef.current[slug];
      const label = labelLayersRef.current[slug];
      if (!poly || !label) return;

      const count = countsByDistrict[slug] || 0;
      const avgRent = avgRentByDistrict[slug] || 0;
      const hasListings = count > 0;
      const isSelected = activeSlug === slug;
      const isHovered = hoveredSlug === slug;

      let fillColor = '#E2E8F0';
      let strokeColor = isSatellite ? '#FFFFFF' : '#1E293B';
      let strokeWeight = 1.2;
      let fillOpacity = isSatellite ? 0.34 : 0.44;

      if (mapMode === 'rent') {
        const heat = getRentHeatmapStyle(avgRent);
        fillColor = isHovered ? heat.hover : heat.fill;
        fillOpacity = avgRent > 0 ? (isSatellite ? 0.56 : 0.66) : isSatellite ? 0.22 : 0.32;
        if (isSelected) {
          strokeColor = '#4169F5';
          strokeWeight = 2.8;
        } else if (isHovered) {
          strokeColor = '#17233D';
          strokeWeight = 2.2;
        }
      } else {
        const palette = DISTRICT_ATLAS_COLORS[slug] || {
          fill: '#E2E8F0',
          hover: '#CBD5E1',
        };
        fillColor = isSelected ? '#4169F5' : isHovered ? palette.hover : palette.fill;
        fillOpacity = isSelected ? 0.52 : isHovered ? 0.54 : isSatellite ? 0.3 : 0.42;
        strokeColor = isSelected
          ? '#FFFFFF'
          : isHovered
            ? '#4169F5'
            : isSatellite
              ? 'rgba(255,255,255,0.85)'
              : '#334155';
        strokeWeight = isSelected ? 2.6 : isHovered ? 2.1 : 1.15;
      }

      poly.setStyle({
        fillColor,
        fillOpacity,
        color: strokeColor,
        weight: strokeWeight,
      });

      if (isSelected || isHovered) {
        poly.bringToFront();
      }

      if (isSelected) {
        label.setZIndexOffset(850);
      } else if (hasListings) {
        label.setZIndexOffset(350);
      } else if (!isHovered) {
        label.setZIndexOffset(0);
      }

      const el = label.getElement();
      if (el) {
        el.style.pointerEvents = 'auto';
        el.style.overflow = 'visible';

        let badge = el.querySelector('.odisha-district-badge') as HTMLDivElement | null;
        if (!badge) {
          badge = document.createElement('div');
          badge.className = 'odisha-district-badge';
          el.appendChild(badge);
        }

        // Clear and rebuild safe DOM nodes inside badge (no raw HTML injection)
        while (badge.firstChild) {
          badge.removeChild(badge.firstChild);
        }

        badge.style.display = 'inline-flex';
        badge.style.alignItems = 'center';
        badge.style.gap = '4px';
        badge.style.transform = 'translate(-50%, -50%)';
        badge.style.whiteSpace = 'nowrap';
        badge.style.borderRadius = '6px';
        badge.style.padding = isSelected || isHovered || isZoomedIn ? '2px 6px' : '1px 5px';
        badge.style.fontFamily = 'var(--font-sans, sans-serif)';
        badge.style.fontSize = isSelected || isHovered || isZoomedIn ? '10.5px' : '9px';
        badge.style.fontWeight = isSelected || isHovered || hasListings ? '700' : '600';
        badge.style.lineHeight = '1.25';
        badge.style.cursor = 'pointer';
        badge.style.transition = 'transform 140ms ease, background-color 140ms ease';

        if (isSelected) {
          badge.style.backgroundColor = '#101B35';
          badge.style.color = '#FFFFFF';
          badge.style.border = '1.5px solid #4169F5';
          badge.style.boxShadow = '0 3px 10px rgba(16, 27, 53, 0.35)';
        } else if (isHovered) {
          badge.style.backgroundColor = '#FFFFFF';
          badge.style.color = '#17233D';
          badge.style.border = '1.5px solid #4169F5';
          badge.style.boxShadow = '0 3px 10px rgba(16, 27, 53, 0.2)';
        } else {
          badge.style.backgroundColor = isSatellite
            ? 'rgba(16, 27, 53, 0.82)'
            : 'rgba(255, 255, 255, 0.9)';
          badge.style.color = isSatellite ? '#F8FAFC' : '#17233D';
          badge.style.border = isSatellite
            ? '1px solid rgba(255, 255, 255, 0.35)'
            : '1px solid rgba(23, 35, 61, 0.18)';
          badge.style.boxShadow = '0 1px 3px rgba(16, 27, 53, 0.14)';
        }

        if (hasListings) {
          const dot = document.createElement('span');
          dot.style.display = 'inline-block';
          dot.style.width = '6px';
          dot.style.height = '6px';
          dot.style.borderRadius = '9999px';
          dot.style.flexShrink = '0';
          dot.style.backgroundColor = isSelected ? '#F28A35' : '#16B8A6';
          badge.appendChild(dot);
        }

        const nameNode = document.createElement('span');
        nameNode.textContent = geo.district.name;
        badge.appendChild(nameNode);

        if (mapMode === 'rent' && avgRent > 0) {
          const metricNode = document.createElement('span');
          metricNode.textContent = formatCompactRent(avgRent);
          metricNode.style.fontFamily = 'var(--font-mono, monospace)';
          metricNode.style.fontSize = '8.5px';
          metricNode.style.opacity = isSelected ? '0.95' : '0.85';
          metricNode.style.color = isSelected ? '#FDE68A' : '#C2410C';
          badge.appendChild(metricNode);
        } else if (hasListings) {
          const countNode = document.createElement('span');
          countNode.textContent = `${count}`;
          countNode.style.fontFamily = 'var(--font-mono, monospace)';
          countNode.style.fontSize = '8.5px';
          countNode.style.padding = '0 3px';
          countNode.style.borderRadius = '4px';
          countNode.style.backgroundColor = isSelected
            ? 'rgba(255, 255, 255, 0.2)'
            : 'rgba(234, 88, 12, 0.12)';
          countNode.style.color = isSelected ? '#FFFFFF' : '#C2410C';
          badge.appendChild(countNode);
        }
      }
    });
  }, [
    geoPolygons,
    countsByDistrict,
    avgRentByDistrict,
    mapMode,
    basemapStyle,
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
    <div className="surface-architectural flex flex-col justify-between rounded-[18px] p-4 sm:p-6">
      {/* Header + Mode Switch + Zoom Controls */}
      <div className="flex flex-col gap-3 border-b border-[#17233D]/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F9687]">
            {mapMode === 'rent' ? 'District Avg. Rental Heatmap' : 'Realistic Odisha Geo Map'}
          </p>
          <h3 className="mt-0.5 font-display text-[17px] sm:text-[19px] font-bold text-[#17233D]">
            All 30 Districts of Odisha
          </h3>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
          {/* Mode Toggle: Property Count vs Avg Rental Price Heatmap */}
          <div
            role="group"
            aria-label="Map coloring mode"
            className="inline-flex items-center rounded-[12px] border border-[#17233D]/12 bg-[#F7F8FE] p-1"
          >
            <button
              type="button"
              aria-pressed={mapMode === 'count'}
              onClick={() => setMapMode('count')}
              className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mapMode === 'count'
                  ? 'bg-[#4169F5] text-white shadow-xs'
                  : 'text-[#718096] hover:text-[#17233D]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Property Count</span>
            </button>
            <button
              type="button"
              aria-pressed={mapMode === 'rent'}
              onClick={() => setMapMode('rent')}
              className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mapMode === 'rent'
                  ? 'bg-[#F28A35] text-white shadow-xs'
                  : 'text-[#718096] hover:text-[#17233D]'
              }`}
            >
              <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Avg. Rent</span>
            </button>
          </div>

          <div className="inline-flex items-center rounded-[12px] border border-[#17233D]/12 bg-[#F7F8FE] p-1">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in map"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#17233D] hover:bg-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={currentZoom <= baseZoomRef.current + 0.05}
              aria-label="Zoom out map"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#17233D] hover:bg-white disabled:opacity-40 transition-colors"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset map view"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#17233D] hover:bg-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Live Hovered / Selected District Metric Strip */}
      {displayGeo && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#17233D]/10 bg-[#F7F8FE] px-3.5 py-2 text-[12px]">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-[#4169F5]">
              {displayGeo.district.name}
            </span>
            <span className="text-[#718096]">·</span>
            <span className="text-[#718096]">{displayGeo.district.region} Odisha</span>
          </div>
          <div className="font-mono font-semibold text-[#17233D] tabular-nums">
            {mapMode === 'rent' ? (
              displayAvgRent > 0 ? (
                <span>
                  Avg {formatINR(displayAvgRent)}/mo ({displayCount}{' '}
                  {displayCount === 1 ? 'listing' : 'listings'})
                </span>
              ) : (
                <span className="font-sans font-normal text-[#718096]">
                  No active rental price data yet
                </span>
              )
            ) : displayCount > 0 ? (
              <span>
                {displayCount} active {displayCount === 1 ? 'listing' : 'listings'}
              </span>
            ) : (
              <span className="font-sans font-normal text-[#718096]">
                {displayGeo.district.blocks.length} blocks · 0 active listings
              </span>
            )}
          </div>
        </div>
      )}

      {/* Interactive Leaflet Map Viewport (isolated stacking context) */}
      <div className="relative isolate my-3.5 h-[440px] sm:h-[470px] w-full overflow-hidden rounded-[16px] border border-[#17233D]/12 bg-[#E6F2FA]">
        {/* Basemap Style Toggle (Map / Satellite / Terrain) */}
        <div
          role="group"
          aria-label="Map background layer"
          className="pointer-events-auto absolute left-3 top-3 z-[800] inline-flex items-center rounded-[10px] border border-[#17233D]/12 bg-white/95 p-0.5 shadow-sm backdrop-blur-xs"
        >
          {(['topo', 'satellite', 'terrain'] as BasemapStyle[]).map((styleKey) => (
            <button
              key={styleKey}
              type="button"
              aria-pressed={basemapStyle === styleKey}
              onClick={() => setBasemapStyle(styleKey)}
              className={`rounded-[8px] px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                basemapStyle === styleKey
                  ? 'bg-[#101B35] text-white'
                  : 'text-[#17233D] hover:bg-[#F7F8FE]'
              }`}
            >
              {BASEMAP_LAYERS[styleKey].label}
            </button>
          ))}
        </div>

        {isZoomedIntoDistrict && (
          <div className="pointer-events-auto absolute right-3 top-3 z-[800] flex items-center gap-2 rounded-[10px] border border-[#17233D]/12 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#17233D] shadow-sm backdrop-blur-xs">
            <span className="text-[#4169F5]">
              {displayGeo ? displayGeo.district.name : 'Zoomed'}
            </span>
            <span className="text-[#718096]/40">|</span>
            <button
              type="button"
              onClick={handleReset}
              className="text-[#C26216] hover:underline"
            >
              Reset bounds
            </button>
          </div>
        )}

        <div
          ref={containerRef}
          aria-label="Interactive 30-district Leaflet map of Odisha"
          className="h-full w-full [&_.leaflet-container]:bg-[#DCECF7]"
        />
      </div>

      {/* Dynamic Legend matching active Map Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#17233D]/10 pt-3 text-[12px] text-[#718096]">
        {mapMode === 'rent' ? (
          <div className="flex flex-wrap items-center gap-3">
            {RENT_HEATMAP_TIERS.map((tier) => (
              <span key={tier.label} className="inline-flex items-center gap-1.5 tabular-nums">
                <span
                  className="h-3 w-3 rounded-sm border border-[#17233D]/20"
                  style={{ backgroundColor: tier.fill }}
                  aria-hidden="true"
                />
                {tier.label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-sm border border-[#17233D]/20 bg-[#E2E8F0]"
                aria-hidden="true"
              />
              No data
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#4169F5]" aria-hidden="true" />
              Selected district
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-[#16B8A6]/25"
                aria-hidden="true"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#16B8A6]" />
              </span>
              Has active rentals
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-flex items-center overflow-hidden rounded-sm border border-[#17233D]/20">
                <span className="h-3 w-1.5 bg-[#6EE7B7]" />
                <span className="h-3 w-1.5 bg-[#FDBA74]" />
                <span className="h-3 w-1.5 bg-[#FDE68A]" />
                <span className="h-3 w-1.5 bg-[#93C5FD]" />
              </span>
              All 30 districts labeled
            </span>
          </div>
        )}

        <span className="text-[11px] text-[#718096]">
          Click any district to zoom &amp; filter listings
        </span>
      </div>
    </div>
  );
};
