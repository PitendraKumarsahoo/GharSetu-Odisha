import { ODISHA_DISTRICTS, OdishaDistrict } from '../data/odishaGeography';
import odishaDistrictsGeo from '../data/odishaDistrictsGeo.json';

export interface Point2D {
  x: number;
  y: number;
}

export type LeafletLatLng = [number, number];
export type LeafletPolygonRings = LeafletLatLng[][] | LeafletLatLng[][][];

export interface DistrictGeoPolygon {
  district: OdishaDistrict;
  latLngs: LeafletPolygonRings;
  bounds: [[number, number], [number, number]];
  center: [number, number];
}

interface RawGeoFeature {
  type: 'Feature';
  properties: {
    slug: string;
    name: string;
  };
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'MultiPolygon'; coordinates: number[][][][] };
}

interface RawGeoCollection {
  type: 'FeatureCollection';
  features: RawGeoFeature[];
}

// Slight optical label center refinements only for tight coastal/delta districts
const LABEL_CENTER_NUDGE: Record<string, [number, number]> = {
  khordha: [0.06, -0.05],
  puri: [-0.06, 0.05],
  jagatsinghpur: [-0.02, 0.03],
  kendrapara: [0.03, 0.04],
  bhadrak: [0.03, 0.04],
  jajpur: [-0.02, -0.05],
  cuttack: [0.04, 0.02],
  nayagarh: [-0.02, -0.04],
};

function computeRingAreaCentroid(ring: number[][]): {
  area: number;
  lat: number;
  lng: number;
} {
  if (ring.length === 0) return { area: 0, lat: 20.25, lng: 84.5 };
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  area *= 0.5;
  if (Math.abs(area) < 1e-9) {
    const sx = ring.reduce((sum, pt) => sum + pt[0], 0) / ring.length;
    const sy = ring.reduce((sum, pt) => sum + pt[1], 0) / ring.length;
    return { area: 0, lat: sy, lng: sx };
  }
  return {
    area: Math.abs(area),
    lat: cy / (6 * area),
    lng: cx / (6 * area),
  };
}

function toLatLngRing(ring: number[][]): LeafletLatLng[] {
  return ring.map(([lng, lat]) => [lat, lng]);
}

let cachedGeoPolygons: DistrictGeoPolygon[] | null = null;
let cachedOdishaBounds: [[number, number], [number, number]] | null = null;

function buildAllGeometries(): {
  polygons: DistrictGeoPolygon[];
  bounds: [[number, number], [number, number]];
} {
  const collection = odishaDistrictsGeo as RawGeoCollection;
  const featureBySlug = new Map<string, RawGeoFeature>();
  for (const f of collection.features) {
    featureBySlug.set(f.properties.slug, f);
  }

  let stateMinLat = Infinity;
  let stateMaxLat = -Infinity;
  let stateMinLng = Infinity;
  let stateMaxLng = -Infinity;

  const polygons: DistrictGeoPolygon[] = ODISHA_DISTRICTS.map((dist) => {
    const feature = featureBySlug.get(dist.slug);
    if (!feature) {
      const fallbackRing: LeafletLatLng[] = [
        [dist.lat - 0.18, dist.lng - 0.18],
        [dist.lat + 0.18, dist.lng - 0.18],
        [dist.lat + 0.18, dist.lng + 0.18],
        [dist.lat - 0.18, dist.lng + 0.18],
      ];
      return {
        district: dist,
        latLngs: [fallbackRing],
        bounds: [
          [dist.lat - 0.18, dist.lng - 0.18],
          [dist.lat + 0.18, dist.lng + 0.18],
        ],
        center: [dist.lat, dist.lng],
      };
    }

    let latLngs: LeafletPolygonRings;
    const outerRings: number[][][] = [];

    if (feature.geometry.type === 'Polygon') {
      latLngs = feature.geometry.coordinates.map(toLatLngRing);
      if (feature.geometry.coordinates[0]) {
        outerRings.push(feature.geometry.coordinates[0]);
      }
    } else {
      latLngs = feature.geometry.coordinates.map((poly) => poly.map(toLatLngRing));
      for (const poly of feature.geometry.coordinates) {
        if (poly[0]) outerRings.push(poly[0]);
      }
    }

    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLng = Infinity;
    let maxLng = -Infinity;

    for (const ring of outerRings) {
      for (const [lng, lat] of ring) {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      }
    }

    if (minLat < stateMinLat) stateMinLat = minLat;
    if (maxLat > stateMaxLat) stateMaxLat = maxLat;
    if (minLng < stateMinLng) stateMinLng = minLng;
    if (maxLng > stateMaxLng) stateMaxLng = maxLng;

    let bestCenter = computeRingAreaCentroid(outerRings[0] || []);
    for (let i = 1; i < outerRings.length; i++) {
      const candidate = computeRingAreaCentroid(outerRings[i]);
      if (candidate.area > bestCenter.area) {
        bestCenter = candidate;
      }
    }

    const nudge = LABEL_CENTER_NUDGE[dist.slug];
    const center: [number, number] = [
      Number((bestCenter.lat + (nudge ? nudge[0] : 0)).toFixed(4)),
      Number((bestCenter.lng + (nudge ? nudge[1] : 0)).toFixed(4)),
    ];

    return {
      district: dist,
      latLngs,
      bounds: [
        [minLat, minLng],
        [maxLat, maxLng],
      ],
      center,
    };
  });

  const bounds: [[number, number], [number, number]] = [
    [Number.isFinite(stateMinLat) ? stateMinLat : 17.78, Number.isFinite(stateMinLng) ? stateMinLng : 81.3],
    [Number.isFinite(stateMaxLat) ? stateMaxLat : 22.58, Number.isFinite(stateMaxLng) ? stateMaxLng : 87.52],
  ];

  return { polygons, bounds };
}

export const ODISHA_GEO_BOUNDS: [[number, number], [number, number]] = (() => {
  if (!cachedOdishaBounds) {
    const built = buildAllGeometries();
    cachedGeoPolygons = built.polygons;
    cachedOdishaBounds = built.bounds;
  }
  return cachedOdishaBounds;
})();

/**
 * Returns authentic real-world GeoJSON district polygons and bounds for all 30 Odisha districts.
 */
export function getOdishaDistrictGeoPolygons(): DistrictGeoPolygon[] {
  if (!cachedGeoPolygons) {
    const built = buildAllGeometries();
    cachedGeoPolygons = built.polygons;
    cachedOdishaBounds = built.bounds;
  }
  return cachedGeoPolygons;
}
