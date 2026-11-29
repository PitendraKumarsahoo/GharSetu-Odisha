import { CustomGeographyItem } from '../types/marketplace';

export interface OdishaBlock {
  name: string;
  slug: string;
}

export interface OdishaULB {
  name: string;
  type: 'Municipal Corporation' | 'Municipality' | 'NAC';
}

export interface OdishaDistrict {
  code: number;
  name: string;
  slug: string;
  headquarters: string;
  region: 'Coastal' | 'Central' | 'Northern' | 'Western' | 'Southern';
  subdivisions: string[];
  tahasilsCount: number;
  blocks: OdishaBlock[];
  ulbs: OdishaULB[];
  lat: number;
  lng: number;
  svgX: number;
  svgY: number;
}

export const ODISHA_GEOGRAPHY_METADATA = {
  state: 'Odisha',
  totalDistricts: 30,
  totalSubdivisions: 58,
  totalTahasils: 317,
  totalBlocks: 314,
  sourceName:
    'Government of Odisha — Revenue & Disaster Management Dept. and Panchayati Raj & Drinking Water Dept.',
  sourceUrl: 'https://odisha.gov.in/',
  sourceDate: '2026-01-01',
  lastVerifiedAt: '2026-11-28',
};

export function toGeoSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function makeBlocks(names: string[]): OdishaBlock[] {
  return names.map((name) => ({ name, slug: toGeoSlug(name) }));
}

