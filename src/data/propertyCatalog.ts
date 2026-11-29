import { PropertyCategory } from '../types/marketplace';

export interface PropertyTypeOption {
  value: string;
  label: string;
  category: PropertyCategory;
  supportsBhk: boolean;
  supportsPgRooms: boolean;
  supportsCommercial: boolean;
}

export const PROPERTY_TYPES: PropertyTypeOption[] = [
  // Residential
  { value: 'Independent House', label: 'Independent House', category: 'residential', supportsBhk: true, supportsPgRooms: false, supportsCommercial: false },
  { value: 'Apartment / Flat', label: 'Apartment / Flat', category: 'residential', supportsBhk: true, supportsPgRooms: false, supportsCommercial: false },
  { value: 'Builder Floor', label: 'Builder Floor', category: 'residential', supportsBhk: true, supportsPgRooms: false, supportsCommercial: false },
  { value: 'Portion of House', label: 'Portion of House', category: 'residential', supportsBhk: true, supportsPgRooms: false, supportsCommercial: false },
  { value: 'Villa', label: 'Villa', category: 'residential', supportsBhk: true, supportsPgRooms: false, supportsCommercial: false },
  { value: 'Duplex', label: 'Duplex', category: 'residential', supportsBhk: true, supportsPgRooms: false, supportsCommercial: false },
  { value: '1 RK', label: '1 RK', category: 'residential', supportsBhk: false, supportsPgRooms: false, supportsCommercial: false },
  { value: 'Studio', label: 'Studio', category: 'residential', supportsBhk: false, supportsPgRooms: false, supportsCommercial: false },
  { value: 'Room', label: 'Room', category: 'residential', supportsBhk: false, supportsPgRooms: true, supportsCommercial: false },
  { value: 'Single Room', label: 'Single Room', category: 'residential', supportsBhk: false, supportsPgRooms: true, supportsCommercial: false },
  { value: 'Shared Room', label: 'Shared Room', category: 'residential', supportsBhk: false, supportsPgRooms: true, supportsCommercial: false },
  { value: 'PG', label: 'PG / Paying Guest', category: 'residential', supportsBhk: false, supportsPgRooms: true, supportsCommercial: false },
  { value: 'Hostel / Accommodation', label: 'Hostel / Accommodation', category: 'residential', supportsBhk: false, supportsPgRooms: true, supportsCommercial: false },
  // Commercial
  { value: 'Shop', label: 'Shop', category: 'commercial', supportsBhk: false, supportsPgRooms: false, supportsCommercial: true },
  { value: 'Office', label: 'Office Space', category: 'commercial', supportsBhk: false, supportsPgRooms: false, supportsCommercial: true },
  { value: 'Showroom', label: 'Showroom', category: 'commercial', supportsBhk: false, supportsPgRooms: false, supportsCommercial: true },
  { value: 'Warehouse', label: 'Warehouse', category: 'commercial', supportsBhk: false, supportsPgRooms: false, supportsCommercial: true },
  { value: 'Godown', label: 'Godown', category: 'commercial', supportsBhk: false, supportsPgRooms: false, supportsCommercial: true },
  { value: 'Commercial Space', label: 'Commercial Space / Floor', category: 'commercial', supportsBhk: false, supportsPgRooms: false, supportsCommercial: true },
  // Other
  { value: 'Land / Plot for Rent', label: 'Land / Plot for Rent', category: 'other', supportsBhk: false, supportsPgRooms: false, supportsCommercial: true },
  { value: 'Parking Space', label: 'Parking Space', category: 'other', supportsBhk: false, supportsPgRooms: false, supportsCommercial: false },
];

export const BHK_OPTIONS = ['1 RK', '1 BHK', '2 BHK', '3 BHK', '4 BHK', '5+ BHK', 'Studio', 'Custom'];

export const FURNISHING_ITEMS = [
  'Bed',
  'Mattress',
  'Wardrobe',
  'Sofa',
  'Dining Table',
  'Dining Chairs',
  'TV Unit',
  'TV',
  'Refrigerator',
  'Washing Machine',
  'AC',
  'Geyser',
  'Fan',
  'Lights',
  'Curtains',
  'Kitchen Cabinets',
  'Gas Connection',
  'Water Purifier',
  'Study Table',
];

