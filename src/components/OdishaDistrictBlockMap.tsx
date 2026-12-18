import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ArrowRight,
  Building2,
  Filter,
  IndianRupee,
  Layers,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  ODISHA_DISTRICTS,
  OdishaBlock,
  OdishaDistrict,
} from '../data/odishaGeography';
import { formatINR, subscribePublicProperties } from '../lib/marketplaceService';
import {
  DistrictGeoPolygon,
  getOdishaDistrictGeoPolygons,
  LeafletLatLng,
  ODISHA_GEO_BOUNDS,
} from '../lib/odishaMapGeometry';
import { PropertyListing } from '../types/marketplace';

export type DistrictMapMode = 'count' | 'rent';
export type BasemapStyle = 'topo' | 'satellite' | 'terrain';

export interface MapFilterState {
  propertyType: string;
  minRent: number | null;
  maxRent: number | null;
}

const MAP_PROPERTY_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'All Property Types' },
  { value: 'cat:residential', label: 'All Residential' },
  { value: 'group:house', label: 'Independent House / Villa / Duplex' },
  { value: 'group:flat', label: 'Apartment / Flat / Builder Floor' },
  { value: 'group:room', label: 'Single Room / 1 RK / Studio' },
  { value: 'group:pg', label: 'PG / Paying Guest / Hostel' },
  { value: 'cat:commercial', label: 'Commercial / Shop / Office / Godown' },
];

const MAP_BUDGET_PRESETS: Array<{
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}> = [
  { id: 'any', label: 'Any Budget', min: null, max: null },
  { id: 'under_6k', label: 'Under ₹6,000', min: null, max: 6000 },
  { id: '6k_12k', label: '₹6k – ₹12k', min: 6000, max: 12000 },
  { id: '12k_22k', label: '₹12k – ₹22k', min: 12000, max: 22000 },
  { id: '22k_plus', label: '₹22,000+', min: 22000, max: null },
];

export function matchesMapPropertyType(p: PropertyListing, filterValue: string): boolean {
  if (!filterValue || filterValue === 'all') return true;
  if (filterValue === 'cat:residential') return p.category === 'residential';
  if (filterValue === 'cat:commercial') return p.category === 'commercial';
  if (filterValue === 'group:house') {
    return ['Independent House', 'Villa', 'Duplex', 'Portion of House'].includes(p.propertyType);
  }
  if (filterValue === 'group:flat') {
    return ['Apartment / Flat', 'Builder Floor'].includes(p.propertyType);
  }
  if (filterValue === 'group:room') {
    return ['1 RK', 'Studio', 'Room', 'Single Room', 'Shared Room'].includes(p.propertyType);
  }
  if (filterValue === 'group:pg') {
    return ['PG', 'Hostel / Accommodation'].includes(p.propertyType);
  }
  return p.propertyType === filterValue;
}

