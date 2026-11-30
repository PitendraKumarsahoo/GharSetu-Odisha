import { ODISHA_DISTRICTS, OdishaDistrict } from '../data/odishaGeography';

export interface Point2D {
  x: number;
  y: number;
}

export interface DistrictRegionGeometry {
  district: OdishaDistrict;
  pathD: string;
  centroid: Point2D;
}

// Detailed Odisha state boundary silhouette aligned to svgX/svgY coordinates in odishaGeography.ts (480x420 viewBox)
export const ODISHA_STATE_BOUNDARY: Point2D[] = [
  { x: 186, y: 40 },  // Sundargarh NW
  { x: 222, y: 36 },  // Sundargarh N
  { x: 256, y: 48 },  // Keonjhar N border
  { x: 294, y: 66 },  // Keonjhar NE dip
  { x: 332, y: 48 },  // Mayurbhanj NW
  { x: 382, y: 42 },  // Mayurbhanj N
  { x: 418, y: 66 },  // Mayurbhanj / Balasore NE
  { x: 438, y: 98 },  // Balasore N coast
  { x: 428, y: 132 }, // Balasore / Bhadrak coast
  { x: 416, y: 162 }, // Bhadrak / Kendrapara coast
  { x: 434, y: 192 }, // Kendrapara Dhamra/Bhitarkanika bulge
  { x: 412, y: 220 }, // Jagatsinghpur Paradip coast
  { x: 384, y: 244 }, // Puri Konark coast
  { x: 348, y: 274 }, // Puri / Chilika mouth
  { x: 300, y: 286 }, // Ganjam Gopalpur coast
  { x: 266, y: 306 }, // Ganjam / Gajapati SE
  { x: 236, y: 336 }, // Gajapati S tip
  { x: 204, y: 340 }, // Gajapati / Rayagada border
  { x: 184, y: 324 }, // Rayagada S
  { x: 148, y: 342 }, // Koraput E
  { x: 118, y: 364 }, // Koraput S
  { x: 86, y: 392 },  // Malkangiri Motu S tip
  { x: 46, y: 392 },  // Malkangiri SW corner
  { x: 36, y: 356 },  // Malkangiri W
  { x: 58, y: 318 },  // Malkangiri / Koraput W
  { x: 56, y: 278 },  // Nabarangpur W
  { x: 74, y: 248 },  // Nabarangpur / Kalahandi border
  { x: 54, y: 214 },  // Nuapada SW
  { x: 52, y: 178 },  // Nuapada NW
  { x: 88, y: 158 },  // Bargarh W
  { x: 90, y: 122 },  // Bargarh NW
  { x: 128, y: 102 }, // Jharsuguda W
  { x: 156, y: 72 },  // Sundargarh W
];

export const ODISHA_STATE_OUTLINE_D =
  ODISHA_STATE_BOUNDARY.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
  ' Z';

/**
 * Clips a convex/simple polygon against a half-plane: dot(p - mid, normal) <= 0
 * using Sutherland-Hodgman edge clipping.
 */
function clipPolygonHalfPlane(
  polygon: Point2D[],
  mid: Point2D,
  normal: Point2D
): Point2D[] {
  if (polygon.length === 0) return [];
  const inside = (p: Point2D) => (p.x - mid.x) * normal.x + (p.y - mid.y) * normal.y <= 0;
  const intersect = (a: Point2D, b: Point2D): Point2D => {
    const da = (a.x - mid.x) * normal.x + (a.y - mid.y) * normal.y;
    const db = (b.x - mid.x) * normal.x + (b.y - mid.y) * normal.y;
    const denom = da - db;
    if (Math.abs(denom) < 1e-6) return a;
    const t = da / denom;
    return {
      x: a.x + t * (b.x - a.x),
      y: a.y + t * (b.y - a.y),
    };
  };

  const out: Point2D[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const curr = polygon[i];
    const prev = polygon[(i + polygon.length - 1) % polygon.length];
    const currIn = inside(curr);
    const prevIn = inside(prev);
    if (currIn) {
      if (!prevIn) out.push(intersect(prev, curr));
      out.push(curr);
    } else if (prevIn) {
      out.push(intersect(prev, curr));
    }
  }
  return out;
}

function polygonCentroid(pts: Point2D[], fallback: Point2D): Point2D {
  if (pts.length === 0) return fallback;
  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / pts.length, y: sy / pts.length };
}

let cachedGeometries: DistrictRegionGeometry[] | null = null;

/**
 * Generates seamless clipped boundary regions for all 30 Odisha districts
 * anchored at their official svgX/svgY coordinates inside the state border.
 */
export function getOdishaDistrictRegions(): DistrictRegionGeometry[] {
  if (cachedGeometries) return cachedGeometries;

  const regions: DistrictRegionGeometry[] = ODISHA_DISTRICTS.map((dist) => {
    let cell: Point2D[] = [...ODISHA_STATE_BOUNDARY];
    const p1 = { x: dist.svgX, y: dist.svgY };

    for (const other of ODISHA_DISTRICTS) {
      if (other.slug === dist.slug) continue;
      const p2 = { x: other.svgX, y: other.svgY };
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const normal = { x: p2.x - p1.x, y: p2.y - p1.y };
      cell = clipPolygonHalfPlane(cell, mid, normal);
      if (cell.length === 0) break;
    }

    const pathD =
      cell.length >= 3
        ? cell.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z'
        : `M ${p1.x - 8} ${p1.y - 8} L ${p1.x + 8} ${p1.y - 8} L ${p1.x + 8} ${p1.y + 8} L ${p1.x - 8} ${p1.y + 8} Z`;

    return {
      district: dist,
      pathD,
      centroid: polygonCentroid(cell, p1),
    };
  });

  cachedGeometries = regions;
  return regions;
}
