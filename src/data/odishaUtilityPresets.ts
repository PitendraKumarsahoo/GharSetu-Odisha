import { ODISHA_DISTRICTS, OdishaDistrict } from './odishaGeography';

export type OdishaDiscomCode = 'TPCODL' | 'TPNODL' | 'TPWODL' | 'TPSODL';

export type UtilityUsageProfile = 'single' | 'family_standard' | 'family_ac' | 'commercial';

export interface OdishaDiscomInfo {
  code: OdishaDiscomCode;
  name: string;
  zoneLabel: string;
  tariffNote: string;
}

export interface OdishaDistrictCostProfile {
  districtSlug: string;
  districtName: string;
  region: OdishaDistrict['region'];
  discom: OdishaDiscomInfo;
  waterSupplier: string;
  gasSupplier: string;
  tierMultiplier: number; // reflects city vs district town service pricing
  typical2BhkRent: number;
  typicalSqFtPrice: number; // ₹ per sq ft indicative residential benchmark
  avgElectricityRatePerUnit: number; // blended OERC slab rate ₹/kWh
}

export interface RegionalUtilityBreakdown {
  electricity: number;
  electricityUnits: number;
  water: number;
  cookingGas: number;
  broadbandAndBackup: number;
  total: number;
  discomCode: OdishaDiscomCode;
  waterSupplier: string;
  gasSupplier: string;
}

export const ODISHA_DISCOMS: Record<OdishaDiscomCode, OdishaDiscomInfo> = {
  TPCODL: {
    code: 'TPCODL',
    name: 'TP Central Odisha Distribution Ltd.',
    zoneLabel: 'Central & Capital Zone',
    tariffNote: 'OERC domestic slabs ₹3.00–₹6.20/unit + fixed charge',
  },
  TPNODL: {
    code: 'TPNODL',
    name: 'TP Northern Odisha Distribution Ltd.',
    zoneLabel: 'Northern Coastal Zone',
    tariffNote: 'OERC domestic slabs ₹3.00–₹6.20/unit + fixed charge',
  },
  TPWODL: {
    code: 'TPWODL',
    name: 'TP Western Odisha Distribution Ltd.',
    zoneLabel: 'Western Industrial Zone',
    tariffNote: 'OERC domestic slabs ₹3.00–₹6.20/unit + summer peak factor',
  },
  TPSODL: {
    code: 'TPSODL',
    name: 'TP Southern Odisha Distribution Ltd.',
    zoneLabel: 'Southern Coastal & Plateau Zone',
    tariffNote: 'OERC domestic slabs ₹3.00–₹6.20/unit + fixed charge',
  },
};

const DISTRICT_DISCOM_MAP: Record<string, OdishaDiscomCode> = {
  // TPCODL
  khordha: 'TPCODL',
  cuttack: 'TPCODL',
  puri: 'TPCODL',
  nayagarh: 'TPCODL',
  kendrapara: 'TPCODL',
  jagatsinghpur: 'TPCODL',
  angul: 'TPCODL',
  dhenkanal: 'TPCODL',
  // TPNODL
  balasore: 'TPNODL',
  bhadrak: 'TPNODL',
  jajpur: 'TPNODL',
  keonjhar: 'TPNODL',
  mayurbhanj: 'TPNODL',
  // TPWODL
  sundargarh: 'TPWODL',
  jharsuguda: 'TPWODL',
  sambalpur: 'TPWODL',
  bargarh: 'TPWODL',
  deogarh: 'TPWODL',
  balangir: 'TPWODL',
  nuapada: 'TPWODL',
  kalahandi: 'TPWODL',
  subarnapur: 'TPWODL',
  // TPSODL
  ganjam: 'TPSODL',
  gajapati: 'TPSODL',
  kandhamal: 'TPSODL',
  boudh: 'TPSODL',
  rayagada: 'TPSODL',
  koraput: 'TPSODL',
  nabarangpur: 'TPSODL',
  malkangiri: 'TPSODL',
};

const MAJOR_CITY_DISTRICTS = new Set(['khordha', 'cuttack', 'sundargarh', 'sambalpur', 'ganjam', 'puri']);
const INDUSTRIAL_CORRIDOR_DISTRICTS = new Set(['angul', 'jharsuguda', 'jajpur', 'balasore', 'keonjhar']);
const PIPED_GAS_DISTRICTS = new Set(['khordha', 'cuttack', 'sundargarh', 'angul', 'sambalpur']);
const WATCO_URBAN_DISTRICTS = new Set(['khordha', 'cuttack', 'puri', 'ganjam']);