export const RESIDENTIAL_AMENITIES = [
  '24/7 Water',
  'Electricity',
  'Power Backup',
  'Lift',
  'Parking',
  'CCTV',
  'Security',
  'Wi-Fi',
  'Gas Connection',
  'Balcony',
  'Terrace',
  'Garden',
  'Play Area',
  'Gym',
  'Swimming Pool',
  'Geyser',
  'AC',
  'Refrigerator',
  'Washing Machine',
  'Kitchen',
  'Modular Kitchen',
  'Pet Friendly',
  'Visitor Parking',
];

export const COMMERCIAL_AMENITIES = [
  'Parking',
  'Washroom',
  'Power Backup',
  'Water',
  'Internet',
  'Lift',
  'Security',
  'CCTV',
  'Loading Area',
  'Frontage',
  'Signboard Space',
  'Storage',
];

export const TENANT_PREFERENCES = [
  'Family',
  'Bachelor',
  'Male Bachelor',
  'Female Bachelor',
  'Working Professional',
  'Student',
  'Couple',
  'Married Couple',
  'Company / Corporate',
  'Shopkeeper',
  'Business',
  'Office Use',
  'Commercial Use',
  'Any Suitable Tenant',
];

export const COMMERCIAL_SUITABLE_USES = [
  'Shopkeeper / Retail',
  'Office',
  'Clinic / Pharmacy',
  'Salon / Studio',
  'Restaurant / Cafe',
  'Warehouse / Storage',
  'Coaching / Training Center',
  'Other Business',
];

export const PHOTO_CATEGORIES = [
  'Cover / Exterior',
  'Living Room',
  'Bedroom',
  'Bathroom',
  'Kitchen',
  'Balcony',
  'Parking',
  'Building Entrance',
  'Nearby Road',
  'Commercial Frontage',
  'Other',
];

export const REPORT_REASONS = [
  'Fake property',
  'Wrong location',
  'Incorrect rent',
  'Duplicate listing',
  'Already rented',
  'Misleading photos',
  'Suspicious owner',
  'Spam',
  'Offensive content',
  'Other',
];

export const SAFETY_GUIDELINES = [
  'Never pay advance money, token amounts, or booking fees before verifying the property and the owner in person.',
  'Always visit the property physically during daylight hours and inspect water, electricity, and building access.',
  'Do not share banking OTPs, UPI PINs, Aadhaar OTPs, or remote screen-sharing access with anyone.',
  'Confirm identity and ownership documents before signing a rental agreement or transferring a security deposit.',
  'Use the Report Listing button immediately if you notice mismatched photos, unrealistic rent, or suspicious payment requests.',
];

export const MARKETPLACE_FAQS = [
  {
    question: 'Do property seekers need an account to browse or contact owners?',
    answer:
      'No. Renters and visitors can browse all Odisha districts, blocks, and localities, view photos, save favorites locally, and send enquiries or contact owners without creating an account.',
  },
  {
    question: 'How does GharSetu Odisha organize locations across the state?',
    answer:
      'GharSetu Odisha uses the official Odisha administrative structure covering all 30 districts, 58 subdivisions, 314 blocks, and Urban Local Bodies (Municipal Corporations, Municipalities, and NACs), along with towns, localities, landmarks, and PIN codes.',
  },
  {
    question: 'What happens when a property is marked as Rented?',
    answer:
      'When an owner marks a listing as Currently Rented, it is immediately removed from default available search results. Its history remains preserved in the owner dashboard so the owner can reactivate it later when vacant again.',
  },
  {
    question: 'What do the verification badges mean?',
    answer:
      'Phone Verified means the owner verified their mobile number via OTP. Email Verified reflects Firebase email verification. Identity Verified and Property Verified appear only after an administrator reviews submitted documents—GharSetu Odisha never marks unverified owners as verified.',
  },
];