interface OdishaDistrictBlockMapProps {
  initialListings?: PropertyListing[];
  selectedDistrictSlug?: string;
  selectedBlockSlug?: string;
  filteredByMap?: boolean;
  onSelectDistrict?: (district: OdishaDistrict) => void;
  onSelectBlock?: (district: OdishaDistrict, block: OdishaBlock | null) => void;
  onFilterChange?: (filters: MapFilterState) => void;
  onResetZoom?: () => void;
  navigateOnBlockSelect?: boolean;
  showInlineBlockDrawer?: boolean;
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

const TRANSPARENT_TILE_FALLBACK =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function getRentHeatmapStyle(avgRent?: number): { fill: string; hover: string } {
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

function pointInRing(lat: number, lng: number, ring: LeafletLatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lng !== yj > lng && lat < ((xj - xi) * (lng - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isInsideGeoPolygon(lat: number, lng: number, geo: DistrictGeoPolygon): boolean {
  const rings = geo.latLngs;
  if (!Array.isArray(rings) || rings.length === 0) return false;
  const first = rings[0];
  if (!Array.isArray(first) || first.length === 0) return false;
  // Detect Polygon (LeafletLatLng[][]) vs MultiPolygon (LeafletLatLng[][][])
  if (typeof (first[0] as unknown[])[0] === 'number') {
    return pointInRing(lat, lng, first as LeafletLatLng[]);
  }
  return (rings as LeafletLatLng[][][]).some((poly) =>
    poly[0] ? pointInRing(lat, lng, poly[0]) : false
  );
}

function computeDistrictBlockCoordinates(
  geo: DistrictGeoPolygon
): Array<{ block: OdishaBlock; latLng: [number, number] }> {
  const blocks = geo.district.blocks;
  if (blocks.length === 0) return [];
  const [[minLat, minLng], [maxLat, maxLng]] = geo.bounds;
  const latSpan = Math.max(0.08, maxLat - minLat);
  const lngSpan = Math.max(0.08, maxLng - minLng);
  const [cLat, cLng] = geo.center;

  const placed: Array<[number, number]> = [];
  const minSepSq = Math.pow(Math.min(latSpan, lngSpan) * 0.14, 2);

  return blocks.map((block, idx) => {
    const goldenAngle = 2.399963229728653;
    let chosen: [number, number] | null = null;

    for (let step = 0; step < 48; step++) {
      const rNorm = Math.sqrt((idx + 0.5 + step * 0.45) / (blocks.length + 14)) * 0.43;
      const theta = (idx + step * 0.37) * goldenAngle;
      const candLat = cLat + Math.sin(theta) * latSpan * rNorm;
      const candLng = cLng + Math.cos(theta) * lngSpan * rNorm;

      if (!isInsideGeoPolygon(candLat, candLng, geo)) continue;
      const tooClose = placed.some(([pLat, pLng]) => {
        const dLat = candLat - pLat;
        const dLng = candLng - pLng;
        return dLat * dLat + dLng * dLng < minSepSq;
      });
      if (!tooClose || step > 34) {
        chosen = [Number(candLat.toFixed(4)), Number(candLng.toFixed(4))];
        break;
      }
    }

    if (!chosen) {
      const angle = (idx / Math.max(1, blocks.length)) * Math.PI * 2;
      chosen = [
        Number((cLat + Math.sin(angle) * latSpan * 0.18).toFixed(4)),
        Number((cLng + Math.cos(angle) * lngSpan * 0.18).toFixed(4)),
      ];
    }

    placed.push(chosen);
    return { block, latLng: chosen };
  });
}

export const OdishaDistrictBlockMap: React.FC<OdishaDistrictBlockMapProps> = ({
  initialListings,
  selectedDistrictSlug,
  selectedBlockSlug,
  filteredByMap,
  onSelectDistrict,
  onSelectBlock,
  onFilterChange,
  onResetZoom,
  navigateOnBlockSelect = false,
  showInlineBlockDrawer = true,
}) => {
  const navigate = useNavigate();
  const geoPolygons = useMemo(() => getOdishaDistrictGeoPolygons(), []);

  const [realtimeListings, setRealtimeListings] = useState<PropertyListing[]>(
    initialListings || []
  );
  const [realtimeLive, setRealtimeLive] = useState(false);

  // Real-time property type & price range filters on map
  const [propertyTypeFilter, setPropertyTypeFilter] = useState<string>('all');
  const [minRentInput, setMinRentInput] = useState<string>('');
  const [maxRentInput, setMaxRentInput] = useState<string>('');

  // Real-time Firestore onSnapshot listener for live District & Block counts
  useEffect(() => {
    const unsubscribe = subscribePublicProperties(
      (items) => {
        setRealtimeListings(items);
        setRealtimeLive(true);
      },
      () => {
        // Keep initialListings if offline or transient error
      }
    );
    return () => unsubscribe();
  }, []);

  // Sync initialListings if parent updates before snapshot arrives
  useEffect(() => {
    if (!realtimeLive && initialListings && initialListings.length > 0) {
      setRealtimeListings(initialListings);
    }
  }, [initialListings, realtimeLive]);

  const parsedMinRent = useMemo(() => {
    const n = Number(minRentInput);
    return minRentInput.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
  }, [minRentInput]);

  const parsedMaxRent = useMemo(() => {
    const n = Number(maxRentInput);
    return maxRentInput.trim() !== '' && Number.isFinite(n) && n > 0 ? n : null;
  }, [maxRentInput]);

  useEffect(() => {
    if (onFilterChange) {
      onFilterChange({
        propertyType: propertyTypeFilter,
        minRent: parsedMinRent,
        maxRent: parsedMaxRent,
      });
    }
  }, [propertyTypeFilter, parsedMinRent, parsedMaxRent, onFilterChange]);

  const activeRentals = useMemo(
    () =>
      realtimeListings.filter(
        (p) =>
          p.status === 'published' &&
          (p.availabilityStatus === 'available' || p.availabilityStatus === 'available_soon')
      ),
    [realtimeListings]
  );

  const filteredRentals = useMemo(() => {
    return activeRentals.filter((p) => {
      if (!matchesMapPropertyType(p, propertyTypeFilter)) return false;
      if (parsedMinRent !== null && p.monthlyRent < parsedMinRent) return false;
      if (parsedMaxRent !== null && p.monthlyRent > parsedMaxRent) return false;
      return true;
    });
  }, [activeRentals, propertyTypeFilter, parsedMinRent, parsedMaxRent]);

  const hasActiveAttributeFilters =
    propertyTypeFilter !== 'all' || parsedMinRent !== null || parsedMaxRent !== null;

  const { countsByDistrict, avgRentByDistrict, countsByDistrictBlock } = useMemo(() => {
    const distCounts: Record<string, number> = {};
    const distRentTotals: Record<string, { sum: number; count: number }> = {};
    const blockCounts: Record<string, number> = {};

    for (const item of filteredRentals) {
      distCounts[item.districtSlug] = (distCounts[item.districtSlug] || 0) + 1;
      if (item.blockSlug) {
        const key = `${item.districtSlug}::${item.blockSlug}`;
        blockCounts[key] = (blockCounts[key] || 0) + 1;
      }
      if (item.monthlyRent > 0) {
        if (!distRentTotals[item.districtSlug]) {
          distRentTotals[item.districtSlug] = { sum: 0, count: 0 };
        }
        distRentTotals[item.districtSlug].sum += item.monthlyRent;
        distRentTotals[item.districtSlug].count += 1;
      }
    }

    const avgMap: Record<string, number> = {};
    for (const [slug, { sum, count }] of Object.entries(distRentTotals)) {
      if (count > 0) avgMap[slug] = Math.round(sum / count);
    }
    return {
      countsByDistrict: distCounts,
      avgRentByDistrict: avgMap,
      countsByDistrictBlock: blockCounts,
    };
  }, [filteredRentals]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const polygonLayersRef = useRef<Record<string, L.Polygon>>({});
  const labelLayersRef = useRef<Record<string, L.Marker>>({});
  const blockMarkersGroupRef = useRef<L.LayerGroup | null>(null);
  const baseZoomRef = useRef<number>(7);
  const prevFilteredRef = useRef<boolean | undefined>(filteredByMap);

  const [mapMode, setMapMode] = useState<DistrictMapMode>('count');
  const [basemapStyle, setBasemapStyle] = useState<BasemapStyle>('topo');
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [internalDistrictSlug, setInternalDistrictSlug] = useState<string>('khordha');
  const [internalBlockSlug, setInternalBlockSlug] = useState<string>('');
  const [isZoomedIntoDistrict, setIsZoomedIntoDistrict] = useState<boolean>(false);
  const [currentZoom, setCurrentZoom] = useState<number>(7);
  const [blockSearch, setBlockSearch] = useState('');

  const activeDistrictSlug = selectedDistrictSlug ?? internalDistrictSlug;
  const activeBlockSlug = selectedBlockSlug ?? internalBlockSlug;
  const displaySlug = hoveredSlug || activeDistrictSlug;
  const displayGeo =
    geoPolygons.find((g) => g.district.slug === displaySlug) || geoPolygons[0];
  const selectedGeo =
    geoPolygons.find((g) => g.district.slug === activeDistrictSlug) || geoPolygons[0];

  const displayCount = displayGeo ? countsByDistrict[displayGeo.district.slug] || 0 : 0;
  const displayAvgRent = displayGeo ? avgRentByDistrict[displayGeo.district.slug] || 0 : 0;

  const onSelectDistrictRef = useRef(onSelectDistrict);
  onSelectDistrictRef.current = onSelectDistrict;
  const onSelectBlockRef = useRef(onSelectBlock);
  onSelectBlockRef.current = onSelectBlock;
  const navigateOnBlockSelectRef = useRef(navigateOnBlockSelect);
  navigateOnBlockSelectRef.current = navigateOnBlockSelect;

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
          padding: [36, 36],
          maxZoom: 9.5,
          animate: false,
        });
      } else {
        map.flyToBounds(targetBounds, {
          padding: [36, 36],
          maxZoom: 9.5,
          duration: 0.72,
          easeLinearity: 0.25,
        });
      }
      setIsZoomedIntoDistrict(true);
    },
    [prefersReducedMotion]
  );

  const handleDistrictActivation = useCallback(
    (geo: DistrictGeoPolygon) => {
      setInternalDistrictSlug(geo.district.slug);
      setInternalBlockSlug('');
      setBlockSearch('');
      focusDistrictBounds(geo);
      if (onSelectDistrictRef.current) {
        onSelectDistrictRef.current(geo.district);
      }
      if (onSelectBlockRef.current) {
        onSelectBlockRef.current(geo.district, null);
      }
    },
    [focusDistrictBounds]
  );

  // Initialize Leaflet Map & 30 District Polygons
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
      maxZoom: 12,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
    });

    map.fitBounds(odishaBounds, { padding: [14, 14], animate: false });
    const initialZoom = map.getZoom();
    baseZoomRef.current = initialZoom;
    setCurrentZoom(initialZoom);

    const initialBasemap = BASEMAP_LAYERS.topo;
    const tileLayer = L.tileLayer(initialBasemap.url, {
      opacity: initialBasemap.opacity,
      maxZoom: 18,
      errorTileUrl: TRANSPARENT_TILE_FALLBACK,
    }).addTo(map);
    tileLayerRef.current = tileLayer;

    const blockGroup = L.layerGroup().addTo(map);
    blockMarkersGroupRef.current = blockGroup;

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

      poly.on('click', () => handleDistrictActivation(geo));
      polygonLayersRef.current[slug] = poly;

      const label = L.marker(geo.center, {
        interactive: true,
        icon: L.divIcon({
          className: 'odisha-district-badge-wrap',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: '<div class="odisha-district-badge"></div>',
        }),
      }).addTo(map);

      label.on('click', () => handleDistrictActivation(geo));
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
      blockMarkersGroupRef.current = null;
      polygonLayersRef.current = {};
      labelLayersRef.current = {};
    };
  }, [geoPolygons, handleDistrictActivation]);

  // Swap basemap layer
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

  // Sync external reset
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
      setInternalBlockSlug('');
      setIsZoomedIntoDistrict(false);
    }
  }, [filteredByMap, prefersReducedMotion]);

  // Render District Polygons + Real-Time District Labels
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
      const isSelected = activeDistrictSlug === slug;
      const isHovered = hoveredSlug === slug;

      let fillColor = '#E2E8F0';
      let strokeColor = isSatellite ? '#FFFFFF' : '#1E293B';
      let strokeWeight = 1.2;
      let fillOpacity = isSatellite ? 0.34 : 0.44;

      if (mapMode === 'rent') {
        const heat = getRentHeatmapStyle(avgRent);
        fillColor = isHovered ? heat.hover : heat.fill;
        fillOpacity = avgRent > 0 ? (isSatellite ? 0.56 : 0.66) : isSatellite ? 0.22 : 0.32;
        if (isSelected || isHovered) {
          strokeColor = '#4169F5';
          strokeWeight = isSelected ? 2.8 : 2.2;
        }
      } else {
        const palette = DISTRICT_ATLAS_COLORS[slug] || {
          fill: '#E2E8F0',
          hover: '#CBD5E1',
        };
        fillColor = isSelected ? '#4169F5' : isHovered ? palette.hover : palette.fill;
        fillOpacity = isSelected
          ? isZoomedIntoDistrict
            ? 0.2
            : 0.54
          : isHovered
            ? 0.54
            : isSatellite
              ? 0.3
              : 0.42;
        strokeColor = isSelected
          ? '#FFFFFF'
          : isHovered
            ? '#4169F5'
            : isSatellite
              ? 'rgba(255,255,255,0.85)'
              : '#334155';
        strokeWeight = isSelected ? 2.8 : isHovered ? 2.1 : 1.15;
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

      // When zoomed in to a district and rendering block pins, fade the central district badge slightly or lift it out of the way
      if (isZoomedIntoDistrict && isSelected) {
        label.setZIndexOffset(50);
      } else if (isSelected) {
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
        el.style.opacity = isZoomedIntoDistrict && isSelected ? '0.28' : '1';

        let badge = el.querySelector('.odisha-district-badge') as HTMLDivElement | null;
        if (!badge) {
          badge = document.createElement('div');
          badge.className = 'odisha-district-badge';
          el.appendChild(badge);
        }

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

        if (isSelected) {
          badge.style.backgroundColor = '#101B35';
          badge.style.color = '#FFFFFF';
          badge.style.border = '1.5px solid #4169F5';
          badge.style.boxShadow = '0 3px 10px rgba(65, 105, 245, 0.35)';
        } else if (isHovered) {
          badge.style.backgroundColor = '#FFFFFF';
          badge.style.color = '#4169F5';
          badge.style.border = '1.5px solid #F28A35';
          badge.style.boxShadow = '0 3px 10px rgba(16, 27, 53, 0.2)';
        } else {
          badge.style.backgroundColor = isSatellite
            ? 'rgba(16, 27, 53, 0.82)'
            : 'rgba(255, 255, 255, 0.92)';
          badge.style.color = isSatellite ? '#F8FAFC' : '#17233D';
          badge.style.border = isSatellite
            ? '1px solid rgba(255, 255, 255, 0.35)'
            : '1px solid rgba(65, 105, 245, 0.25)';
          badge.style.boxShadow = '0 1px 3px rgba(16, 27, 53, 0.14)';
        }

        if (hasListings) {
          const dot = document.createElement('span');
          dot.style.display = 'inline-block';
          dot.style.width = '6px';
          dot.style.height = '6px';
          dot.style.borderRadius = '9999px';
          dot.style.flexShrink = '0';
          dot.style.backgroundColor = isSelected ? '#16B8A6' : '#F28A35';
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
          metricNode.style.color = isSelected ? '#16B8A6' : '#C26216';
          badge.appendChild(metricNode);
        } else if (hasListings) {
          const countNode = document.createElement('span');
          countNode.textContent = `${count}`;
          countNode.style.fontFamily = 'var(--font-mono, monospace)';
          countNode.style.fontSize = '8.5px';
          countNode.style.padding = '0 3px';
          countNode.style.borderRadius = '4px';
          countNode.style.backgroundColor = isSelected
            ? 'rgba(65, 105, 245, 0.35)'
            : 'rgba(242, 138, 53, 0.14)';
          countNode.style.color = isSelected ? '#FFFFFF' : '#C26216';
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
    activeDistrictSlug,
    hoveredSlug,
    currentZoom,
    isZoomedIntoDistrict,
  ]);

  // Render Interactive Block Pins inside the zoomed-in District
  const blockCoordinates = useMemo(
    () => (selectedGeo ? computeDistrictBlockCoordinates(selectedGeo) : []),
    [selectedGeo]
  );

  useEffect(() => {
    const group = blockMarkersGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();
    if (!isZoomedIntoDistrict || !selectedGeo) return;

    blockCoordinates.forEach(({ block, latLng }) => {
      const key = `${selectedGeo.district.slug}::${block.slug}`;
      const blockCount = countsByDistrictBlock[key] || 0;
      const isSelectedBlock = activeBlockSlug === block.slug;

      const markerEl = document.createElement('div');
      markerEl.style.display = 'inline-flex';
      markerEl.style.alignItems = 'center';
      markerEl.style.gap = '4px';
      markerEl.style.transform = 'translate(-50%, -50%)';
      markerEl.style.whiteSpace = 'nowrap';
      markerEl.style.borderRadius = '6px';
      markerEl.style.padding = isSelectedBlock ? '3px 7px' : '2px 6px';
      markerEl.style.fontFamily = 'var(--font-sans, sans-serif)';
      markerEl.style.fontSize = isSelectedBlock ? '10.5px' : '9.5px';
      markerEl.style.fontWeight = isSelectedBlock || blockCount > 0 ? '700' : '600';
      markerEl.style.cursor = 'pointer';
      markerEl.style.backgroundColor = isSelectedBlock ? '#F28A35' : '#FFFFFF';
      markerEl.style.color = isSelectedBlock ? '#FFFFFF' : '#17233D';
      markerEl.style.border = isSelectedBlock
        ? '1.5px solid #FFFFFF'
        : blockCount > 0
          ? '1.5px solid #16B8A6'
          : '1px solid rgba(65, 105, 245, 0.35)';
      markerEl.style.boxShadow = isSelectedBlock
        ? '0 4px 12px rgba(242, 138, 53, 0.45)'
        : '0 2px 6px rgba(16, 27, 53, 0.18)';

      const dot = document.createElement('span');
      dot.style.width = '5px';
      dot.style.height = '5px';
      dot.style.borderRadius = '9999px';
      dot.style.backgroundColor = isSelectedBlock
        ? '#FFFFFF'
        : blockCount > 0
          ? '#16B8A6'
          : '#94A3B8';
      markerEl.appendChild(dot);

      const labelSpan = document.createElement('span');
      labelSpan.textContent = block.name;
      markerEl.appendChild(labelSpan);

      if (blockCount > 0) {
        const cntSpan = document.createElement('span');
        cntSpan.textContent = String(blockCount);
        cntSpan.style.fontFamily = 'var(--font-mono, monospace)';
        cntSpan.style.fontSize = '8.5px';
        cntSpan.style.padding = '0 3px';
        cntSpan.style.borderRadius = '4px';
        cntSpan.style.backgroundColor = isSelectedBlock
          ? 'rgba(255,255,255,0.25)'
          : 'rgba(22,184,166,0.16)';
        cntSpan.style.color = isSelectedBlock ? '#FFFFFF' : '#0F9687';
        markerEl.appendChild(cntSpan);
      }

      const marker = L.marker(latLng, {
        interactive: true,
        zIndexOffset: isSelectedBlock ? 990 : blockCount > 0 ? 750 : 620,
        icon: L.divIcon({
          className: 'odisha-block-pin-wrap',
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          html: markerEl,
        }),
      });

      marker.on('click', () => {
        setInternalBlockSlug(block.slug);
        if (onSelectBlockRef.current) {
          onSelectBlockRef.current(selectedGeo.district, block);
        }
        if (navigateOnBlockSelectRef.current) {
          navigate(`/odisha/${selectedGeo.district.slug}/${block.slug}`);
        }
      });

      marker.addTo(group);
    });
  }, [
    isZoomedIntoDistrict,
    selectedGeo,
    blockCoordinates,
    countsByDistrictBlock,
    activeBlockSlug,
    navigate,
  ]);

  const handleSelectDistrictFromDropdown = (slug: string) => {
    const geo = geoPolygons.find((g) => g.district.slug === slug);
    if (geo) handleDistrictActivation(geo);
  };

  const handleBlockClick = (block: OdishaBlock) => {
    if (!selectedGeo) return;
    const nextSlug = activeBlockSlug === block.slug ? '' : block.slug;
    setInternalBlockSlug(nextSlug);
    if (!isZoomedIntoDistrict) {
      focusDistrictBounds(selectedGeo);
    }
    if (onSelectBlock) {
      onSelectBlock(selectedGeo.district, nextSlug ? block : null);
    }
    if (nextSlug && navigateOnBlockSelect) {
      navigate(`/odisha/${selectedGeo.district.slug}/${nextSlug}`);
    }
  };

  const handleZoomIn = () => mapRef.current?.zoomIn(0.5);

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
    setInternalBlockSlug('');
    setIsZoomedIntoDistrict(false);
    if (onResetZoom) onResetZoom();
  };

  const filteredBlocks = useMemo(() => {
    if (!selectedGeo) return [];
    const q = blockSearch.trim().toLowerCase();
    if (!q) return selectedGeo.district.blocks;
    return selectedGeo.district.blocks.filter((b) => b.name.toLowerCase().includes(q));
  }, [selectedGeo, blockSearch]);

  const activeDistrictObj = selectedGeo?.district;
  const activeBlockObj = activeDistrictObj?.blocks.find((b) => b.slug === activeBlockSlug) || null;
  const activeBlockCount = activeDistrictObj && activeBlockObj
    ? countsByDistrictBlock[`${activeDistrictObj.slug}::${activeBlockObj.slug}`] || 0
    : 0;

  return (
    <div className="surface-architectural flex flex-col justify-between rounded-[16px] p-4 sm:p-6">
      {/* Header + Mode Switch + Quick District Selector + Zoom */}
      <div className="flex flex-col gap-3 border-b border-[#17233D]/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0F9687]">
              {realtimeLive ? 'Live Real-Time District & Block Counts' : 'Odisha Geo Selection Map'}
            </span>
          </div>
          <h3 className="mt-0.5 font-display text-[17px] sm:text-[19px] font-bold text-[#17233D]">
            All 30 Districts &amp; 314 Blocks of Odisha
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Jump to district"
            value={activeDistrictSlug}
            onChange={(e) => handleSelectDistrictFromDropdown(e.target.value)}
            className="rounded-lg border border-[#17233D]/15 bg-[#F7F8FE] px-2.5 py-1.5 text-[12px] font-semibold text-[#17233D] focus:border-[#4169F5] focus:outline-none"
          >
            {ODISHA_DISTRICTS.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name} ({countsByDistrict[d.slug] || 0})
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Map coloring mode"
            className="inline-flex items-center rounded-lg border border-[#17233D]/12 bg-[#F1F2FC] p-0.5"
          >
            <button
              type="button"
              aria-pressed={mapMode === 'count'}
              onClick={() => setMapMode('count')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mapMode === 'count'
                  ? 'bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white shadow-xs'
                  : 'text-[#17233D] hover:text-[#4169F5]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Property Count</span>
            </button>
            <button
              type="button"
              aria-pressed={mapMode === 'rent'}
              onClick={() => setMapMode('rent')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mapMode === 'rent'
                  ? 'bg-[#F28A35] text-white shadow-xs'
                  : 'text-[#17233D] hover:text-[#F28A35]'
              }`}
            >
              <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Avg. Rent</span>
            </button>
          </div>

          <div className="inline-flex items-center rounded-lg border border-[#17233D]/12 bg-[#F7F8FE] p-0.5">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in map"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#17233D] hover:bg-white transition-colors"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={currentZoom <= baseZoomRef.current + 0.05}
              aria-label="Zoom out map"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#17233D] hover:bg-white disabled:opacity-40 transition-colors"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset map view"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#17233D] hover:bg-white transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Real-Time Interactive Map Filters (Property Type & Price Range) */}
      <div className="mt-3 rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4169F5]">
            <Filter className="h-3.5 w-3.5 text-[#16B8A6]" aria-hidden="true" />
            <span>Real-Time Map Filters</span>
          </div>
          <div className="flex items-center gap-2.5 text-[12px]">
            <span className="font-mono font-semibold text-[#17233D] tabular-nums">
              {filteredRentals.length} of {activeRentals.length} matching
            </span>
            {hasActiveAttributeFilters && (
              <button
                type="button"
                onClick={() => {
                  setPropertyTypeFilter('all');
                  setMinRentInput('');
                  setMaxRentInput('');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F28A35] hover:underline"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <select
              aria-label="Filter map by property type"
              value={propertyTypeFilter}
              onChange={(e) => setPropertyTypeFilter(e.target.value)}
              className="w-full rounded-lg border border-[#17233D]/12 bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#17233D] focus:border-[#4169F5] focus:outline-none"
            >
              {MAP_PROPERTY_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:col-span-7">
            <input
              type="number"
              min={0}
              step={500}
              value={minRentInput}
              onChange={(e) => setMinRentInput(e.target.value)}
              placeholder="Min ₹/mo"
              aria-label="Minimum monthly rent"
              className="w-full rounded-lg border border-[#17233D]/12 bg-white px-2.5 py-1.5 text-[12px] font-mono text-[#17233D] placeholder:font-sans placeholder:text-[#718096] focus:border-[#4169F5] focus:outline-none"
            />
            <span className="text-[12px] text-[#718096]">–</span>
            <input
              type="number"
              min={0}
              step={500}
              value={maxRentInput}
              onChange={(e) => setMaxRentInput(e.target.value)}
              placeholder="Max ₹/mo"
              aria-label="Maximum monthly rent"
              className="w-full rounded-lg border border-[#17233D]/12 bg-white px-2.5 py-1.5 text-[12px] font-mono text-[#17233D] placeholder:font-sans placeholder:text-[#718096] focus:border-[#4169F5] focus:outline-none"
            />
          </div>
        </div>

        {/* Budget Quick Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {MAP_BUDGET_PRESETS.map((preset) => {
            const isSelected =
              parsedMinRent === preset.min && parsedMaxRent === preset.max;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setMinRentInput(preset.min !== null ? String(preset.min) : '');
                  setMaxRentInput(preset.max !== null ? String(preset.max) : '');
                }}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'border-transparent bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white'
                    : 'border-[#17233D]/10 bg-white text-[#17233D] hover:border-[#4169F5]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Hovered / Selected District & Block Strip */}
      {displayGeo && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#17233D]/10 bg-[#F7F8FE] px-3.5 py-2 text-[12px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold text-[#4169F5]">
              {displayGeo.district.name}
            </span>
            {activeBlockObj && displayGeo.district.slug === activeDistrictSlug && (
              <>
                <span className="text-[#718096]">/</span>
                <span className="font-semibold text-[#F28A35]">
                  {activeBlockObj.name} Block
                </span>
              </>
            )}
            <span className="text-[#718096]">·</span>
            <span className="text-[#718096]">{displayGeo.district.region} Odisha</span>
          </div>
          <div className="font-mono font-semibold text-[#17233D] tabular-nums">
            {activeBlockObj && displayGeo.district.slug === activeDistrictSlug ? (
              <span>
                {activeBlockCount} in block · {displayCount} in district
              </span>
            ) : mapMode === 'rent' && displayAvgRent > 0 ? (
              <span>
                Avg {formatINR(displayAvgRent)}/mo ({displayCount}{' '}
                {displayCount === 1 ? 'listing' : 'listings'})
              </span>
            ) : (
              <span>
                {displayCount} active {displayCount === 1 ? 'listing' : 'listings'} ·{' '}
                {displayGeo.district.blocks.length} blocks
              </span>
            )}
          </div>
        </div>
      )}

      {/* Interactive Leaflet Map Viewport */}
      <div className="relative isolate my-3.5 h-[430px] sm:h-[460px] w-full overflow-hidden rounded-[14px] border border-[#17233D]/12 bg-[#E6F2FA]">
        <div
          role="group"
          aria-label="Map background layer"
          className="pointer-events-auto absolute left-3 top-3 z-[800] inline-flex items-center rounded-lg border border-[#17233D]/12 bg-white/95 p-0.5 shadow-sm backdrop-blur-xs"
        >
          {(['topo', 'satellite', 'terrain'] as BasemapStyle[]).map((styleKey) => (
            <button
              key={styleKey}
              type="button"
              aria-pressed={basemapStyle === styleKey}
              onClick={() => setBasemapStyle(styleKey)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                basemapStyle === styleKey
                  ? 'bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white'
                  : 'text-[#17233D] hover:bg-[#F1F2FC]'
              }`}
            >
              {BASEMAP_LAYERS[styleKey].label}
            </button>
          ))}
        </div>

        {isZoomedIntoDistrict && activeDistrictObj && (
          <div className="pointer-events-auto absolute right-3 top-3 z-[800] flex items-center gap-2 rounded-lg border border-[#17233D]/12 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#17233D] shadow-sm backdrop-blur-xs">
            <span className="text-[#4169F5]">
              {activeDistrictObj.name} ({activeDistrictObj.blocks.length} blocks)
            </span>
            <span className="text-[#17233D]/25">|</span>
            <button
              type="button"
              onClick={handleReset}
              className="text-[#F28A35] hover:underline"
            >
              All Odisha
            </button>
          </div>
        )}

        <div
          ref={containerRef}
          aria-label="Interactive 30-district and 314-block Leaflet map of Odisha"
          className="h-full w-full [&_.leaflet-container]:bg-[#DCECF7]"
        />
      </div>

      {/* Interactive Block & ULB Selection Drawer for Selected District */}
      {showInlineBlockDrawer && activeDistrictObj && (
        <div className="mb-3 rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-3.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F9687]">
                Interactive Block Selector · {activeDistrictObj.name} District
              </p>
              <p className="text-[12px] text-[#718096]">
                Click any block on the map or below to filter real-time rentals in{' '}
                {activeDistrictObj.name}.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-44 sm:w-48">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={blockSearch}
                  onChange={(e) => setBlockSearch(e.target.value)}
                  placeholder="Filter blocks..."
                  aria-label="Filter blocks in selected district"
                  className="w-full rounded-lg border border-[#17233D]/12 bg-white py-1.5 pl-8 pr-2.5 text-[12px] text-[#17233D] placeholder:text-[#718096] focus:border-[#4169F5] focus:outline-none"
                />
              </div>

              <Link
                to={(() => {
                  const base = activeBlockObj
                    ? `/odisha/${activeDistrictObj.slug}/${activeBlockObj.slug}`
                    : `/odisha/${activeDistrictObj.slug}`;
                  const qs = new URLSearchParams();
                  if (propertyTypeFilter === 'cat:residential') qs.set('category', 'residential');
                  if (propertyTypeFilter === 'cat:commercial') qs.set('category', 'commercial');
                  if (parsedMinRent !== null) qs.set('minRent', String(parsedMinRent));
                  if (parsedMaxRent !== null) qs.set('maxRent', String(parsedMaxRent));
                  const qStr = qs.toString();
                  return qStr ? `${base}?${qStr}` : base;
                })()}
                className="btn-gradient-primary inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap shrink-0"
              >
                <span>{activeBlockObj ? `Browse ${activeBlockObj.name}` : 'Explore District'}</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-2.5 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1">
            {filteredBlocks.map((b) => {
              const cnt = countsByDistrictBlock[`${activeDistrictObj.slug}::${b.slug}`] || 0;
              const isSelected = activeBlockSlug === b.slug;
              return (
                <button
                  key={b.slug}
                  type="button"
                  onClick={() => handleBlockClick(b)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] font-medium transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border-[#F28A35] bg-[#F28A35] text-white shadow-xs'
                      : cnt > 0
                        ? 'border-[#16B8A6]/40 bg-white text-[#17233D] hover:border-[#4169F5]'
                        : 'border-[#17233D]/10 bg-white/85 text-[#17233D] hover:border-[#4169F5]'
                  }`}
                >
                  <MapPin
                    className={`h-3 w-3 shrink-0 ${
                      isSelected ? 'text-white' : cnt > 0 ? 'text-[#16B8A6]' : 'text-[#718096]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{b.name}</span>
                  <span
                    className={`rounded px-1 font-mono text-[10px] font-bold tabular-nums ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : cnt > 0
                          ? 'bg-[#16B8A6]/15 text-[#0F9687]'
                          : 'bg-[#F1F2FC] text-[#718096]'
                    }`}
                  >
                    {cnt}
                  </span>
                </button>
              );
            })}
            {filteredBlocks.length === 0 && (
              <span className="text-[12px] text-[#718096]">No matching block found.</span>
            )}
          </div>

          {activeDistrictObj.ulbs.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#17233D]/10 pt-2 text-[11px] text-[#718096]">
              <Building2 className="h-3.5 w-3.5 text-[#4169F5]" aria-hidden="true" />
              <span className="font-semibold text-[#17233D]">Urban Bodies:</span>
              {activeDistrictObj.ulbs.map((u) => (
                <Link
                  key={u.name}
                  to={`/odisha/${activeDistrictObj.slug}?ulb=${encodeURIComponent(u.name)}`}
                  className="rounded border border-[#17233D]/10 bg-white px-2 py-0.5 text-[11px] font-medium text-[#17233D] hover:border-[#4169F5] hover:text-[#4169F5]"
                >
                  {u.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dynamic Legend */}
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
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#4169F5]" aria-hidden="true" />
              Selected district
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#F28A35]" aria-hidden="true" />
              Selected block / Active rentals
            </span>
          </div>
        )}

        <span className="text-[11px] text-[#718096]">
          {isZoomedIntoDistrict
            ? 'Click any block marker inside the district to filter'
            : 'Click any district to zoom in & select its blocks'}
        </span>
      </div>
    </div>
  );
};