const DISTRICT_RENT_BENCHMARKS: Record<string, { rent2Bhk: number; sqFtPrice: number }> = {
  khordha: { rent2Bhk: 15500, sqFtPrice: 5400 },
  cuttack: { rent2Bhk: 12500, sqFtPrice: 4600 },
  puri: { rent2Bhk: 12000, sqFtPrice: 4400 },
  sundargarh: { rent2Bhk: 12500, sqFtPrice: 4300 },
  sambalpur: { rent2Bhk: 11000, sqFtPrice: 4000 },
  ganjam: { rent2Bhk: 10500, sqFtPrice: 3900 },
  balasore: { rent2Bhk: 9500, sqFtPrice: 3600 },
  angul: { rent2Bhk: 10000, sqFtPrice: 3700 },
  jharsuguda: { rent2Bhk: 10500, sqFtPrice: 3800 },
  jajpur: { rent2Bhk: 9000, sqFtPrice: 3400 },
  bhadrak: { rent2Bhk: 8500, sqFtPrice: 3300 },
  mayurbhanj: { rent2Bhk: 8500, sqFtPrice: 3300 },
  keonjhar: { rent2Bhk: 9000, sqFtPrice: 3400 },
  dhenkanal: { rent2Bhk: 8500, sqFtPrice: 3300 },
  jagatsinghpur: { rent2Bhk: 9000, sqFtPrice: 3400 },
  kendrapara: { rent2Bhk: 8000, sqFtPrice: 3100 },
  nayagarh: { rent2Bhk: 7500, sqFtPrice: 3000 },
  balangir: { rent2Bhk: 8500, sqFtPrice: 3200 },
  bargarh: { rent2Bhk: 8500, sqFtPrice: 3200 },
  koraput: { rent2Bhk: 8500, sqFtPrice: 3200 },
  rayagada: { rent2Bhk: 8500, sqFtPrice: 3200 },
};

export const UTILITY_PROFILE_META: Record<
  UtilityUsageProfile,
  {
    label: string;
    shortLabel: string;
    unitsPerMonth: number;
    baseWater: number;
    baseGas: number;
    baseBroadband: number;
    notes: string;
  }
> = {
  single: {
    label: 'Single Room / PG / Student',
    shortLabel: 'Room / PG',
    unitsPerMonth: 135,
    baseWater: 200,
    baseGas: 450,
    baseBroadband: 499,
    notes: 'Fan, lights, laptop, shared or compact cooking (~135 kWh/mo)',
  },
  family_standard: {
    label: '2 BHK Family (Non-AC)',
    shortLabel: 'Family Std',
    unitsPerMonth: 270,
    baseWater: 350,
    baseGas: 850,
    baseBroadband: 699,
    notes: 'Fridge, washing machine, geyser & kitchen (~270 kWh/mo)',
  },
  family_ac: {
    label: '2–3 BHK AC / WFH Household',
    shortLabel: 'AC / WFH',
    unitsPerMonth: 470,
    baseWater: 450,
    baseGas: 950,
    baseBroadband: 999,
    notes: '1–2 ACs (evening + summer), WFH workstations (~470 kWh/mo)',
  },
  commercial: {
    label: 'Commercial Shop / Office',
    shortLabel: 'Commercial',
    unitsPerMonth: 720,
    baseWater: 600,
    baseGas: 0,
    baseBroadband: 1199,
    notes: 'Commercial tariff lighting, AC, POS & fiber (~720 kWh/mo)',
  },
};

