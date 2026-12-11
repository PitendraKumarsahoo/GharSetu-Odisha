export type OwnerType =
  | 'Individual Owner'
  | 'Family Owner'
  | 'Company'
  | 'Institution'
  | 'Property Manager';

export type VerificationStatus =
  | 'unverified'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'needs_changes';

export type PropertyCategory = 'residential' | 'commercial' | 'other';

export type FurnishingStatus = 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';

export type ListingStatus =
  | 'draft'
  | 'pending_review'
  | 'published'
  | 'paused'
  | 'rented'
  | 'expired'
  | 'archived'
  | 'rejected'
  | 'removed';

export type AvailabilityStatus =
  | 'available'
  | 'available_soon'
  | 'currently_rented'
  | 'temporarily_unavailable'
  | 'under_review'
  | 'expired'
  | 'removed';

export interface UserProfile {
  uid: string;
  fullName: string;
  mobile?: string;
  email?: string;
  ownerType: OwnerType;
  phoneVerified: boolean;
  emailVerified: boolean;
  identityVerified: boolean;
  propertyVerified: boolean;
  trustedOwner: boolean;
  verificationStatus: VerificationStatus;
  termsAcceptedAt?: unknown;
  activeListingsCount: number;
  suspended: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface OwnerPublicProfile {
  uid: string;
  displayName: string;
  ownerType: OwnerType;
  phoneVerified: boolean;
  emailVerified: boolean;
  identityVerified: boolean;
  propertyVerified: boolean;
  activeListingsCount: number;
  memberSince: unknown;
  lastActiveAt: unknown;
}

export interface OwnerVerification {
  id?: string;
  ownerUid: string;
  ownerName: string;
  idType: 'Aadhaar (Masked)' | 'PAN' | 'Passport' | 'Voter ID' | 'Driving License' | 'Other Govt ID';
  idLastFour?: string;
  documentUrl?: string;
  ownershipProofUrl?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected' | 'needs_changes';
  adminNote?: string;
  reviewedBy?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PropertyRules {
  petsAllowed?: boolean;
  smokingAllowed?: boolean;
  nonVegAllowed?: boolean;
  musicRestrictions?: string;
  guestPolicy?: string;
  parkingRules?: string;
  noticePeriodDays?: number;
  notes?: string;
}

export interface PgRoomDetails {
  bedCount?: number;
  bedType?: 'Single Bed' | 'Double Bed' | 'Shared Bed';
  bathroomType?: 'Attached Bathroom' | 'Common Bathroom';
  mealsIncluded?: boolean;
  laundryIncluded?: boolean;
  housekeepingIncluded?: boolean;
  wifiIncluded?: boolean;
  acIncluded?: boolean;
  studyTableIncluded?: boolean;
  cupboardIncluded?: boolean;
  mattressIncluded?: boolean;
}

export interface CommercialDetails {
  frontageFt?: number;
  loadingArea?: boolean;
  signboardSpace?: boolean;
  storageIncluded?: boolean;
  washroomAvailable?: boolean;
  suitableUses?: string[];
}

export interface ContactPreferences {
  showPhone: boolean;
  allowWhatsApp: boolean;
  allowEnquiry: boolean;
  maskedPhone?: string;
}

export interface PropertyMediaImage {
  url: string;
  path: string;
  type: 'image';
  thumbUrl?: string;
  mediumUrl?: string;
  category?: string;
  caption?: string;
  isCover?: boolean;
}

export interface PropertyMediaVideo {
  url: string;
  path: string;
  type: 'video';
}

export interface PropertyListing {
  id: string;
  propertyCode: string;
  slug: string;
  ownerId: string;
  ownerName: string;
  ownerType?: string;
  ownerBadges?: string[];
  category: PropertyCategory;
  propertyType: string;
  subType?: string;
  title: string;
  description?: string;
  districtSlug: string;
  districtName: string;
  subdivision?: string;
  tahasil?: string;
  blockSlug?: string;
  blockName?: string;
  ulbName?: string;
  locality: string;
  address?: string;
  landmark?: string;
  pincode?: string;
  locationPrivacy?: 'approximate' | 'exact_after_contact';
  approxLat?: number;
  approxLng?: number;
  monthlyRent: number;
  securityDeposit: number;
  maintenanceCharge: number;
  estimatedMonthlyCost: number;
  electricityArrangement?: 'Included' | 'Separate Meter' | 'Actual Usage' | 'Fixed Charge';
  waterCharge?: 'Included' | 'Separate' | 'Fixed';
  brokerageApplicable?: boolean;
  brokerageAmount?: number;
  availableFrom?: string;
  minRentalPeriodMonths?: number;
  preferredDurationMonths?: number;
  floorLabel?: string;
  totalFloors?: number;
  propertyAge?: string;
  furnishingStatus: FurnishingStatus;
  furnishingItems?: string[];
  bedrooms?: number;
  bathrooms?: number;
  balconies?: number;
  bhkLabel?: string;
  areaSqFt?: number;
  areaUnit?: string;
  facing?: string;
  roadWidthFt?: number;
  parkingType?: string;
  amenities?: string[];
  tenantPreferences?: string[];
  rules?: PropertyRules;
  pgDetails?: PgRoomDetails;
  commercialDetails?: CommercialDetails;
  multiUnitEnabled?: boolean;
  unitsCount?: number;
  images?: PropertyMediaImage[];
  video?: PropertyMediaVideo;
  coverPhotoThumb?: string;
  photoCount?: number;
  videoUrl?: string;
  contactPreferences?: ContactPreferences;
  status: ListingStatus;
  availabilityStatus: AvailabilityStatus;
  propertyVerified: boolean;
  flaggedDuplicate?: boolean;
  moderationNote?: string;
  viewsCount: number;
  enquiriesCount: number;
  sharesCount: number;
  lastConfirmedAvailableAt?: unknown;
  expiresAt?: unknown;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PropertyPhoto {
  id: string;
  propertyId: string;
  ownerUid: string;
  thumbUrl: string;
  mediumUrl: string;
  largeUrl: string;
  category: string;
  caption?: string;
  order: number;
  isCover: boolean;
  createdAt: unknown;
}

export interface PropertyUnit {
  id: string;
  propertyId: string;
  ownerUid: string;
  unitNumber: string;
  floorLabel: string;
  unitType: string;
  monthlyRent: number;
  securityDeposit?: number;
  availabilityStatus: 'available' | 'reserved' | 'currently_rented' | 'maintenance' | 'unavailable';
  tenantPreferences?: string[];
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PropertyHistory {
  id: string;
  propertyId: string;
  actorUid: string;
  actorRole: 'owner' | 'admin' | 'system';
  action: string;
  previousStatus?: string;
  newStatus?: string;
  previousRent?: number;
  newRent?: number;
  rentalStartDate?: string;
  expectedEndDate?: string;
  note?: string;
  createdAt: unknown;
}

export interface PropertyContact {
  propertyId: string;
  ownerUid: string;
  showPhone: boolean;
  allowWhatsApp: boolean;
  allowEnquiry: boolean;
  contactPhone?: string;
  whatsappNumber?: string;
  updatedAt: unknown;
}

export interface EnquiryItem {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyCode: string;
  ownerUid: string;
  visitorName: string;
  visitorPhone: string;
  tenantType: string;
  occupantsCount?: number;
  moveInDate?: string;
  budget?: number;
  message?: string;
  status: 'new' | 'contacted' | 'interested' | 'closed' | 'spam';
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PropertyDailyStat {
  id: string;
  propertyId: string;
  ownerUid: string;
  date: string;
  viewsCount: number;
  enquiriesCount: number;
  sharesCount: number;
  updatedAt: unknown;
}

export interface ReportItem {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyCode: string;
  districtSlug?: string;
  blockSlug?: string;
  reason: string;
  explanation?: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface CustomGeographyItem {
  id: string;
  districtSlug: string;
  blockSlug?: string;
  localityName: string;
  areaType: string;
  pincode?: string;
  landmarks?: string[];
  sourceName?: string;
  sourceDate?: string;
  status: 'active' | 'archived' | 'needs_review';
  updatedBy: string;
  updatedAt: unknown;
}

export interface PlatformSettings {
  platformName: string;
  maxActiveListings: number;
  maxPhotosPerProperty: number;
  maxImageSizeMb: number;
  listingExpiryDays: number;
  requireAdminApproval: boolean;
  supportEmail?: string;
  supportPhone?: string;
  activePropertyTypes?: string[];
  updatedAt?: unknown;
}

export interface NotificationItem {
  id: string;
  recipientUid: string;
  type: string;
  title: string;
  body: string;
  propertyId?: string;
  read: boolean;
  createdAt: unknown;
}

export interface AuditLogItem {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details?: string;
  createdAt: unknown;
}

export type SortOption =
  | 'relevant'
  | 'newest'
  | 'rent_asc'
  | 'rent_desc'
  | 'updated';

export interface SearchFilters {
  query: string;
  districtSlug: string;
  blockSlug: string;
  ulbName: string;
  locality: string;
  category: PropertyCategory | '';
  propertyType: string;
  minRent: string;
  maxRent: string;
  bhk: string;
  furnishing: FurnishingStatus | '';
  floorGroup: string;
  tenantPreference: string;
  amenities: string[];
  availability: 'available_only' | 'include_rented' | 'available_soon';
  verifiedOnly: boolean;
  sort: SortOption;
}

export type ScreeningCheckState = 'pending' | 'verified' | 'flagged';
export type TenantScreeningStatus = 'in_progress' | 'approved' | 'hold' | 'rejected';
export type ScreeningIdType =
  | 'Aadhaar (Masked)'
  | 'PAN'
  | 'Passport'
  | 'Voter ID'
  | 'Driving License'
  | 'Employee / Student ID';

export interface TenantScreeningItem {
  id: string;
  ownerUid: string;
  propertyId: string;
  propertyTitle: string;
  propertyCode: string;
  enquiryId?: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail?: string;
  tenantType: string;
  occupantsCount: number;
  moveInDate?: string;
  monthlyIncome: number;
  idType: ScreeningIdType;
  idLastFour?: string;
  employerOrInstitute?: string;
  govIdChecked: ScreeningCheckState;
  incomeProofChecked: ScreeningCheckState;
  employmentChecked: ScreeningCheckState;
  addressRefChecked: ScreeningCheckState;
  policeIntimationChecked: ScreeningCheckState;
  occupantsVerified: ScreeningCheckState;
  depositAgreed: ScreeningCheckState;
  moveInChecklistReady: ScreeningCheckState;
  status: TenantScreeningStatus;
  notes?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export type RentalAgreementType =
  | '11-Month Residential Leave & License'
  | 'Fixed-Term Family Tenancy'
  | 'PG / Shared Room Agreement'
  | 'Commercial Shop / Office Lease';

export interface RentalAgreementItem {
  id: string;
  ownerUid: string;
  propertyId: string;
  propertyCode: string;
  propertyTitle: string;
  screeningId?: string;
  agreementType: RentalAgreementType;
  ownerName: string;
  ownerAddress?: string;
  tenantName: string;
  tenantPhone: string;
  tenantIdRef?: string;
  tenantPermanentAddress?: string;
  propertyAddress: string;
  districtName: string;
  blockOrUlb?: string;
  monthlyRent: number;
  securityDeposit: number;
  maintenanceCharge: number;
  leaseMonths: number;
  startDate: string;
  noticePeriodDays: number;
  escalationPct: number;
  lateFeePerDay: number;
  meterReadingElec?: string;
  jurisdictionDistrict: string;
  customClauses?: string;
  status: 'draft' | 'finalized';
  createdAt: unknown;
  updatedAt: unknown;
}
