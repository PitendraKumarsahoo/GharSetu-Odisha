import { getDistrictBySlug } from './odishaGeography';
import { PropertyListing } from '../types/marketplace';

export interface CivicLandmarkSet {
  hospital: string;
  hospitalSub: string;
  school: string;
  schoolSub: string;
  transit: string;
  transitSub: string;
  urbanBaseScore: number;
}

const DISTRICT_CIVIC_HUBS: Record<string, CivicLandmarkSet> = {
  khordha: {
    hospital: 'AIIMS Bhubaneswar / Capital Hospital',
    hospitalSub: 'Tertiary & emergency trauma care',
    school: 'KIIT / Sainik School / DAV Chandrasekharpur',
    schoolSub: 'Higher education & CBSE school belt',
    transit: 'Bhubaneswar Jn / Baramunda ISBT / Mo Bus',
    transitSub: 'Rail terminal, airport & CRUT corridor',
    urbanBaseScore: 90,
  },
  cuttack: {
    hospital: 'SCB Medical College & Hospital / Ashwini',
    hospitalSub: 'Premier state referral hospital',
    school: 'Ravenshaw University / Stewart School / NLU',
    schoolSub: 'Millennium City academic hub',
    transit: 'Cuttack Junction / Netaji Bus Terminus',
    transitSub: 'NH-16 rail, CNBT & Mo Bus routes',
    urbanBaseScore: 88,
  },
  puri: {
    hospital: 'District Headquarters Hospital, Puri',
    hospitalSub: '24/7 emergency & maternity unit',
    school: 'Kendriya Vidyalaya / SCS Autonomous College',
    schoolSub: 'Central school & college zone',
    transit: 'Puri Railway Terminal / Malatipatpur Stand',
    transitSub: 'Direct express rail & Bhubaneswar highway',
    urbanBaseScore: 84,
  },
  ganjam: {
    hospital: 'MKCG Medical College & Hospital, Berhampur',
    hospitalSub: 'South Odisha apex medical centre',
    school: 'Berhampur University / IISER / DAV',
    schoolSub: 'Research & CBSE school cluster',
    transit: 'Berhampur Railway Station / Haldiapadar ISBT',
    transitSub: 'East Coast rail & NH-16 corridor',
    urbanBaseScore: 85,
  },
  sundargarh: {
    hospital: 'Ispat General Hospital (IGH), Rourkela',
    hospitalSub: 'Multi-specialty steel city hospital',
    school: 'NIT Rourkela / DPS / Chinmaya Vidyalaya',
    schoolSub: 'National engineering & school hub',
    transit: 'Rourkela Junction / Rourkela Airport',
    transitSub: 'Howrah–Mumbai rail trunk & regional air',
    urbanBaseScore: 86,
  },
  sambalpur: {
    hospital: 'VIMSAR Burla / Sambalpur DHH',
    hospitalSub: 'Western Odisha medical college & ICU',
    school: 'IIM Sambalpur / VSSUT / Sainik School',
    schoolSub: 'Management, tech & CBSE hub',
    transit: 'Sambalpur Junction / Ainthapali Bus Stand',
    transitSub: 'Rail junction & NH-53 express corridor',
    urbanBaseScore: 85,
  },
  balasore: {
    hospital: 'Fakir Mohan Medical College & Hospital',
    hospitalSub: 'North Odisha tertiary referral care',
    school: 'Fakir Mohan University / Kendriya Vidyalaya',
    schoolSub: 'University & CBSE schooling belt',
    transit: 'Balasore Railway Station / Sahadevkhunta',
    transitSub: 'NH-16 coastal rail & bus hub',
    urbanBaseScore: 83,
  },
  jharsuguda: {
    hospital: 'Jharsuguda District HQ & TRL Hospital',
    hospitalSub: 'Emergency & industrial trauma care',
    school: 'DAV Public School / Kendriya Vidyalaya',
    schoolSub: 'Industrial township schooling',
    transit: 'Veer Surendra Sai Airport / Jharsuguda Jn',
    transitSub: 'Regional airport & major rail junction',
    urbanBaseScore: 84,
  },
  angul: {
    hospital: 'Angul District HQ / NALCO Hospital',
    hospitalSub: '24/7 emergency & multi-specialty care',
    school: 'DAV Savitri Jindal / Kendriya Vidyalaya',
    schoolSub: 'Township CBSE & degree colleges',
    transit: 'Angul Railway Station / Talcher Road',
    transitSub: 'NH-55 & industrial rail corridor',
    urbanBaseScore: 81,
  },
  mayurbhanj: {
    hospital: 'PRM Medical College & Hospital, Baripada',
    hospitalSub: 'Medical college & regional ICU',
    school: 'MSCBD University / Kendriya Vidyalaya',
    schoolSub: 'University & residential schools',
    transit: 'Baripada Railway Station / NH-18 Terminus',
    transitSub: 'Rail & interstate bus gateway',
    urbanBaseScore: 80,
  },
  balangir: {
    hospital: 'Bhima Bhoi Medical College & Hospital',
    hospitalSub: 'Medical college & trauma facility',
    school: 'Rajendra University / Kendriya Vidyalaya',
    schoolSub: 'Western Odisha academic centre',
    transit: 'Balangir Railway Station / Titlagarh Jn',
    transitSub: 'Raipur–Vizianagaram rail link',
    urbanBaseScore: 79,
  },
  koraput: {
    hospital: 'Saheed Laxman Nayak Medical College',
    hospitalSub: 'Koraput medical college & referral care',
    school: 'Central University of Odisha / KV Koraput',
    schoolSub: 'Central university & CBSE campus',
    transit: 'Koraput Jn / Jeypore Airport',
    transitSub: 'KK rail line & regional flight hub',
    urbanBaseScore: 78,
  },
  jajpur: {
    hospital: 'Jajpur Road Trauma / District HQ Hospital',
    hospitalSub: 'Highway trauma & specialty care',
    school: 'Vyasanagar Autonomous College / DAV',
    schoolSub: 'Town colleges & English medium schools',
    transit: 'Jajpur Keonjhar Road Railway Station',
    transitSub: 'High-frequency main line & NH-16',
    urbanBaseScore: 82,
  },
  bhadrak: {
    hospital: 'Bhadrak District Headquarters Hospital',
    hospitalSub: '24/7 casualty & diagnostic block',
    school: 'Bhadrak Autonomous College / KV Bhadrak',
    schoolSub: 'Higher education & CBSE campuses',
    transit: 'Bhadrak Railway Station / Charampa',
    transitSub: 'Mainline express station & NH-16',
    urbanBaseScore: 80,
  },
  keonjhar: {
    hospital: 'Dharanidhar Medical College & Hospital',
    hospitalSub: 'Medical college & district trauma care',
    school: 'Dharanidhar University / KV Keonjhar',
    schoolSub: 'University & mining belt schools',
    transit: 'Kendujhargarh Station / NH-20 Bus Hub',
    transitSub: 'Mineral corridor rail & highway hub',
    urbanBaseScore: 78,
  },
  kalahandi: {
    hospital: 'Saheed Rendo Majhi Medical College',
    hospitalSub: 'Bhawanipatna tertiary medical centre',
    school: 'Kalahandi University / DAV Bhawanipatna',
    schoolSub: 'University & CBSE schooling hub',
    transit: 'Bhawanipatna / Kesinga Railway Station',
    transitSub: 'Regional rail & state highway hub',
    urbanBaseScore: 77,
  },
};