export function getOdishaDistrictCostProfile(districtSlug?: string): OdishaDistrictCostProfile {
  const slug = (districtSlug || 'khordha').toLowerCase();
  const district =
    ODISHA_DISTRICTS.find((d) => d.slug === slug) ||
    ODISHA_DISTRICTS.find((d) => d.slug === 'khordha') ||
    ODISHA_DISTRICTS[0];

  const discomCode = DISTRICT_DISCOM_MAP[district.slug] || 'TPCODL';
  const discom = ODISHA_DISCOMS[discomCode];

  const isMajorCity = MAJOR_CITY_DISTRICTS.has(district.slug);
  const isIndustrial = INDUSTRIAL_CORRIDOR_DISTRICTS.has(district.slug);
  const tierMultiplier = isMajorCity ? 1.08 : isIndustrial ? 1.0 : 0.9;

  const waterSupplier = WATCO_URBAN_DISTRICTS.has(district.slug)
    ? 'WATCO / Municipal Supply'
    : `${district.headquarters} ULB / Borewell`;

  const gasSupplier = PIPED_GAS_DISTRICTS.has(district.slug)
    ? 'GAIL PNG / Indane LPG'
    : 'Domestic LPG Cylinder';

  const bench = DISTRICT_RENT_BENCHMARKS[district.slug] || {
    rent2Bhk: 7500,
    sqFtPrice: 2950,
  };

  return {
    districtSlug: district.slug,
    districtName: district.name,
    region: district.region,
    discom,
    waterSupplier,
    gasSupplier,
    tierMultiplier,
    typical2BhkRent: bench.rent2Bhk,
    typicalSqFtPrice: bench.sqFtPrice,
    avgElectricityRatePerUnit: isMajorCity ? 5.15 : 4.85,
  };
}

/**
 * Estimates Odisha regional monthly electricity tariff using OERC slab structure:
 * - First 50 units: ₹3.00/u
 * - 51–200 units: ₹4.80/u
 * - 201–400 units: ₹5.80/u
 * - Above 400 units: ₹6.20/u
 * Commercial profile applies commercial tariff (~₹6.60/u blended + demand charge).
 */
export function estimateOdishaElectricityBill(
  units: number,
  profile: UtilityUsageProfile,
  discomCode: OdishaDiscomCode
): number {
  const safeUnits = Math.max(0, units);
  if (safeUnits === 0) return 0;

  if (profile === 'commercial') {
    const fixedCharge = 220;
    return Math.round((fixedCharge + safeUnits * 6.55) / 10) * 10;
  }

  let bill = 65; // OERC domestic fixed + meter rent + duty
  let rem = safeUnits;

  const slab1 = Math.min(50, rem);
  bill += slab1 * 3.0;
  rem -= slab1;

  if (rem > 0) {
    const slab2 = Math.min(150, rem);
    bill += slab2 * 4.8;
    rem -= slab2;
  }
  if (rem > 0) {
    const slab3 = Math.min(200, rem);
    bill += slab3 * 5.8;
    rem -= slab3;
  }
  if (rem > 0) {
    bill += rem * 6.2;
  }

  // Western/Central summer cooling load adjustment
  const regionalFactor = discomCode === 'TPWODL' ? 1.04 : discomCode === 'TPCODL' ? 1.02 : 1.0;
  return Math.round((bill * regionalFactor) / 10) * 10;
}

export function computeOdishaUtilityBreakdown(options: {
  districtSlug?: string;
  profile: UtilityUsageProfile;
  electricityIncluded?: boolean;
  waterIncluded?: boolean;
}): RegionalUtilityBreakdown {
  const costProfile = getOdishaDistrictCostProfile(options.districtSlug);
  const preset = UTILITY_PROFILE_META[options.profile];

  const electricityUnits = options.electricityIncluded ? 0 : preset.unitsPerMonth;
  const electricity = options.electricityIncluded
    ? 0
    : estimateOdishaElectricityBill(
        preset.unitsPerMonth,
        options.profile,
        costProfile.discom.code
      );

  const water = options.waterIncluded
    ? 0
    : Math.round((preset.baseWater * costProfile.tierMultiplier) / 10) * 10;

  const cookingGas =
    options.profile === 'commercial'
      ? 0
      : Math.round((preset.baseGas * (PIPED_GAS_DISTRICTS.has(costProfile.districtSlug) ? 0.94 : 1.0)) / 10) * 10;

  const broadbandAndBackup =
    Math.round((preset.baseBroadband * (costProfile.tierMultiplier > 1 ? 1.0 : 0.95)) / 10) * 10;

  return {
    electricity,
    electricityUnits,
    water,
    cookingGas,
    broadbandAndBackup,
    total: electricity + water + cookingGas + broadbandAndBackup,
    discomCode: costProfile.discom.code,
    waterSupplier: costProfile.waterSupplier,
    gasSupplier: costProfile.gasSupplier,
  };
}