export const ODISHA_DISTRICTS: OdishaDistrict[] = [
  {
    code: 1,
    name: 'Angul',
    slug: 'angul',
    headquarters: 'Angul',
    region: 'Central',
    subdivisions: ['Angul', 'Athmallik', 'Pallahara', 'Talcher'],
    tahasilsCount: 8,
    blocks: makeBlocks(['Angul', 'Athmallik', 'Banarpal', 'Chhendipada', 'Kaniha', 'Kishorenagar', 'Pallahara', 'Talcher']),
    ulbs: [
      { name: 'Angul Municipality', type: 'Municipality' },
      { name: 'Talcher Municipality', type: 'Municipality' },
      { name: 'Athmallik NAC', type: 'NAC' },
    ],
    lat: 20.8409,
    lng: 85.1016,
    svgX: 258,
    svgY: 162,
  },
  {
    code: 2,
    name: 'Balangir',
    slug: 'balangir',
    headquarters: 'Balangir',
    region: 'Western',
    subdivisions: ['Balangir', 'Patnagarh', 'Titlagarh'],
    tahasilsCount: 14,
    blocks: makeBlocks([
      'Agalpur', 'Balangir', 'Bangomunda', 'Belpara', 'Deogaon', 'Gudvela', 'Khaprakhol',
      'Loisingha', 'Muribahal', 'Patnagarh', 'Puintala', 'Saintala', 'Titlagarh', 'Turekela',
    ]),
    ulbs: [
      { name: 'Balangir Municipality', type: 'Municipality' },
      { name: 'Titlagarh Municipality', type: 'Municipality' },
      { name: 'Patnagarh NAC', type: 'NAC' },
      { name: 'Kantabanji NAC', type: 'NAC' },
      { name: 'Tusura NAC', type: 'NAC' },
    ],
    lat: 20.7011,
    lng: 83.4846,
    svgX: 122,
    svgY: 192,
  },
  {
    code: 3,
    name: 'Balasore',
    slug: 'balasore',
    headquarters: 'Balasore',
    region: 'Coastal',
    subdivisions: ['Balasore', 'Nilgiri'],
    tahasilsCount: 12,
    blocks: makeBlocks([
      'Bahanaga', 'Balasore', 'Baliapal', 'Basta', 'Bhograi', 'Jaleswar',
      'Khaira', 'Nilgiri', 'Oupada', 'Remuna', 'Simulia', 'Soro',
    ]),
    ulbs: [
      { name: 'Balasore Municipality', type: 'Municipality' },
      { name: 'Jaleswar Municipality', type: 'Municipality' },
      { name: 'Soro Municipality', type: 'Municipality' },
      { name: 'Nilgiri NAC', type: 'NAC' },
      { name: 'Remuna NAC', type: 'NAC' },
    ],
    lat: 21.4934,
    lng: 86.9135,
    svgX: 410,
    svgY: 110,
  },
  {
    code: 4,
    name: 'Bargarh',
    slug: 'bargarh',
    headquarters: 'Bargarh',
    region: 'Western',
    subdivisions: ['Bargarh', 'Padampur'],
    tahasilsCount: 12,
    blocks: makeBlocks([
      'Ambabhona', 'Attabira', 'Bargarh', 'Barpali', 'Bhatli', 'Bheden',
      'Bijepur', 'Gaisilet', 'Jharbandh', 'Padampur', 'Paikmal', 'Sohela',
    ]),
    ulbs: [
      { name: 'Bargarh Municipality', type: 'Municipality' },
      { name: 'Padampur NAC', type: 'NAC' },
      { name: 'Barpali NAC', type: 'NAC' },
      { name: 'Attabira NAC', type: 'NAC' },
      { name: 'Bijepur NAC', type: 'NAC' },
    ],
    lat: 21.3352,
    lng: 83.6213,
    svgX: 110,
    svgY: 138,
  },
  {
    code: 5,
    name: 'Bhadrak',
    slug: 'bhadrak',
    headquarters: 'Bhadrak',
    region: 'Coastal',
    subdivisions: ['Bhadrak'],
    tahasilsCount: 7,
    blocks: makeBlocks(['Basudevpur', 'Bhadrak', 'Bhandaripokhari', 'Bonth', 'Chandbali', 'Dhamnagar', 'Tihidi']),
    ulbs: [
      { name: 'Bhadrak Municipality', type: 'Municipality' },
      { name: 'Basudevpur Municipality', type: 'Municipality' },
      { name: 'Chandbali NAC', type: 'NAC' },
      { name: 'Dhamnagar NAC', type: 'NAC' },
    ],
    lat: 21.0545,
    lng: 86.5156,
    svgX: 392,
    svgY: 148,
  },
  {
    code: 6,
    name: 'Boudh',
    slug: 'boudh',
    headquarters: 'Boudh',
    region: 'Central',
    subdivisions: ['Boudh'],
    tahasilsCount: 3,
    blocks: makeBlocks(['Boudh', 'Harbhanga', 'Kantamal']),
    ulbs: [{ name: 'Boudhgarh NAC', type: 'NAC' }],
    lat: 20.837,
    lng: 84.3267,
    svgX: 202,
    svgY: 186,
  },
  {
    code: 7,
    name: 'Cuttack',
    slug: 'cuttack',
    headquarters: 'Cuttack',
    region: 'Coastal',
    subdivisions: ['Athagarh', 'Banki', 'Cuttack Sadar'],
    tahasilsCount: 15,
    blocks: makeBlocks([
      'Athagarh', 'Badamba', 'Banki', 'Banki-Dampara', 'Baranga', 'Cuttack Sadar',
      'Kantapada', 'Mahanga', 'Narasinghpur', 'Niali', 'Nischintakoili', 'Salipur',
      'Tangi-Choudwar', 'Tigiria',
    ]),
    ulbs: [
      { name: 'Cuttack Municipal Corporation', type: 'Municipal Corporation' },
      { name: 'Choudwar Municipality', type: 'Municipality' },
      { name: 'Athagarh NAC', type: 'NAC' },
      { name: 'Banki NAC', type: 'NAC' },
    ],
    lat: 20.4625,
    lng: 85.883,
    svgX: 342,
    svgY: 196,
  },
  {
    code: 8,
    name: 'Deogarh',
    slug: 'deogarh',
    headquarters: 'Deogarh',
    region: 'Northern',
    subdivisions: ['Deogarh'],
    tahasilsCount: 3,
    blocks: makeBlocks(['Barkote', 'Reamal', 'Tileibani']),
    ulbs: [{ name: 'Deogarh Municipality', type: 'Municipality' }],
    lat: 21.5396,
    lng: 84.7336,
    svgX: 230,
    svgY: 112,
  },
  {
    code: 9,
    name: 'Dhenkanal',
    slug: 'dhenkanal',
    headquarters: 'Dhenkanal',
    region: 'Central',
    subdivisions: ['Dhenkanal', 'Hindol', 'Kamakhyanagar'],
    tahasilsCount: 8,
    blocks: makeBlocks([
      'Bhuban', 'Dhenkanal Sadar', 'Gandia', 'Hindol', 'Kamakhyanagar',
      'Kankadahad', 'Odapada', 'Parjang',
    ]),
    ulbs: [
      { name: 'Dhenkanal Municipality', type: 'Municipality' },
      { name: 'Bhuban NAC', type: 'NAC' },
      { name: 'Kamakhyanagar NAC', type: 'NAC' },
      { name: 'Hindol NAC', type: 'NAC' },
    ],
    lat: 20.6594,
    lng: 85.5964,
    svgX: 306,
    svgY: 168,
  },
  {
    code: 10,
    name: 'Gajapati',
    slug: 'gajapati',
    headquarters: 'Paralakhemundi',
    region: 'Southern',
    subdivisions: ['Paralakhemundi'],
    tahasilsCount: 7,
    blocks: makeBlocks(['Gosani', 'Gumma', 'Kashinagar', 'Mohana', 'Nuagada', 'R. Udayagiri', 'Rayagada']),
    ulbs: [
      { name: 'Paralakhemundi Municipality', type: 'Municipality' },
      { name: 'Kashinagar NAC', type: 'NAC' },
    ],
    lat: 18.784,
    lng: 84.0933,
    svgX: 216,
    svgY: 318,
  },
  {
    code: 11,
    name: 'Ganjam',
    slug: 'ganjam',
    headquarters: 'Chhatrapur',
    region: 'Southern',
    subdivisions: ['Berhampur', 'Bhanjanagar', 'Chhatrapur'],
    tahasilsCount: 23,
    blocks: makeBlocks([
      'Aska', 'Beguniapada', 'Bellaguntha', 'Bhanjanagar', 'Buguda', 'Chhatrapur',
      'Chikiti', 'Dharakote', 'Digapahandi', 'Ganjam', 'Hinjilicut', 'Jagannathprasad',
      'Kabisuryanagar', 'Khallikote', 'Kukudakhandi', 'Patrapur', 'Polasara',
      'Purusottampur', 'Rangeilunda', 'Sanakhemundi', 'Sheragada', 'Surada',
    ]),
    ulbs: [
      { name: 'Berhampur Municipal Corporation', type: 'Municipal Corporation' },
      { name: 'Hinjilicut Municipality', type: 'Municipality' },
      { name: 'Aska NAC', type: 'NAC' },
      { name: 'Bhanjanagar NAC', type: 'NAC' },
      { name: 'Chhatrapur NAC', type: 'NAC' },
      { name: 'Gopalpur NAC', type: 'NAC' },
      { name: 'Khallikote NAC', type: 'NAC' },
      { name: 'Digapahandi NAC', type: 'NAC' },
    ],
    lat: 19.315,
    lng: 84.7941,
    svgX: 256,
    svgY: 282,
  },
  {
    code: 12,
    name: 'Jagatsinghpur',
    slug: 'jagatsinghpur',
    headquarters: 'Jagatsinghpur',
    region: 'Coastal',
    subdivisions: ['Jagatsinghpur'],
    tahasilsCount: 8,
    blocks: makeBlocks([
      'Balikuda', 'Biridi', 'Erasama', 'Jagatsinghpur', 'Kujang',
      'Naugaon', 'Raghunathpur', 'Tirtol',
    ]),
    ulbs: [
      { name: 'Jagatsinghpur Municipality', type: 'Municipality' },
      { name: 'Paradip Municipality', type: 'Municipality' },
    ],
    lat: 20.2547,
    lng: 86.1712,
    svgX: 388,
    svgY: 215,
  },
  {
    code: 13,
    name: 'Jajpur',
    slug: 'jajpur',
    headquarters: 'Jajpur',
    region: 'Coastal',
    subdivisions: ['Jajpur'],
    tahasilsCount: 10,
    blocks: makeBlocks([
      'Badachana', 'Bari', 'Binjharpur', 'Danagadi', 'Dasarathpur',
      'Dharmasala', 'Jajpur', 'Korei', 'Rasulpur', 'Sukinda',
    ]),
    ulbs: [
      { name: 'Jajpur Municipality', type: 'Municipality' },
      { name: 'Vyasanagar Municipality', type: 'Municipality' },
    ],
    lat: 20.8482,
    lng: 86.3377,
    svgX: 356,
    svgY: 162,
  },
  {
    code: 14,
    name: 'Jharsuguda',
    slug: 'jharsuguda',
    headquarters: 'Jharsuguda',
    region: 'Western',
    subdivisions: ['Jharsuguda'],
    tahasilsCount: 5,
    blocks: makeBlocks(['Jharsuguda', 'Kirmira', 'Kolabira', 'Laikera', 'Lakhanpur']),
    ulbs: [
      { name: 'Jharsuguda Municipality', type: 'Municipality' },
      { name: 'Brajarajnagar Municipality', type: 'Municipality' },
      { name: 'Belpahar Municipality', type: 'Municipality' },
    ],
    lat: 21.8554,
    lng: 84.0062,
    svgX: 162,
    svgY: 102,
  },
  {
    code: 15,
    name: 'Kalahandi',
    slug: 'kalahandi',
    headquarters: 'Bhawanipatna',
    region: 'Western',
    subdivisions: ['Bhawanipatna', 'Dharamgarh'],
    tahasilsCount: 13,
    blocks: makeBlocks([
      'Bhawanipatna', 'Dharamgarh', 'Golamunda', 'Jaipatna', 'Junagarh', 'Kalampur',
      'Karlamunda', 'Kesinga', 'Koksara', 'Lanjigarh', 'Madanpur Rampur', 'Narla', 'Thuamul Rampur',
    ]),
    ulbs: [
      { name: 'Bhawanipatna Municipality', type: 'Municipality' },
      { name: 'Junagarh NAC', type: 'NAC' },
      { name: 'Kesinga NAC', type: 'NAC' },
      { name: 'Dharamgarh NAC', type: 'NAC' },
    ],
    lat: 19.9073,
    lng: 83.1645,
    svgX: 130,
    svgY: 256,
  },
  {
    code: 16,
    name: 'Kandhamal',
    slug: 'kandhamal',
    headquarters: 'Phulbani',
    region: 'Southern',
    subdivisions: ['Baliguda', 'Phulbani'],
    tahasilsCount: 12,
    blocks: makeBlocks([
      'Baliguda', 'Chakapada', 'Daringbadi', 'G. Udayagiri', 'K. Nuagaon', 'Khajuripada',
      'Kotagarh', 'Phiringia', 'Phulbani', 'Raikia', 'Tikabali', 'Tumudibandha',
    ]),
    ulbs: [
      { name: 'Phulbani Municipality', type: 'Municipality' },
      { name: 'G. Udayagiri NAC', type: 'NAC' },
      { name: 'Baliguda NAC', type: 'NAC' },
    ],
    lat: 20.477,
    lng: 84.2305,
    svgX: 208,
    svgY: 230,
  },
  {
    code: 17,
    name: 'Kendrapara',
    slug: 'kendrapara',
    headquarters: 'Kendrapara',
    region: 'Coastal',
    subdivisions: ['Kendrapara'],
    tahasilsCount: 9,
    blocks: makeBlocks([
      'Aul', 'Derabish', 'Garadpur', 'Kendrapara', 'Mahakalapada',
      'Marshaghai', 'Pattamundai', 'Rajkanika', 'Rajnagar',
    ]),
    ulbs: [
      { name: 'Kendrapara Municipality', type: 'Municipality' },
      { name: 'Pattamundai Municipality', type: 'Municipality' },
    ],
    lat: 20.5011,
    lng: 86.422,
    svgX: 406,
    svgY: 185,
  },
  {
    code: 18,
    name: 'Keonjhar',
    slug: 'keonjhar',
    headquarters: 'Keonjhar',
    region: 'Northern',
    subdivisions: ['Anandapur', 'Champua', 'Keonjhar'],
    tahasilsCount: 13,
    blocks: makeBlocks([
      'Anandapur', 'Banspal', 'Champua', 'Ghasipura', 'Ghatagaon', 'Harichandanpur',
      'Hatadihi', 'Jhumpura', 'Joda', 'Keonjhar Sadar', 'Patna', 'Saharapada', 'Telkoi',
    ]),
    ulbs: [
      { name: 'Keonjhar Municipality', type: 'Municipality' },
      { name: 'Barbil Municipality', type: 'Municipality' },
      { name: 'Joda Municipality', type: 'Municipality' },
      { name: 'Anandapur Municipality', type: 'Municipality' },
      { name: 'Champua NAC', type: 'NAC' },
    ],
    lat: 21.6289,
    lng: 85.5817,
    svgX: 306,
    svgY: 102,
  },
  {
    code: 19,
    name: 'Khordha',
    slug: 'khordha',
    headquarters: 'Khordha',
    region: 'Coastal',
    subdivisions: ['Bhubaneswar', 'Khordha'],
    tahasilsCount: 10,
    blocks: makeBlocks([
      'Balianta', 'Balipatna', 'Banpur', 'Begunia', 'Bhubaneswar',
      'Bolagarh', 'Chilika', 'Jatni', 'Khordha', 'Tangi',
    ]),
    ulbs: [
      { name: 'Bhubaneswar Municipal Corporation', type: 'Municipal Corporation' },
      { name: 'Jatni Municipality', type: 'Municipality' },
      { name: 'Khordha Municipality', type: 'Municipality' },
      { name: 'Banpur NAC', type: 'NAC' },
      { name: 'Balugaon NAC', type: 'NAC' },
    ],
    lat: 20.2961,
    lng: 85.8245,
    svgX: 322,
    svgY: 224,
  },
  {
    code: 20,
    name: 'Koraput',
    slug: 'koraput',
    headquarters: 'Koraput',
    region: 'Southern',
    subdivisions: ['Jeypore', 'Koraput'],
    tahasilsCount: 14,
    blocks: makeBlocks([
      'Bandhugaon', 'Boipariguda', 'Borigumma', 'Dasmantpur', 'Jeypore', 'Koraput',
      'Kotpad', 'Kundra', 'Lamtaput', 'Laxmipur', 'Nandapur', 'Narayanpatna', 'Pottangi', 'Semiliguda',
    ]),
    ulbs: [
      { name: 'Jeypore Municipality', type: 'Municipality' },
      { name: 'Koraput Municipality', type: 'Municipality' },
      { name: 'Sunabeda Municipality', type: 'Municipality' },
      { name: 'Kotpad NAC', type: 'NAC' },
    ],
    lat: 18.8135,
    lng: 82.7123,
    svgX: 112,
    svgY: 325,
  },
  {
    code: 21,
    name: 'Malkangiri',
    slug: 'malkangiri',
    headquarters: 'Malkangiri',
    region: 'Southern',
    subdivisions: ['Malkangiri'],
    tahasilsCount: 7,
    blocks: makeBlocks(['Chitrakonda', 'Kalimela', 'Khairaput', 'Korukonda', 'Malkangiri', 'Mathili', 'Podia']),
    ulbs: [
      { name: 'Malkangiri Municipality', type: 'Municipality' },
      { name: 'Balimela NAC', type: 'NAC' },
    ],
    lat: 18.3436,
    lng: 81.8825,
    svgX: 70,
    svgY: 368,
  },
  {
    code: 22,
    name: 'Mayurbhanj',
    slug: 'mayurbhanj',
    headquarters: 'Baripada',
    region: 'Northern',
    subdivisions: ['Bamanghaty', 'Baripada', 'Kaptipada', 'Panchpir'],
    tahasilsCount: 26,
    blocks: makeBlocks([
      'Badasahi', 'Bahalda', 'Bangriposi', 'Baripada', 'Betnoti', 'Bijatala', 'Bisoi',
      'Gopabandhunagar', 'Jamda', 'Jashipur', 'Kaptipada', 'Karanjia', 'Khunta', 'Kuliana',
      'Kusumi', 'Morada', 'Rairangpur', 'Raruan', 'Rasgovindpur', 'Samakhunta', 'Saraskana',
      'Sukruli', 'Suliapada', 'Thakurmunda', 'Tiring', 'Udala',
    ]),
    ulbs: [
      { name: 'Baripada Municipality', type: 'Municipality' },
      { name: 'Rairangpur Municipality', type: 'Municipality' },
      { name: 'Karanjia NAC', type: 'NAC' },
      { name: 'Udala NAC', type: 'NAC' },
    ],
    lat: 21.9317,
    lng: 86.7466,
    svgX: 374,
    svgY: 74,
  },
  {
    code: 23,
    name: 'Nabarangpur',
    slug: 'nabarangpur',
    headquarters: 'Nabarangpur',
    region: 'Southern',
    subdivisions: ['Nabarangpur'],
    tahasilsCount: 10,
    blocks: makeBlocks([
      'Chandahandi', 'Dabugaon', 'Jharigaon', 'Kosagumuda', 'Nabarangpur',
      'Nandahandi', 'Papadahandi', 'Raighar', 'Tentulikhunti', 'Umerkote',
    ]),
    ulbs: [
      { name: 'Nabarangpur Municipality', type: 'Municipality' },
      { name: 'Umerkote Municipality', type: 'Municipality' },
    ],
    lat: 19.2311,
    lng: 82.5483,
    svgX: 84,
    svgY: 288,
  },
  {
    code: 24,
    name: 'Nayagarh',
    slug: 'nayagarh',
    headquarters: 'Nayagarh',
    region: 'Central',
    subdivisions: ['Nayagarh'],
    tahasilsCount: 8,
    blocks: makeBlocks(['Bhapur', 'Daspalla', 'Gania', 'Khandapada', 'Nayagarh', 'Nuagaon', 'Odagaon', 'Ranpur']),
    ulbs: [
      { name: 'Nayagarh Municipality', type: 'Municipality' },
      { name: 'Khandapada NAC', type: 'NAC' },
      { name: 'Daspalla NAC', type: 'NAC' },
      { name: 'Ranpur NAC', type: 'NAC' },
      { name: 'Odagaon NAC', type: 'NAC' },
    ],
    lat: 20.1286,
    lng: 85.0985,
    svgX: 274,
    svgY: 226,
  },
  {
    code: 25,
    name: 'Nuapada',
    slug: 'nuapada',
    headquarters: 'Nuapada',
    region: 'Western',
    subdivisions: ['Nuapada'],
    tahasilsCount: 5,
    blocks: makeBlocks(['Boden', 'Khariar', 'Komna', 'Nuapada', 'Sinapali']),
    ulbs: [
      { name: 'Nuapada NAC', type: 'NAC' },
      { name: 'Khariar NAC', type: 'NAC' },
      { name: 'Khariar Road NAC', type: 'NAC' },
    ],
    lat: 20.8054,
    lng: 82.5364,
    svgX: 74,
    svgY: 198,
  },
  {
    code: 26,
    name: 'Puri',
    slug: 'puri',
    headquarters: 'Puri',
    region: 'Coastal',
    subdivisions: ['Puri'],
    tahasilsCount: 11,
    blocks: makeBlocks([
      'Astaranga', 'Brahmagiri', 'Delanga', 'Gop', 'Kakatpur', 'Kanas',
      'Krushnaprasad', 'Nimapada', 'Pipili', 'Puri Sadar', 'Satyabadi',
    ]),
    ulbs: [
      { name: 'Puri Municipality', type: 'Municipality' },
      { name: 'Konark NAC', type: 'NAC' },
      { name: 'Nimapada NAC', type: 'NAC' },
      { name: 'Pipili NAC', type: 'NAC' },
    ],
    lat: 19.8135,
    lng: 85.8312,
    svgX: 344,
    svgY: 258,
  },
  {
    code: 27,
    name: 'Rayagada',
    slug: 'rayagada',
    headquarters: 'Rayagada',
    region: 'Southern',
    subdivisions: ['Gunupur', 'Rayagada'],
    tahasilsCount: 11,
    blocks: makeBlocks([
      'Bissam Cuttack', 'Chandrapur', 'Gudari', 'Gunupur', 'Kalyansinghpur',
      'Kashipur', 'Kolnara', 'Muniguda', 'Padmapur', 'Ramanaguda', 'Rayagada',
    ]),
    ulbs: [
      { name: 'Rayagada Municipality', type: 'Municipality' },
      { name: 'Gunupur Municipality', type: 'Municipality' },
      { name: 'Gudari NAC', type: 'NAC' },
    ],
    lat: 19.1712,
    lng: 83.4163,
    svgX: 168,
    svgY: 298,
  },
  {
    code: 28,
    name: 'Sambalpur',
    slug: 'sambalpur',
    headquarters: 'Sambalpur',
    region: 'Western',
    subdivisions: ['Kuchinda', 'Rairakhol', 'Sambalpur'],
    tahasilsCount: 9,
    blocks: makeBlocks([
      'Bamra', 'Dhankauda', 'Jamankira', 'Jujumura', 'Kuchinda',
      'Maneswar', 'Naktideul', 'Rairakhol', 'Rengali',
    ]),
    ulbs: [
      { name: 'Sambalpur Municipal Corporation', type: 'Municipal Corporation' },
      { name: 'Kuchinda NAC', type: 'NAC' },
      { name: 'Rairakhol NAC', type: 'NAC' },
    ],
    lat: 21.4669,
    lng: 83.9812,
    svgX: 176,
    svgY: 142,
  },
  {
    code: 29,
    name: 'Subarnapur',
    slug: 'subarnapur',
    headquarters: 'Sonepur',
    region: 'Western',
    subdivisions: ['Birmaharajpur', 'Sonepur'],
    tahasilsCount: 6,
    blocks: makeBlocks(['Binika', 'Birmaharajpur', 'Dunguripali', 'Sonepur', 'Tarbha', 'Ullunda']),
    ulbs: [
      { name: 'Sonepur Municipality', type: 'Municipality' },
      { name: 'Binika NAC', type: 'NAC' },
      { name: 'Tarbha NAC', type: 'NAC' },
    ],
    lat: 20.8333,
    lng: 83.9167,
    svgX: 162,
    svgY: 178,
  },
  {
    code: 30,
    name: 'Sundargarh',
    slug: 'sundargarh',
    headquarters: 'Sundargarh',
    region: 'Northern',
    subdivisions: ['Bonai', 'Panposh', 'Sundargarh'],
    tahasilsCount: 17,
    blocks: makeBlocks([
      'Balisankara', 'Bargaon', 'Bisra', 'Bonai', 'Gurundia', 'Hemgir',
      'Koida', 'Kuarmunda', 'Kutra', 'Lahunipara', 'Lathikata', 'Lephripara',
      'Nuagaon', 'Rajgangpur', 'Subdega', 'Sundargarh', 'Tangarpali',
    ]),
    ulbs: [
      { name: 'Rourkela Municipal Corporation', type: 'Municipal Corporation' },
      { name: 'Sundargarh Municipality', type: 'Municipality' },
      { name: 'Rajgangpur Municipality', type: 'Municipality' },
      { name: 'Biramitrapur Municipality', type: 'Municipality' },
    ],
    lat: 22.1167,
    lng: 84.0333,
    svgX: 208,
    svgY: 56,
  },
];

export function getDistrictBySlug(slug?: string): OdishaDistrict | undefined {
  if (!slug) return undefined;
  return ODISHA_DISTRICTS.find((d) => d.slug === slug);
}

export function getBlockInDistrict(districtSlug: string, blockSlug: string): OdishaBlock | undefined {
  const district = getDistrictBySlug(districtSlug);
  if (!district) return undefined;
  return district.blocks.find((b) => b.slug === blockSlug);
}

export function getLocalitiesForDistrict(
  districtSlug: string,
  customGeography: CustomGeographyItem[],
  blockSlug?: string
): CustomGeographyItem[] {
  return customGeography.filter(
    (g) =>
      g.status === 'active' &&
      g.districtSlug === districtSlug &&
      (!blockSlug || !g.blockSlug || g.blockSlug === blockSlug)
  );
}