export interface ProximityMetric {
  category: 'Hospitals' | 'Schools' | 'Transit Hubs';
  score: number;
  landmark: string;
  subtitle: string;
  distanceKm: number;
  travelMins: number;
}

export interface NeighborhoodScoreReport {
  overallScore: number;
  tierLabel: string;
  summaryText: string;
  metrics: [ProximityMetric, ProximityMetric, ProximityMetric];
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function computeOdishaNeighborhoodScore(
  property: PropertyListing
): NeighborhoodScoreReport {
  const district = getDistrictBySlug(property.districtSlug);
  const districtName = property.districtName || district?.name || 'Odisha';
  const hq = district?.headquarters || districtName;

  const civic: CivicLandmarkSet = DISTRICT_CIVIC_HUBS[property.districtSlug] || {
    hospital: `${hq} District Headquarters Hospital`,
    hospitalSub: '24/7 emergency & district referral care',
    school: `${hq} Kendriya Vidyalaya & Adarsha Vidyalaya`,
    schoolSub: 'CBSE & Odisha board school cluster',
    transit: `${hq} Central Bus Stand & Rail Link`,
    transitSub: 'Odisha State Transport & regional highway',
    urbanBaseScore: 76,
  };

  const seed = hashSeed(`${property.id || property.propertyCode}-${property.locality}-${property.districtSlug}`);
  const isUrbanBody = Boolean(property.ulbName);
  const isHQMatch =
    (property.blockName || '').toLowerCase().includes(hq.toLowerCase()) ||
    (property.ulbName || '').toLowerCase().includes(hq.toLowerCase()) ||
    (property.locality || '').toLowerCase().includes(hq.toLowerCase());
  const hasGoodRoad = (property.roadWidthFt || 0) >= 20;
  const hasLandmark = Boolean(property.landmark && property.landmark.trim().length > 2);

  const urbanBonus = (isUrbanBody ? 6 : 0) + (isHQMatch ? 5 : 0) + (hasGoodRoad ? 3 : 0) + (hasLandmark ? 2 : 0);

  const hospScore = Math.min(97, Math.max(62, civic.urbanBaseScore - 4 + urbanBonus + (seed % 7) - 3));
  const schoolScore = Math.min(98, Math.max(64, civic.urbanBaseScore - 2 + urbanBonus + ((seed >> 3) % 7) - 3));
  const transitScore = Math.min(97, Math.max(60, civic.urbanBaseScore - 5 + urbanBonus + ((seed >> 5) % 8) - 3));

  const scoreToKm = (s: number, baseMin: number, spread: number) => {
    const ratio = (100 - s) / 42;
    return Number((baseMin + ratio * spread).toFixed(1));
  };

  const hospKm = scoreToKm(hospScore, 0.9, 5.2);
  const schoolKm = scoreToKm(schoolScore, 0.7, 4.4);
  const transitKm = scoreToKm(transitScore, 0.8, 6.0);

  const overallScore = Math.round((hospScore + schoolScore + transitScore) / 3);

  let tierLabel = 'Balanced Civic Access';
  if (overallScore >= 88) tierLabel = 'Prime Urban Connectivity';
  else if (overallScore >= 80) tierLabel = 'Strong Daily Convenience';
  else if (overallScore < 72) tierLabel = 'Peaceful Residential Belt';

  const localityLabel = [property.locality, property.ulbName || property.blockName]
    .filter(Boolean)
    .join(', ');

  return {
    overallScore,
    tierLabel,
    summaryText: `Estimated civic proximity for ${localityLabel || districtName} across regional healthcare, schools, and Odisha transit corridors.`,
    metrics: [
      {
        category: 'Hospitals',
        score: hospScore,
        landmark: civic.hospital,
        subtitle: civic.hospitalSub,
        distanceKm: hospKm,
        travelMins: Math.max(4, Math.round(hospKm * 3.2)),
      },
      {
        category: 'Schools',
        score: schoolScore,
        landmark: civic.school,
        subtitle: civic.schoolSub,
        distanceKm: schoolKm,
        travelMins: Math.max(3, Math.round(schoolKm * 3.0)),
      },
      {
        category: 'Transit Hubs',
        score: transitScore,
        landmark: civic.transit,
        subtitle: civic.transitSub,
        distanceKm: transitKm,
        travelMins: Math.max(4, Math.round(transitKm * 2.8)),
      },
    ],
  };
}
