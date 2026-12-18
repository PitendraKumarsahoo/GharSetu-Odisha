import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { scrollPageToTopInstant } from '../components/ScrollToTop';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { auth } from '../lib/firebase';
import { ODISHA_DISTRICTS, getDistrictBySlug } from '../data/odishaGeography';
import {
  BHK_OPTIONS,
  COMMERCIAL_AMENITIES,
  COMMERCIAL_SUITABLE_USES,
  FURNISHING_ITEMS,
  PHOTO_CATEGORIES,
  PROPERTY_TYPES,
  RESIDENTIAL_AMENITIES,
  TENANT_PREFERENCES,
} from '../data/propertyCatalog';
import { optimizePropertyPhoto } from '../lib/imageOptimizer';
import {
  fetchPlatformSettings,
  fetchPropertyBySlugOrId,
  fetchPropertyContact,
  fetchPropertyPhotos,
  fetchPropertyUnits,
  formatINR,
  formatPublishError,
  isDisplayableMediaUrl,
  savePropertyDraft,
  syncPropertyMediaToDraft,
  uploadPropertyImageToStorage,
  uploadPropertyVideoToStorage,
  validateAndPublishProperty,
} from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import {
  FurnishingStatus,
  PlatformSettings,
  PropertyCategory,
  PropertyMediaImage,
  PropertyMediaVideo,
  PropertyUnit,
} from '../types/marketplace';

const DRAFT_STORAGE_KEY = 'gharsetu_wizard_draft_v1';

const STEPS = [
  'Property Type',
  'Location',
  'Property Details',
  'Rooms & Layout',
  'Facilities',
  'Photos & Video',
  'Rent & Deposit',
  'Tenant Preferences',
  'Availability',
  'Contact Options',
  'Preview',
  'Publish',
];

interface PhotoDraftItem {
  id: string;
  file?: File;
  previewUrl: string;
  uploadedUrl?: string;
  thumbUrl?: string;
  mediumUrl?: string;
  storagePath?: string;
  category: string;
  caption?: string;
  isCover: boolean;
  uploadStatus: 'pending' | 'uploading' | 'uploaded' | 'failed';
  uploadError?: string;
}

export const ListPropertyWizardPage: React.FC = () => {
  const { firebaseUser, profile, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const duplicateId = searchParams.get('duplicate');

  const [step, setStep] = useState(1);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [draftPropertyId, setDraftPropertyId] = useState<string | null>(editId || null);
  const [existingPropertyCode, setExistingPropertyCode] = useState<string | undefined>(undefined);
  const [existingCounts, setExistingCounts] = useState<{
    views: number;
    enquiries: number;
    shares: number;
  }>({ views: 0, enquiries: 0, shares: 0 });

  // Form fields
  const [category, setCategory] = useState<PropertyCategory>('residential');
  const [propertyType, setPropertyType] = useState('Apartment / Flat');
  const [subType, setSubType] = useState('');

  // Step 2: Location
  const [districtSlug, setDistrictSlug] = useState('khordha');
  const [subdivision, setSubdivision] = useState('');
  const [tahasil, setTahasil] = useState('');
  const [blockSlug, setBlockSlug] = useState('');
  const [ulbName, setUlbName] = useState('');
  const [locality, setLocality] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [pincode, setPincode] = useState('');
  const [approxLat, setApproxLat] = useState('');
  const [approxLng, setApproxLng] = useState('');
  const [locationPrivacy, setLocationPrivacy] = useState<'approximate' | 'exact_after_contact'>(
    'approximate'
  );

  // Step 3: Property details
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [floorLabel, setFloorLabel] = useState('1st Floor');
  const [totalFloors, setTotalFloors] = useState('4');
  const [propertyAge, setPropertyAge] = useState('1-3 Years');
  const [furnishingStatus, setFurnishingStatus] = useState<FurnishingStatus>('Semi-Furnished');
  const [furnishingItems, setFurnishingItems] = useState<string[]>([]);
  const [areaSqFt, setAreaSqFt] = useState('1050');
  const [areaUnit, setAreaUnit] = useState('sq ft');
  const [facing, setFacing] = useState('East');
  const [roadWidthFt, setRoadWidthFt] = useState('20');
  const [parkingType, setParkingType] = useState('Covered Bike & Car');

  // Step 4: Rooms & Layout
  const [bhkLabel, setBhkLabel] = useState('2 BHK');
  const [bedrooms, setBedrooms] = useState('2');
  const [bathrooms, setBathrooms] = useState('2');
  const [balconies, setBalconies] = useState('1');
  // PG / Room specifics
  const [pgBedCount, setPgBedCount] = useState('1');
  const [pgBedType, setPgBedType] = useState<'Single Bed' | 'Double Bed' | 'Shared Bed'>(
    'Single Bed'
  );
  const [pgBathroomType, setPgBathroomType] = useState<'Attached Bathroom' | 'Common Bathroom'>(
    'Attached Bathroom'
  );
  const [pgMeals, setPgMeals] = useState(false);
  const [pgWifi, setPgWifi] = useState(true);
  const [pgLaundry, setPgLaundry] = useState(false);
  const [pgHousekeeping, setPgHousekeeping] = useState(false);
  // Commercial specifics
  const [frontageFt, setFrontageFt] = useState('');
  const [suitableUses, setSuitableUses] = useState<string[]>([]);
  // Optional multi-unit
  const [multiUnitEnabled, setMultiUnitEnabled] = useState(false);
  const [units, setUnits] = useState<
    Array<{
      unitNumber: string;
      floorLabel: string;
      unitType: string;
      monthlyRent: number;
      securityDeposit: number;
      availabilityStatus: PropertyUnit['availabilityStatus'];
    }>
  >([]);

  // Step 5: Amenities & Rules
  const [amenities, setAmenities] = useState<string[]>(['24/7 Water', 'Electricity']);
  const [petsAllowed, setPetsAllowed] = useState(false);
  const [smokingAllowed, setSmokingAllowed] = useState(false);
  const [nonVegAllowed, setNonVegAllowed] = useState(true);
  const [noticePeriodDays, setNoticePeriodDays] = useState('30');
  const [ruleNotes, setRuleNotes] = useState('');

  // Step 6: Photos & Video
  const [photos, setPhotos] = useState<PhotoDraftItem[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [videoData, setVideoData] = useState<PropertyMediaVideo | null>(null);
  const [videoUploadFailed, setVideoUploadFailed] = useState(false);

  // Step 7: Rent & Deposit
  const [monthlyRent, setMonthlyRent] = useState('10000');
  const [securityDeposit, setSecurityDeposit] = useState('20000');
  const [maintenanceCharge, setMaintenanceCharge] = useState('0');
  const [electricityArrangement, setElectricityArrangement] = useState<
    'Included' | 'Separate Meter' | 'Actual Usage' | 'Fixed Charge'
  >('Separate Meter');
  const [waterCharge, setWaterCharge] = useState<'Included' | 'Separate' | 'Fixed'>('Included');
  const [brokerageApplicable, setBrokerageApplicable] = useState(false);
  const [brokerageAmount, setBrokerageAmount] = useState('0');

  // Step 8: Tenant Preferences
  const [tenantPreferences, setTenantPreferences] = useState<string[]>(['Family']);

  // Step 9: Availability
  const [availabilityStatus, setAvailabilityStatus] = useState<'available' | 'available_soon'>(
    'available'
  );
  const [availableFrom, setAvailableFrom] = useState(new Date().toISOString().slice(0, 10));
  const [minRentalPeriodMonths, setMinRentalPeriodMonths] = useState('6');
  const [preferredDurationMonths, setPreferredDurationMonths] = useState('11');

  // Step 10: Contact preferences
  const [showPhone, setShowPhone] = useState(true);
  const [allowWhatsApp, setAllowWhatsApp] = useState(true);
  const [allowEnquiry, setAllowEnquiry] = useState(true);
  const [contactPhone, setContactPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [publishStageStatus, setPublishStageStatus] = useState<string | null>(null);
  const [failureCategory, setFailureCategory] = useState<
    'Property save failed' | 'Photo upload failed' | 'Video upload failed' | 'Publishing failed' | null
  >(null);
  const [validationPassed, setValidationPassed] = useState(false);
  const [publishedSuccess, setPublishedSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasSavedDraftPrompt, setHasSavedDraftPrompt] = useState(false);

  useEffect(() => {
    updateSeoMeta({
      title: editId ? 'Edit Rental Listing — GharSetu Odisha' : 'List Your Property — GharSetu Odisha',
      description: 'Publish a genuine rental property across any district, block, or town of Odisha.',
      canonicalPath: '/owner/list-property',
    });
    fetchPlatformSettings().then(setSettings);
  }, [editId]);

  useEffect(() => {
    if (loading) return;
    if (!firebaseUser) {
      navigate('/owner/login');
      return;
    }
    if (!contactPhone && profile?.mobile) {
      setContactPhone(profile.mobile);
      setWhatsappNumber(profile.mobile);
    }
  }, [firebaseUser, profile, loading, navigate, contactPhone]);

  // Load existing property for edit or duplicate
  useEffect(() => {
    const targetId = editId || duplicateId;
    if (!targetId) {
      const rawDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (rawDraft) setHasSavedDraftPrompt(true);
      return;
    }
    Promise.all([
      fetchPropertyBySlugOrId(targetId),
      fetchPropertyPhotos(targetId).catch(() => []),
      fetchPropertyUnits(targetId).catch(() => []),
      fetchPropertyContact(targetId).catch(() => null),
    ]).then(([prop, propPhotos, propUnits, propContact]) => {
      if (!prop) return;
      if (editId) {
        if (firebaseUser && prop.ownerId !== firebaseUser.uid) {
          setSubmitError('Permission denied: You can only edit rental listings owned by your account.');
          return;
        }
        setDraftPropertyId(prop.id);
        setExistingPropertyCode(prop.propertyCode);
        setExistingCounts({
          views: prop.viewsCount || 0,
          enquiries: prop.enquiriesCount || 0,
          shares: prop.sharesCount || 0,
        });
      }
      setCategory(prop.category);
      setPropertyType(prop.propertyType);
      setSubType(prop.subType || '');
      setDistrictSlug(prop.districtSlug);
      setSubdivision(prop.subdivision || '');
      setTahasil(prop.tahasil || '');
      setBlockSlug(prop.blockSlug || '');
      setUlbName(prop.ulbName || '');
      setLocality(prop.locality);
      setAddress(prop.address || '');
      setLandmark(prop.landmark || '');
      setPincode(prop.pincode || '');
      setApproxLat(typeof prop.approxLat === 'number' ? String(prop.approxLat) : '');
      setApproxLng(typeof prop.approxLng === 'number' ? String(prop.approxLng) : '');
      setLocationPrivacy(prop.locationPrivacy || 'approximate');
      setTitle(duplicateId ? `${prop.title} (Copy)` : prop.title);
      setDescription(prop.description || '');
      setFloorLabel(prop.floorLabel || 'Ground Floor');
      setTotalFloors(String(prop.totalFloors || 1));
      setPropertyAge(prop.propertyAge || '');
      setFurnishingStatus(prop.furnishingStatus);
      setFurnishingItems(prop.furnishingItems || []);
      setAreaSqFt(String(prop.areaSqFt || ''));
      setAreaUnit(prop.areaUnit || 'sq ft');
      setFacing(prop.facing || '');
      setRoadWidthFt(String(prop.roadWidthFt || ''));
      setParkingType(prop.parkingType || '');
      setBhkLabel(prop.bhkLabel || '2 BHK');
      setBedrooms(String(prop.bedrooms || 0));
      setBathrooms(String(prop.bathrooms || 0));
      setBalconies(String(prop.balconies || 0));
      setAmenities(prop.amenities || []);
      setTenantPreferences(prop.tenantPreferences || []);
      setMonthlyRent(String(prop.monthlyRent));
      setSecurityDeposit(String(prop.securityDeposit));
      setMaintenanceCharge(String(prop.maintenanceCharge));
      setElectricityArrangement(prop.electricityArrangement || 'Separate Meter');
      setWaterCharge(prop.waterCharge || 'Included');
      setBrokerageApplicable(Boolean(prop.brokerageApplicable));
      setBrokerageAmount(String(prop.brokerageAmount || 0));
      setAvailableFrom(prop.availableFrom || new Date().toISOString().slice(0, 10));
      setMinRentalPeriodMonths(String(prop.minRentalPeriodMonths || 6));
      setPreferredDurationMonths(String(prop.preferredDurationMonths || 11));
      setMultiUnitEnabled(Boolean(prop.multiUnitEnabled));
      if (prop.video?.url && isDisplayableMediaUrl(prop.video.url)) {
        setVideoData(prop.video);
      } else if (isDisplayableMediaUrl(prop.videoUrl)) {
        setVideoData({ url: prop.videoUrl, path: '', type: 'video' });
      } else {
        setVideoData(null);
      }

      const loadedPhotos: PhotoDraftItem[] = [];
      const seen = new Set<string>();
      if (Array.isArray(prop.images)) {
        prop.images.forEach((img, idx) => {
          if (!isDisplayableMediaUrl(img?.url) || seen.has(img.url)) return;
          seen.add(img.url);
          loadedPhotos.push({
            id: `existing_img_${idx}`,
            previewUrl: img.thumbUrl || img.url,
            uploadedUrl: img.url,
            storagePath: img.path || '',
            category: img.category || (idx === 0 ? 'Cover / Exterior' : 'Other'),
            caption: img.caption,
            isCover: Boolean(img.isCover),
            uploadStatus: 'uploaded',
          });
        });
      }
      propPhotos.forEach((p, idx) => {
        if (!isDisplayableMediaUrl(p.largeUrl) || seen.has(p.largeUrl)) return;
        seen.add(p.largeUrl);
        loadedPhotos.push({
          id: p.id || `sub_img_${idx}`,
          previewUrl: isDisplayableMediaUrl(p.thumbUrl) ? p.thumbUrl : p.largeUrl,
          uploadedUrl: p.largeUrl,
          storagePath: '',
          category: p.category,
          caption: p.caption,
          isCover: p.isCover,
          uploadStatus: 'uploaded',
        });
      });
      setPhotos(loadedPhotos);
      setUnits(
        propUnits.map((u) => ({
          unitNumber: u.unitNumber,
          floorLabel: u.floorLabel,
          unitType: u.unitType,
          monthlyRent: u.monthlyRent,
          securityDeposit: u.securityDeposit || 0,
          availabilityStatus: u.availabilityStatus,
        }))
      );
      if (propContact) {
        setShowPhone(propContact.showPhone);
        setAllowWhatsApp(propContact.allowWhatsApp);
        setAllowEnquiry(propContact.allowEnquiry);
        setContactPhone(propContact.contactPhone || '');
        setWhatsappNumber(propContact.whatsappNumber || '');
      }
    });
  }, [editId, duplicateId]);

  // Persist local draft progress automatically
  useEffect(() => {
    if (editId || duplicateId) return;
    const draftPayload = {
      step,
      category,
      propertyType,
      districtSlug,
      blockSlug,
      ulbName,
      locality,
      address,
      landmark,
      pincode,
      title,
      description,
      monthlyRent,
      securityDeposit,
      maintenanceCharge,
      furnishingStatus,
      tenantPreferences,
    };
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftPayload));
    } catch {
      // Ignore quota errors
    }
  }, [
    editId,
    duplicateId,
    step,
    category,
    propertyType,
    districtSlug,
    blockSlug,
    ulbName,
    locality,
    address,
    landmark,
    pincode,
    title,
    description,
    monthlyRent,
    securityDeposit,
    maintenanceCharge,
    furnishingStatus,
    tenantPreferences,
  ]);

  const initialStepRef = useRef(true);
  useEffect(() => {
    if (initialStepRef.current) {
      initialStepRef.current = false;
      return;
    }
    scrollPageToTopInstant();
  }, [step]);

  const restoreLocalDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.category) setCategory(d.category);
      if (d.propertyType) setPropertyType(d.propertyType);
      if (d.districtSlug) setDistrictSlug(d.districtSlug);
      if (d.blockSlug) setBlockSlug(d.blockSlug);
      if (d.ulbName) setUlbName(d.ulbName);
      if (d.locality) setLocality(d.locality);
      if (d.address) setAddress(d.address);
      if (d.landmark) setLandmark(d.landmark);
      if (d.pincode) setPincode(d.pincode);
      if (d.title) setTitle(d.title);
      if (d.description) setDescription(d.description);
      if (d.monthlyRent) setMonthlyRent(d.monthlyRent);
      if (d.securityDeposit) setSecurityDeposit(d.securityDeposit);
      if (d.maintenanceCharge) setMaintenanceCharge(d.maintenanceCharge);
      if (d.furnishingStatus) setFurnishingStatus(d.furnishingStatus);
      if (Array.isArray(d.tenantPreferences)) setTenantPreferences(d.tenantPreferences);
      if (typeof d.step === 'number') setStep(d.step);
      setHasSavedDraftPrompt(false);
    } catch {
      setHasSavedDraftPrompt(false);
    }
  };

  const selectedDistrict = useMemo(() => getDistrictBySlug(districtSlug), [districtSlug]);
  const selectedTypeMeta = useMemo(
    () => PROPERTY_TYPES.find((t) => t.value === propertyType),
    [propertyType]
  );

  const estimatedMonthlyCost =
    (Number(monthlyRent) || 0) + (Number(maintenanceCharge) || 0);

  const handlePhotoFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    if (fileList.length === 0) return;

    const maxPhotos = settings?.maxPhotosPerProperty || 15;
    if (photos.length + fileList.length > maxPhotos) {
      setPhotoError(`Maximum ${maxPhotos} photos allowed per property.`);
      return;
    }

    setPhotoError(null);
    const nextItems: PhotoDraftItem[] = [];
    for (const file of fileList) {
      if (!file.type.startsWith('image/')) {
        setPhotoError('Only JPG, PNG, or WebP images are supported.');
        continue;
      }
      if (file.size > (settings?.maxImageSizeMb || 10) * 1024 * 1024) {
        setPhotoError(`Each image must be under ${settings?.maxImageSizeMb || 10} MB.`);
        continue;
      }
      const localPreview = URL.createObjectURL(file);
      nextItems.push({
        id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: localPreview,
        category: photos.length === 0 && nextItems.length === 0 ? 'Cover / Exterior' : 'Living Room',
        isCover: photos.length === 0 && nextItems.length === 0,
        uploadStatus: 'pending',
      });
    }
    if (nextItems.length > 0) {
      setPhotos((prev) => [...prev, ...nextItems]);
    }
    e.target.value = '';
  };

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setVideoUploadFailed(false);
    if (file.size > 15 * 1024 * 1024) {
      setPhotoError('Video file must be 15 MB or smaller.');
      e.target.value = '';
      return;
    }
    const allowed = ['video/mp4', 'video/webm', 'video/quicktime'];
    if (file.type && !allowed.includes(file.type)) {
      setPhotoError('Only MP4 or WebM videos are supported.');
      e.target.value = '';
      return;
    }
    setPendingVideoFile(file);
    e.target.value = '';
  };

  const toMediaImageArray = (items: PhotoDraftItem[]): PropertyMediaImage[] =>
    items
      .filter((p) => isDisplayableMediaUrl(p.uploadedUrl))
      .map((p, idx) => ({
        url: p.uploadedUrl!,
        path: p.storagePath || '',
        type: 'image',
        thumbUrl: p.thumbUrl || p.uploadedUrl!,
        mediumUrl: p.mediumUrl || p.uploadedUrl!,
        category: p.category,
        ...(p.caption ? { caption: p.caption } : {}),
        isCover: idx === 0 ? true : Boolean(p.isCover),
      }));

  const handleStagedSubmit = async (
    targetMode: 'draft' | 'publish',
    options?: { skipVideo?: boolean }
  ) => {
    await auth.authStateReady();
    const currentUser = auth.currentUser;
    if (!firebaseUser || !currentUser) {
      setFailureCategory('Property save failed');
      setSubmitError('Please sign in as an owner before creating a property.');
      return;
    }
    if (!selectedDistrict) {
      setFailureCategory('Property save failed');
      setSubmitError('Required property field missing: Please select an Odisha district in Step 2.');
      return;
    }
    if (title.trim().length < 5) {
      setFailureCategory('Property save failed');
      setSubmitError('Required property field missing: Please enter a clear property title (at least 5 characters) in Step 3.');
      return;
    }
    if (!locality.trim()) {
      setFailureCategory('Property save failed');
      setSubmitError('Required property field missing: Please enter a locality, village, or town in Step 2.');
      return;
    }

    const parsedLat = approxLat.trim() ? Number(approxLat.trim()) : undefined;
    const parsedLng = approxLng.trim() ? Number(approxLng.trim()) : undefined;

    setSubmitting(true);
    setSubmitError(null);
    setFailureCategory(null);
    setValidationPassed(false);
    setPublishedSuccess(false);
    if (options?.skipVideo) {
      setPendingVideoFile(null);
      setVideoUploadFailed(false);
    }

    let activePropertyId = draftPropertyId;
    let workingPhotos = [...photos];
    let activeVideo = options?.skipVideo ? null : videoData;

    // --- STAGE A: Save Draft first (creates or updates the single properties/{propertyId} doc) ---
    try {
      setPublishStageStatus('Saving property...');
      const ownerBadges: string[] = [];
      if (profile?.phoneVerified) ownerBadges.push('Phone Verified');
      if (profile?.emailVerified || currentUser.emailVerified) ownerBadges.push('Email Verified');
      if (profile?.identityVerified) ownerBadges.push('Identity Verified');
      if (profile?.propertyVerified) ownerBadges.push('Property Verified');

      const blockObj = selectedDistrict.blocks.find((b) => b.slug === blockSlug);
      const alreadyUploadedImages = toMediaImageArray(workingPhotos);

      const draftResult = await savePropertyDraft({
        existingId: activePropertyId || undefined,
        existingPropertyCode,
        existingViewsCount: existingCounts.views,
        existingEnquiriesCount: existingCounts.enquiries,
        existingSharesCount: existingCounts.shares,
        ownerId: currentUser.uid,
        ownerName: profile?.fullName || currentUser.displayName || 'Property Owner',
        ownerType: profile?.ownerType || 'Individual Owner',
        ownerBadges,
        data: {
          category,
          propertyType,
          subType,
          title,
          description,
          districtSlug: selectedDistrict.slug,
          districtName: selectedDistrict.name,
          subdivision: subdivision || selectedDistrict.subdivisions[0] || '',
          tahasil,
          blockSlug: blockObj?.slug || '',
          blockName: blockObj?.name || '',
          ulbName,
          locality,
          address,
          landmark,
          pincode,
          locationPrivacy,
          ...(typeof parsedLat === 'number' && Number.isFinite(parsedLat) ? { approxLat: parsedLat } : {}),
          ...(typeof parsedLng === 'number' && Number.isFinite(parsedLng) ? { approxLng: parsedLng } : {}),
          monthlyRent: Number(monthlyRent || 0),
          securityDeposit: Number(securityDeposit || 0),
          maintenanceCharge: Number(maintenanceCharge || 0),
          electricityArrangement,
          waterCharge,
          brokerageApplicable,
          brokerageAmount: brokerageApplicable ? Number(brokerageAmount || 0) : 0,
          availableFrom,
          minRentalPeriodMonths: Number(minRentalPeriodMonths || 1),
          preferredDurationMonths: Number(preferredDurationMonths || 11),
          floorLabel,
          totalFloors: Number(totalFloors || 1),
          propertyAge,
          furnishingStatus,
          furnishingItems,
          bedrooms: selectedTypeMeta?.supportsBhk ? Number(bedrooms || 0) : 0,
          bathrooms: Number(bathrooms || 0),
          balconies: Number(balconies || 0),
          bhkLabel: selectedTypeMeta?.supportsBhk ? bhkLabel : '',
          areaSqFt: Number(areaSqFt || 0),
          areaUnit,
          facing,
          roadWidthFt: Number(roadWidthFt || 0),
          parkingType,
          amenities,
          tenantPreferences,
          rules: {
            petsAllowed,
            smokingAllowed,
            nonVegAllowed,
            noticePeriodDays: Number(noticePeriodDays || 30),
            notes: ruleNotes,
          },
          pgDetails: selectedTypeMeta?.supportsPgRooms
            ? {
                bedCount: Number(pgBedCount || 1),
                bedType: pgBedType,
                bathroomType: pgBathroomType,
                mealsIncluded: pgMeals,
                wifiIncluded: pgWifi,
                laundryIncluded: pgLaundry,
                housekeepingIncluded: pgHousekeeping,
              }
            : undefined,
          commercialDetails: selectedTypeMeta?.supportsCommercial
            ? {
                frontageFt: Number(frontageFt || 0),
                suitableUses,
              }
            : undefined,
          multiUnitEnabled,
          images: alreadyUploadedImages,
          ...(activeVideo ? { video: activeVideo, videoUrl: activeVideo.url } : { videoUrl: '' }),
          showPhone,
          allowWhatsApp,
          allowEnquiry,
          contactPhone,
          whatsappNumber,
          availabilityStatus,
        },
        photos: alreadyUploadedImages.map((img, idx) => ({
          thumbUrl: img.thumbUrl || img.url,
          mediumUrl: img.mediumUrl || img.url,
          largeUrl: img.url,
          category: img.category || 'Other',
          caption: img.caption,
          order: idx,
          isCover: Boolean(img.isCover),
        })),
        units: multiUnitEnabled ? units : undefined,
      });

      activePropertyId = draftResult.propertyId;
      setDraftPropertyId(draftResult.propertyId);
      setExistingPropertyCode(draftResult.propertyCode);
    } catch (err) {
      setFailureCategory('Property save failed');
      setSubmitError(formatPublishError(err).message);
      setPublishStageStatus(null);
      setSubmitting(false);
      return;
    }

    let mediaUploadedInRun = false;
    // --- STAGE B: Upload pending Images ---
    const pendingIndices = workingPhotos
      .map((item, index) => (item.file && item.uploadStatus !== 'uploaded' ? index : -1))
      .filter((idx) => idx >= 0);

    if (pendingIndices.length > 0) {
      for (let stepIdx = 0; stepIdx < pendingIndices.length; stepIdx++) {
        const idx = pendingIndices[stepIdx];
        const targetItem = workingPhotos[idx];
        if (!targetItem.file) continue;

        setPublishStageStatus(`Uploading photos ${stepIdx + 1} of ${pendingIndices.length}...`);
        workingPhotos = workingPhotos.map((p, i) =>
          i === idx ? { ...p, uploadStatus: 'uploading', uploadError: undefined } : p
        );
        setPhotos(workingPhotos);

        try {
          const variants = await optimizePropertyPhoto(targetItem.file);
          const uploaded = await uploadPropertyImageToStorage({
            propertyId: activePropertyId,
            blob: variants.large,
            variants,
            filename: targetItem.file.name.replace(/\.[^.]+$/, '.webp'),
            category: targetItem.category,
            caption: targetItem.caption,
            isCover: targetItem.isCover,
          });
          mediaUploadedInRun = true;
          workingPhotos = workingPhotos.map((p, i) =>
            i === idx
              ? {
                  ...p,
                  uploadedUrl: uploaded.url,
                  thumbUrl: uploaded.thumbUrl || uploaded.url,
                  mediumUrl: uploaded.mediumUrl || uploaded.url,
                  storagePath: uploaded.path,
                  uploadStatus: 'uploaded',
                  uploadError: undefined,
                }
              : p
          );
          setPhotos(workingPhotos);
        } catch (err) {
          const msg = formatPublishError(err).message;
          workingPhotos = workingPhotos.map((p, i) =>
            i === idx ? { ...p, uploadStatus: 'failed', uploadError: msg } : p
          );
          setPhotos(workingPhotos);

          // Persist any already-uploaded photos onto the saved draft before stopping
          await syncPropertyMediaToDraft({
            propertyId: activePropertyId,
            images: toMediaImageArray(workingPhotos),
            video: activeVideo,
          }).catch(() => undefined);

          setFailureCategory('Photo upload failed');
          setSubmitError(
            `${msg} Your property draft (${activePropertyId}) is safely saved—you can retry or remove the failed photo without creating duplicates.`
          );
          setPublishStageStatus(null);
          setSubmitting(false);
          return;
        }
      }
    }

    // --- STAGE C: Upload optional Video separately ---
    if (pendingVideoFile && !options?.skipVideo) {
      setPublishStageStatus('Uploading video...');
      try {
        const uploadedVideo = await uploadPropertyVideoToStorage({
          propertyId: activePropertyId,
          file: pendingVideoFile,
        });
        mediaUploadedInRun = true;
        activeVideo = uploadedVideo;
        setVideoData(uploadedVideo);
        setPendingVideoFile(null);
        setVideoUploadFailed(false);
      } catch (err) {
        await syncPropertyMediaToDraft({
          propertyId: activePropertyId,
          images: toMediaImageArray(workingPhotos),
          video: activeVideo,
        }).catch(() => undefined);

        setVideoUploadFailed(true);
        setFailureCategory('Video upload failed');
        setSubmitError(
          `Video upload failed. You can retry or continue without video. (${formatPublishError(err).message})`
        );
        setPublishStageStatus(null);
        setSubmitting(false);
        return;
      }
    }

    // Sync final verified media URLs onto the saved draft document when media changed
    if (mediaUploadedInRun || options?.skipVideo) {
      try {
        setPublishStageStatus('Saving uploaded media...');
        await syncPropertyMediaToDraft({
          propertyId: activePropertyId,
          images: toMediaImageArray(workingPhotos),
          video: activeVideo,
        });
      } catch (err) {
        setFailureCategory('Property save failed');
        setSubmitError(formatPublishError(err).message);
        setPublishStageStatus(null);
        setSubmitting(false);
        return;
      }
    }

    if (targetMode === 'draft') {
      setPublishStageStatus('Property draft saved successfully.');
      setSubmitting(false);
      return;
    }

    // --- STAGE D & E: Validate listing & Publish SAME document ---
    try {
      setPublishStageStatus('Validating listing...');
      const targetStatus = settings?.requireAdminApproval ? 'pending_review' : 'published';
      setPublishStageStatus('Publishing listing...');
      const pubRes = await validateAndPublishProperty({
        propertyId: activePropertyId,
        targetStatus,
        availabilityStatus,
      });

      setValidationPassed(true);
      setPublishedSuccess(true);
      setPublishStageStatus('Property published successfully.');
      localStorage.removeItem(DRAFT_STORAGE_KEY);

      if (targetStatus === 'published') {
        navigate(`/property/${pubRes.slug}`);
      } else {
        navigate('/owner/dashboard');
      }
    } catch (err) {
      setFailureCategory('Publishing failed');
      setSubmitError(formatPublishError(err).message);
      setPublishStageStatus(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !firebaseUser) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="surface-architectural rounded-[16px] p-6 text-[13px] font-medium text-[#718096]">
          Loading wizard...
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F1F2FC] min-h-screen">
      <div className="banner-coastal-navy relative overflow-hidden border-b border-white/10 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]"
        />
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#16B8A6]">
              Step {step} of {STEPS.length} · {STEPS[step - 1]}
            </p>
            <span className="font-mono text-[12px] font-bold text-[#F28A35] tabular-nums">
              {Math.round((step / STEPS.length) * 100)}% complete
            </span>
          </div>
          <h1 className="mt-1.5 font-display text-[26px] font-extrabold text-white sm:text-[30px]">
            {editId ? 'Edit Rental Listing' : 'Create Rental Property Listing'}
          </h1>

          {/* Step Progress Bar */}
          <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
            {STEPS.map((label, i) => {
              const num = i + 1;
              const active = num === step;
              const done = num < step;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(num)}
                  title={label}
                  aria-label={`Step ${num}: ${label}`}
                  className={`h-2.5 flex-1 min-w-5 rounded-full transition-colors ${
                    active ? 'bg-[#F28A35]' : done ? 'bg-[#16B8A6]' : 'bg-white/20'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {hasSavedDraftPrompt && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#F28A35]/30 bg-[#F28A35]/10 p-4 text-[12px]">
            <span className="font-semibold text-[#17233D]">
              You have an unfinished property draft saved locally.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={restoreLocalDraft}
                className="btn-gradient-primary rounded-[10px] px-3.5 py-1.5 font-semibold text-white"
              >
                Continue Listing
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem(DRAFT_STORAGE_KEY);
                  setHasSavedDraftPrompt(false);
                }}
                className="rounded-[10px] border border-[#17233D]/15 bg-white px-3.5 py-1.5 font-medium text-[#17233D] hover:bg-[#F7F8FE]"
              >
                Discard Draft
              </button>
            </div>
          </div>
        )}

        <div className="surface-architectural rounded-[18px] p-5 sm:p-7">
        {/* Step 1: Property Type */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-display text-[17px] font-bold text-[#17233D]">
              1. What kind of property are you renting out?
            </h2>

            <div className="grid grid-cols-3 gap-2.5">
              {(['residential', 'commercial', 'other'] as PropertyCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    const first = PROPERTY_TYPES.find((t) => t.category === cat);
                    if (first) setPropertyType(first.value);
                  }}
                  className={`rounded-[12px] border py-2.5 text-[13px] font-semibold capitalize transition-all ${
                    category === cat
                      ? 'btn-gradient-primary border-transparent text-white shadow-sm'
                      : 'border-[#17233D]/10 bg-[#F7F8FE] text-[#17233D] hover:bg-[#F1F2FC]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {PROPERTY_TYPES.filter((t) => t.category === category).map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setPropertyType(t.value)}
                  className={`rounded-[12px] border p-3 text-left text-[13px] font-medium transition-all ${
                    propertyType === t.value
                      ? 'border-[#4169F5] bg-[#4169F5]/8 text-[#4169F5] ring-1 ring-[#4169F5]'
                      : 'border-[#17233D]/10 bg-white text-[#17233D] hover:border-[#4169F5]/40'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 2: Location */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-[17px] font-bold text-[#17233D]">
              2. Odisha Location (District &rarr; Block / ULB &rarr; Locality)
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">District *</label>
                <select
                  value={districtSlug}
                  onChange={(e) => {
                    setDistrictSlug(e.target.value);
                    setBlockSlug('');
                    setUlbName('');
                    setSubdivision('');
                  }}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  {ODISHA_DISTRICTS.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Subdivision</label>
                <select
                  value={subdivision}
                  onChange={(e) => setSubdivision(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  <option value="">Select Subdivision</option>
                  {selectedDistrict?.subdivisions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Block (Rural / Semi-Urban)
                </label>
                <select
                  value={blockSlug}
                  onChange={(e) => setBlockSlug(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  <option value="">Not applicable / Select Block</option>
                  {selectedDistrict?.blocks.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.name} Block
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Urban Local Body (City / Town / NAC)
                </label>
                <select
                  value={ulbName}
                  onChange={(e) => setUlbName(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  <option value="">Not inside ULB / Select Town</option>
                  {selectedDistrict?.ulbs.map((u) => (
                    <option key={u.name} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Locality / Village / Ward *
                </label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Saheed Nagar, Bidanasi, Gopalpur"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">PIN Code</label>
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="e.g. 751007"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Tahasil (Optional)
                </label>
                <input
                  type="text"
                  value={tahasil}
                  onChange={(e) => setTahasil(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Nearby Landmark
                </label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Near Medical Square, Railway Station"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Full Address (Street / Plot / House No. — Optional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Plot 42, Lane 3, near Sai Mandir Road"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Latitude (Optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={approxLat}
                  onChange={(e) => setApproxLat(e.target.value)}
                  placeholder="e.g. 20.2961"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Longitude (Optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={approxLng}
                  onChange={(e) => setApproxLng(e.target.value)}
                  placeholder="e.g. 85.8245"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <label className="block text-[12px] font-semibold text-[#17233D]">
                Address & Location Privacy
              </label>
              <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setLocationPrivacy('approximate')}
                  className={`rounded-[12px] border p-3.5 text-left text-[12px] transition-colors ${
                    locationPrivacy === 'approximate'
                      ? 'border-[#4169F5] bg-[#4169F5]/8 text-[#17233D]'
                      : 'border-[#17233D]/10 bg-[#F7F8FE] text-[#718096]'
                  }`}
                >
                  <p className="font-semibold text-[#17233D]">Approximate Area Only</p>
                  <p className="mt-0.5">Public visitors see locality & landmark, not house number.</p>
                </button>
                <button
                  type="button"
                  onClick={() => setLocationPrivacy('exact_after_contact')}
                  className={`rounded-[12px] border p-3.5 text-left text-[12px] transition-colors ${
                    locationPrivacy === 'exact_after_contact'
                      ? 'border-[#4169F5] bg-[#4169F5]/8 text-[#17233D]'
                      : 'border-[#17233D]/10 bg-[#F7F8FE] text-[#718096]'
                  }`}
                >
                  <p className="font-semibold text-[#17233D]">Exact Directions After Contact</p>
                  <p className="mt-0.5">Share exact house/plot location only when contacted.</p>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Property Details */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-[17px] font-bold text-[#17233D]">
              3. Basic Property Details
            </h2>

            <div>
              <label className="block text-[12px] font-semibold text-[#17233D]">
                Listing Title *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 2 BHK Semi-Furnished Family Flat in Saheed Nagar"
                className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#17233D]">
                Description (Max 3,000 chars)
              </label>
              <textarea
                rows={4}
                maxLength={3000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe natural light, ventilation, water supply, nearby schools/offices, and access..."
                className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Floor</label>
                <select
                  value={floorLabel}
                  onChange={(e) => setFloorLabel(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  {[
                    'Ground Floor',
                    '1st Floor',
                    '2nd Floor',
                    '3rd Floor',
                    '4th Floor',
                    '5th+ Floor',
                    'Entire Building',
                  ].map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Total Floors</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={totalFloors}
                  onChange={(e) => setTotalFloors(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Property Age</label>
                <select
                  value={propertyAge}
                  onChange={(e) => setPropertyAge(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  <option value="New Construction">New Construction</option>
                  <option value="1-3 Years">1-3 Years</option>
                  <option value="3-5 Years">3-5 Years</option>
                  <option value="5-10 Years">5-10 Years</option>
                  <option value="10+ Years">10+ Years</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Area</label>
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type="number"
                    min={0}
                    value={areaSqFt}
                    onChange={(e) => setAreaSqFt(e.target.value)}
                    className="w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-2.5 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                  <select
                    value={areaUnit}
                    onChange={(e) => setAreaUnit(e.target.value)}
                    className="rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-2 text-[12px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  >
                    <option value="sq ft">sq ft</option>
                    <option value="sq yd">sq yd</option>
                    <option value="decimal">decimal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Facing</label>
                <select
                  value={facing}
                  onChange={(e) => setFacing(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  {['East', 'North', 'North-East', 'South', 'West', 'Other'].map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Road Width (ft)
                </label>
                <input
                  type="number"
                  min={0}
                  value={roadWidthFt}
                  onChange={(e) => setRoadWidthFt(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Furnishing Status *
                </label>
                <select
                  value={furnishingStatus}
                  onChange={(e) => setFurnishingStatus(e.target.value as FurnishingStatus)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  <option value="Unfurnished">Unfurnished</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Fully Furnished">Fully Furnished</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Parking</label>
                <input
                  type="text"
                  value={parkingType}
                  onChange={(e) => setParkingType(e.target.value)}
                  placeholder="e.g. Covered Car & Bike, Open Street"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {furnishingStatus !== 'Unfurnished' && (
              <div>
                <span className="block text-[12px] font-semibold text-[#17233D]">
                  Included Furnishing Items
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {FURNISHING_ITEMS.map((item) => {
                    const active = furnishingItems.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setFurnishingItems((prev) =>
                            active ? prev.filter((x) => x !== item) : [...prev, item]
                          )
                        }
                        className={`rounded-[10px] border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                          active
                            ? 'border-[#4169F5] bg-[#4169F5] text-white'
                            : 'border-[#17233D]/15 bg-white text-[#17233D] hover:bg-[#F7F8FE]'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Rooms & Layout */}
        {step === 4 && (
          <div className="space-y-5">
            <h2 className="font-display text-[17px] font-bold text-[#17233D]">
              4. Rooms, Layout & Inventory
            </h2>

            {selectedTypeMeta?.supportsBhk && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">BHK</label>
                  <select
                    value={bhkLabel}
                    onChange={(e) => setBhkLabel(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  >
                    {BHK_OPTIONS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Bedrooms</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Bathrooms</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Balconies</label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={balconies}
                    onChange={(e) => setBalconies(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            {selectedTypeMeta?.supportsPgRooms && (
              <div className="space-y-4 rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4">
                <p className="text-[12px] font-bold text-[#17233D]">Room / PG Configuration</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#718096]">Bed Count</label>
                    <input
                      type="number"
                      min={1}
                      value={pgBedCount}
                      onChange={(e) => setPgBedCount(e.target.value)}
                      className="mt-1 w-full rounded-[10px] border border-[#17233D]/15 bg-white px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#718096]">Bed Type</label>
                    <select
                      value={pgBedType}
                      onChange={(e) => setPgBedType(e.target.value as typeof pgBedType)}
                      className="mt-1 w-full rounded-[10px] border border-[#17233D]/15 bg-white px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:outline-none"
                    >
                      <option value="Single Bed">Single Bed</option>
                      <option value="Double Bed">Double Bed</option>
                      <option value="Shared Bed">Shared Bed</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#718096]">Bathroom</label>
                    <select
                      value={pgBathroomType}
                      onChange={(e) =>
                        setPgBathroomType(e.target.value as typeof pgBathroomType)
                      }
                      className="mt-1 w-full rounded-[10px] border border-[#17233D]/15 bg-white px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:outline-none"
                    >
                      <option value="Attached Bathroom">Attached Bathroom</option>
                      <option value="Common Bathroom">Common Bathroom</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-4 text-[12px] text-[#17233D]">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={pgMeals}
                      onChange={(e) => setPgMeals(e.target.checked)}
                      className="accent-[#4169F5]"
                    />
                    Meals Included
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={pgWifi}
                      onChange={(e) => setPgWifi(e.target.checked)}
                      className="accent-[#4169F5]"
                    />
                    Wi-Fi Included
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={pgLaundry}
                      onChange={(e) => setPgLaundry(e.target.checked)}
                      className="accent-[#4169F5]"
                    />
                    Laundry
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={pgHousekeeping}
                      onChange={(e) => setPgHousekeeping(e.target.checked)}
                      className="accent-[#4169F5]"
                    />
                    Housekeeping
                  </label>
                </div>
              </div>
            )}

            {selectedTypeMeta?.supportsCommercial && (
              <div className="space-y-3 rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4">
                <p className="text-[12px] font-bold text-[#17233D]">Commercial Specifications</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#718096]">Frontage (ft)</label>
                    <input
                      type="number"
                      min={0}
                      value={frontageFt}
                      onChange={(e) => setFrontageFt(e.target.value)}
                      className="mt-1 w-full rounded-[10px] border border-[#17233D]/15 bg-white px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#718096]">Washrooms</label>
                    <input
                      type="number"
                      min={0}
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                      className="mt-1 w-full rounded-[10px] border border-[#17233D]/15 bg-white px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <span className="block text-[12px] font-medium text-[#718096]">Suitable Business Use</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {COMMERCIAL_SUITABLE_USES.map((use) => {
                      const active = suitableUses.includes(use);
                      return (
                        <button
                          key={use}
                          type="button"
                          onClick={() =>
                            setSuitableUses((prev) =>
                              active ? prev.filter((u) => u !== use) : [...prev, use]
                            )
                          }
                          className={`rounded-[10px] border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                            active
                              ? 'border-[#4169F5] bg-[#4169F5] text-white'
                              : 'border-[#17233D]/15 bg-white text-[#17233D] hover:bg-[#F1F2FC]'
                          }`}
                        >
                          {use}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Optional Multi-Unit Inventory */}
            <div className="border-t border-[#17233D]/10 pt-4">
              <label className="flex items-center gap-2 text-[12px] font-semibold text-[#17233D]">
                <input
                  type="checkbox"
                  checked={multiUnitEnabled}
                  onChange={(e) => setMultiUnitEnabled(e.target.checked)}
                  className="accent-[#4169F5]"
                />
                This building has multiple rentable units (flats, rooms, or shops)
              </label>

              {multiUnitEnabled && (
                <div className="mt-3 space-y-2.5">
                  {units.map((u, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 gap-2 rounded-[12px] border border-[#17233D]/10 bg-[#F7F8FE] p-3 sm:grid-cols-5"
                    >
                      <input
                        placeholder="Unit #"
                        value={u.unitNumber}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, unitNumber: e.target.value } : x
                            )
                          )
                        }
                        className="rounded-[8px] border border-[#17233D]/15 bg-white px-2.5 py-1.5 text-[12px]"
                      />
                      <input
                        placeholder="Floor"
                        value={u.floorLabel}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, floorLabel: e.target.value } : x
                            )
                          )
                        }
                        className="rounded-[8px] border border-[#17233D]/15 bg-white px-2.5 py-1.5 text-[12px]"
                      />
                      <input
                        type="number"
                        placeholder="Rent ₹"
                        value={u.monthlyRent}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, monthlyRent: Number(e.target.value) } : x
                            )
                          )
                        }
                        className="rounded-[8px] border border-[#17233D]/15 bg-white px-2.5 py-1.5 text-[12px] font-mono"
                      />
                      <select
                        value={u.availabilityStatus}
                        onChange={(e) =>
                          setUnits((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    availabilityStatus: e.target
                                      .value as PropertyUnit['availabilityStatus'],
                                  }
                                : x
                            )
                          )
                        }
                        className="rounded-[8px] border border-[#17233D]/15 bg-white px-2 py-1.5 text-[12px]"
                      >
                        <option value="available">Available</option>
                        <option value="currently_rented">Rented</option>
                        <option value="reserved">Reserved</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setUnits((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-[12px] font-semibold text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setUnits((prev) => [
                        ...prev,
                        {
                          unitNumber: `Unit ${prev.length + 1}`,
                          floorLabel: '1st Floor',
                          unitType: propertyType,
                          monthlyRent: Number(monthlyRent || 0),
                          securityDeposit: Number(securityDeposit || 0),
                          availabilityStatus: 'available',
                        },
                      ])
                    }
                    className="rounded-[10px] border border-[#17233D]/15 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#17233D] hover:bg-[#F7F8FE]"
                  >
                    + Add Rentable Unit
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 5: Facilities & Rules */}
        {step === 5 && (
          <div className="space-y-5">
            <h2 className="font-display text-[17px] font-bold text-[#17233D]">
              5. Facilities, Amenities & House Rules
            </h2>

            <div className="flex flex-wrap gap-2">
              {(category === 'commercial' ? COMMERCIAL_AMENITIES : RESIDENTIAL_AMENITIES).map(
                (am) => {
                  const active = amenities.includes(am);
                  return (
                    <button
                      key={am}
                      type="button"
                      onClick={() =>
                        setAmenities((prev) =>
                          active ? prev.filter((x) => x !== am) : [...prev, am]
                        )
                      }
                      className={`rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                        active
                          ? 'border-[#0F9687] bg-[#0F9687] text-white shadow-xs'
                          : 'border-[#17233D]/15 bg-[#F7F8FE] text-[#17233D] hover:bg-[#F1F2FC]'
                      }`}
                    >
                      {am}
                    </button>
                  );
                }
              )}
            </div>

            <div className="border-t border-[#17233D]/10 pt-4 space-y-3">
              <p className="text-[12px] font-bold text-[#17233D]">Property Rules</p>
              <div className="flex flex-wrap gap-4 text-[12px] text-[#17233D]">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={petsAllowed}
                    onChange={(e) => setPetsAllowed(e.target.checked)}
                    className="accent-[#4169F5]"
                  />
                  Pets Allowed
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={smokingAllowed}
                    onChange={(e) => setSmokingAllowed(e.target.checked)}
                    className="accent-[#4169F5]"
                  />
                  Smoking Allowed
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={nonVegAllowed}
                    onChange={(e) => setNonVegAllowed(e.target.checked)}
                    className="accent-[#4169F5]"
                  />
                  Non-Veg Cooking Allowed
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Notice Period (Days)</label>
                  <input
                    type="number"
                    min={0}
                    value={noticePeriodDays}
                    onChange={(e) => setNoticePeriodDays(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Additional Notes</label>
                  <input
                    type="text"
                    value={ruleNotes}
                    onChange={(e) => setRuleNotes(e.target.value)}
                    placeholder="e.g. Gate closes at 11 PM, Visitor parking outside"
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 6: Photos & Video */}
        {step === 6 && (
          <div className="space-y-5">
            <h2 className="font-display text-[17px] font-bold text-[#17233D]">
              6. Select Genuine Property Photos & Video
            </h2>
            <p className="text-[12px] text-[#718096]">
              Select up to {settings?.maxPhotosPerProperty || 15} real photos of your property. Your
              listing draft is saved in Firestore first, then photos and optional video upload to
              Firebase Storage for fast, permanent HTTPS delivery.
            </p>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-2 border-dashed border-[#4169F5]/30 bg-[#F7F8FE] p-6 text-center transition-colors hover:border-[#4169F5] hover:bg-[#F1F2FC]">
              <ImagePlus className="h-8 w-8 text-[#4169F5]" />
              <span className="mt-2 text-[14px] font-semibold text-[#17233D]">
                Select Photos (Camera or Gallery)
              </span>
              <span className="mt-1 text-[12px] text-[#718096]">JPG, PNG, or WebP</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={submitting}
                onChange={handlePhotoFiles}
                className="hidden"
              />
            </label>

            {photoError && (
              <p className="rounded-[12px] border border-red-200 bg-red-50 p-3 text-[12px] text-red-800">
                {photoError}
              </p>
            )}

            {photos.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="flex gap-3 rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-3"
                  >
                    <img
                      src={photo.uploadedUrl || photo.previewUrl}
                      alt={photo.category}
                      className="h-20 w-24 shrink-0 rounded-[10px] object-cover bg-white"
                    />
                    <div className="flex-1 space-y-2">
                      <select
                        value={photo.category}
                        onChange={(e) =>
                          setPhotos((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, category: e.target.value } : p
                            )
                          )
                        }
                        className="w-full rounded-[8px] border border-[#17233D]/15 bg-white px-2 py-1 text-[12px] text-[#17233D]"
                      >
                        {PHOTO_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`font-semibold ${
                            photo.uploadStatus === 'uploaded'
                              ? 'text-[#0F9687]'
                              : photo.uploadStatus === 'failed'
                              ? 'text-red-700'
                              : 'text-[#718096]'
                          }`}
                        >
                          {photo.uploadStatus === 'uploaded'
                            ? 'Uploaded'
                            : photo.uploadStatus === 'failed'
                            ? 'Upload failed'
                            : photo.uploadStatus === 'uploading'
                            ? 'Uploading...'
                            : 'Queued for upload'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) => {
                              const picked = { ...prev[idx], isCover: true };
                              const rest = prev
                                .filter((_, i) => i !== idx)
                                .map((p) => ({ ...p, isCover: false }));
                              return [picked, ...rest];
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-[8px] px-2 py-0.5 font-semibold ${
                            idx === 0 || photo.isCover
                              ? 'bg-[#4169F5] text-white'
                              : 'border border-[#17233D]/15 bg-white text-[#17233D]'
                          }`}
                        >
                          <Star className="h-3 w-3" />
                          {idx === 0 ? 'Cover Photo' : 'Set Cover'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (photo.previewUrl.startsWith('blob:')) {
                              URL.revokeObjectURL(photo.previewUrl);
                            }
                            setPhotos((prev) => prev.filter((_, i) => i !== idx));
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-red-700 hover:underline"
                        >
                          <Trash2 className="h-3 w-3" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-[#17233D]/10 pt-4">
              <label className="block text-[12px] font-semibold text-[#17233D]">
                Optional Short Property Video (MP4 / WebM, max 15 MB)
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border border-[#17233D]/15 bg-white px-3.5 py-2 text-[12px] font-semibold text-[#17233D] hover:bg-[#F7F8FE]">
                  <Upload className="h-3.5 w-3.5 text-[#4169F5]" />
                  {pendingVideoFile || videoData ? 'Change Video' : 'Select Video'}
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    disabled={submitting}
                    onChange={handleVideoFile}
                    className="hidden"
                  />
                </label>
                {pendingVideoFile && (
                  <span className="text-[12px] font-medium text-[#17233D]">
                    Selected: {pendingVideoFile.name} ({(pendingVideoFile.size / (1024 * 1024)).toFixed(1)} MB)
                  </span>
                )}
                {!pendingVideoFile && videoData?.url && (
                  <span className="text-[12px] font-semibold text-[#0F9687]">
                    Uploaded video attached
                  </span>
                )}
                {(pendingVideoFile || videoData) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingVideoFile(null);
                      setVideoData(null);
                      setVideoUploadFailed(false);
                    }}
                    className="text-[12px] font-semibold text-red-700 hover:underline"
                  >
                    Remove Video
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 7: Rent & Deposit */}
        {step === 7 && (
          <div className="space-y-4">
            <h2 className="font-display text-[17px] sm:text-[19px] font-bold text-[#17233D]">
              7. Rent, Deposit & Utility Charges
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Monthly Rent (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] font-mono tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Security Deposit (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] font-mono tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Maintenance Charge (₹ / mo)
                </label>
                <input
                  type="number"
                  min={0}
                  value={maintenanceCharge}
                  onChange={(e) => setMaintenanceCharge(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] font-mono tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-[14px] border border-[#4169F5]/20 bg-[#F7F8FE] p-4 text-[13px]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#718096]">
                Transparent Estimated Monthly Cost
              </p>
              <p className="mt-1 font-mono text-[20px] font-bold text-[#4169F5] tabular-nums">
                {formatINR(estimatedMonthlyCost)} / month
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Electricity</label>
                <select
                  value={electricityArrangement}
                  onChange={(e) =>
                    setElectricityArrangement(e.target.value as typeof electricityArrangement)
                  }
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  <option value="Separate Meter">Separate Meter</option>
                  <option value="Actual Usage">Actual Usage</option>
                  <option value="Included">Included</option>
                  <option value="Fixed Charge">Fixed Charge</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">Water Charge</label>
                <select
                  value={waterCharge}
                  onChange={(e) => setWaterCharge(e.target.value as typeof waterCharge)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                >
                  <option value="Included">Included</option>
                  <option value="Separate">Separate</option>
                  <option value="Fixed">Fixed</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <label className="flex items-center gap-2 text-[12px] font-semibold text-[#17233D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={brokerageApplicable}
                  onChange={(e) => setBrokerageApplicable(e.target.checked)}
                  className="h-4 w-4 accent-[#4169F5]"
                />
                Brokerage applicable
              </label>
              {brokerageApplicable && (
                <input
                  type="number"
                  min={0}
                  value={brokerageAmount}
                  onChange={(e) => setBrokerageAmount(e.target.value)}
                  placeholder="Brokerage amount ₹"
                  className="w-52 rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2 text-[13px] text-[#17233D] font-mono tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              )}
            </div>
          </div>
        )}

        {/* Step 8: Tenant Preferences */}
        {step === 8 && (
          <div className="space-y-4">
            <h2 className="font-display text-[17px] sm:text-[19px] font-bold text-[#17233D]">
              8. Who Can Rent This Property?
            </h2>
            <p className="text-[12px] text-[#718096]">
              Select all suitable tenant or business-use preferences for this listing.
            </p>
            <div className="flex flex-wrap gap-2">
              {TENANT_PREFERENCES.map((pref) => {
                const active = tenantPreferences.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() =>
                      setTenantPreferences((prev) =>
                        active ? prev.filter((x) => x !== pref) : [...prev, pref]
                      )
                    }
                    className={`rounded-[12px] border px-3.5 py-2 text-[12px] font-semibold transition-colors ${
                      active
                        ? 'border-[#4169F5] bg-[#4169F5] text-white shadow-xs'
                        : 'border-[#17233D]/12 bg-[#F7F8FE] text-[#17233D] hover:border-[#4169F5]/40'
                    }`}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 9: Availability */}
        {step === 9 && (
          <div className="space-y-4">
            <h2 className="font-display text-[17px] sm:text-[19px] font-bold text-[#17233D]">
              9. Availability & Rental Term
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setAvailabilityStatus('available')}
                className={`rounded-[14px] border p-4 text-left text-[13px] transition-colors ${
                  availabilityStatus === 'available'
                    ? 'border-[#16B8A6] bg-[#16B8A6]/10 text-[#17233D] shadow-xs'
                    : 'border-[#17233D]/12 bg-[#F7F8FE] text-[#17233D] hover:border-[#16B8A6]/50'
                }`}
              >
                <p className="font-bold text-[#0F9687]">Available Now</p>
                <p className="mt-0.5 text-[12px] text-[#718096]">Ready for immediate move-in.</p>
              </button>
              <button
                type="button"
                onClick={() => setAvailabilityStatus('available_soon')}
                className={`rounded-[14px] border p-4 text-left text-[13px] transition-colors ${
                  availabilityStatus === 'available_soon'
                    ? 'border-[#F28A35] bg-[#F28A35]/10 text-[#17233D] shadow-xs'
                    : 'border-[#17233D]/12 bg-[#F7F8FE] text-[#17233D] hover:border-[#F28A35]/50'
                }`}
              >
                <p className="font-bold text-[#C26216]">Available Soon</p>
                <p className="mt-0.5 text-[12px] text-[#718096]">Specify move-in date below.</p>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Available From
                </label>
                <input
                  type="date"
                  value={availableFrom}
                  onChange={(e) => setAvailableFrom(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Min Rental Period (Months)
                </label>
                <input
                  type="number"
                  min={1}
                  value={minRentalPeriodMonths}
                  onChange={(e) => setMinRentalPeriodMonths(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] font-mono tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Preferred Duration (Months)
                </label>
                <input
                  type="number"
                  min={1}
                  value={preferredDurationMonths}
                  onChange={(e) => setPreferredDurationMonths(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] font-mono tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 10: Contact Preferences */}
        {step === 10 && (
          <div className="space-y-4">
            <h2 className="font-display text-[17px] sm:text-[19px] font-bold text-[#17233D]">
              10. Owner Contact Preferences
            </h2>

            <div className="space-y-2.5 rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4 text-[13px] text-[#17233D]">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPhone}
                  onChange={(e) => setShowPhone(e.target.checked)}
                  className="h-4 w-4 accent-[#4169F5]"
                />
                Show phone number when visitor clicks "Contact Owner"
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowWhatsApp}
                  onChange={(e) => setAllowWhatsApp(e.target.checked)}
                  className="h-4 w-4 accent-[#4169F5]"
                />
                Allow WhatsApp message button
              </label>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowEnquiry}
                  onChange={(e) => setAllowEnquiry(e.target.checked)}
                  className="h-4 w-4 accent-[#4169F5]"
                />
                Receive direct enquiries in Owner Dashboard Inbox
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Contact Mobile Number
                </label>
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 11: Preview */}
        {step === 11 && (
          <div className="space-y-4">
            <h2 className="font-display text-[17px] sm:text-[19px] font-bold text-[#17233D]">
              11. Preview Your Public Listing
            </h2>
            <div className="rounded-[16px] border border-[#17233D]/12 bg-[#F7F8FE] p-5 space-y-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase tracking-wider text-[#4169F5]">
                  {propertyType} {selectedTypeMeta?.supportsBhk ? `· ${bhkLabel}` : ''}
                </span>
                <span
                  className={`rounded-md px-2.5 py-0.5 font-semibold text-white ${
                    availabilityStatus === 'available' ? 'bg-[#0F9687]' : 'bg-[#C26216]'
                  }`}
                >
                  {availabilityStatus === 'available' ? 'AVAILABLE' : 'AVAILABLE SOON'}
                </span>
              </div>
              <h3 className="font-display text-[18px] sm:text-[20px] font-bold text-[#17233D]">
                {title || 'Untitled Listing'}
              </h3>
              <p className="text-[13px] text-[#718096]">
                {[locality, ulbName, selectedDistrict?.name, 'Odisha'].filter(Boolean).join(', ')}
                {pincode ? ` — ${pincode}` : ''}
              </p>
              {address && (
                <p className="text-[12px] text-[#718096]">Address: {address}</p>
              )}
              <div className="flex flex-wrap gap-6 border-t border-[#17233D]/10 pt-3.5 text-[13px]">
                <div>
                  <span className="text-[11px] font-semibold text-[#718096]">Monthly Rent</span>
                  <p className="font-mono text-[15px] font-bold text-[#17233D] tabular-nums">
                    {formatINR(Number(monthlyRent || 0))}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-[#718096]">Deposit</span>
                  <p className="font-mono text-[15px] font-semibold text-[#17233D] tabular-nums">
                    {formatINR(Number(securityDeposit || 0))}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-[#718096]">Est. Monthly Cost</span>
                  <p className="font-mono text-[15px] font-bold text-[#4169F5] tabular-nums">
                    {formatINR(estimatedMonthlyCost)}
                  </p>
                </div>
              </div>
              <p className="text-[12px] text-[#718096]">
                Photos attached: {photos.length} · Tenant Preferences:{' '}
                {tenantPreferences.join(', ') || 'Any'}
              </p>
            </div>
          </div>
        )}

        {/* Step 12: Staged Review & Publish */}
        {step === 12 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-[17px] sm:text-[19px] font-bold text-[#17233D]">
                12. Review & Publish Listing
              </h2>
              <p className="mt-1 text-[13px] text-[#718096]">
                {settings?.requireAdminApproval
                  ? 'Your listing is saved as a draft first, media is uploaded and verified, and then submitted for moderator review.'
                  : 'Your listing is saved as a draft first, media is uploaded and verified, and then published to Odisha rental search.'}
              </p>
            </div>

            {/* 7-Step Staged Publishing Checklist */}
            <div className="rounded-[16px] border border-[#17233D]/12 bg-[#F7F8FE] p-4 space-y-2.5 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#17233D]">1. Property details</span>
                <span className={title.trim().length >= 5 && propertyType ? 'font-semibold text-[#0F9687]' : 'font-semibold text-[#C26216]'}>
                  {title.trim().length >= 5 && propertyType ? '✓ Complete' : 'Incomplete'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#17233D]">2. Location</span>
                <span className={selectedDistrict && locality.trim() ? 'font-semibold text-[#0F9687]' : 'font-semibold text-[#C26216]'}>
                  {selectedDistrict && locality.trim() ? '✓ Complete' : 'Incomplete'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#17233D]">3. Photos</span>
                <span className={photos.length > 0 ? 'font-semibold text-[#0F9687]' : 'text-[#718096]'}>
                  {photos.length > 0
                    ? `✓ ${photos.filter((p) => p.uploadStatus === 'uploaded').length}/${photos.length} uploaded`
                    : 'Optional'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#17233D]">4. Video</span>
                <span className={videoData || pendingVideoFile ? 'font-semibold text-[#0F9687]' : 'text-[#718096]'}>
                  {videoData ? '✓ Uploaded' : pendingVideoFile ? 'Queued' : 'Optional'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#17233D]">5. Save Draft</span>
                <span className={draftPropertyId ? 'font-semibold text-[#0F9687]' : 'text-[#718096]'}>
                  {draftPropertyId ? `✓ Saved (${draftPropertyId})` : 'Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#17233D]">6. Validate listing</span>
                <span className={validationPassed ? 'font-semibold text-[#0F9687]' : 'text-[#718096]'}>
                  {validationPassed ? '✓ Verified' : 'Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#17233D]">7. Publish</span>
                <span className={publishedSuccess ? 'font-semibold text-[#0F9687]' : 'text-[#718096]'}>
                  {publishedSuccess ? '✓ Published' : 'Pending'}
                </span>
              </div>
            </div>

            {publishStageStatus && (
              <div className="rounded-[12px] border border-[#4169F5]/25 bg-[#4169F5]/8 p-3.5 text-[12px] font-semibold text-[#4169F5]">
                {publishStageStatus}
              </div>
            )}

            {submitError && (
              <div className="space-y-2 rounded-[12px] border border-red-200 bg-red-50 p-3.5 text-[12px] text-red-900">
                {failureCategory && <p className="font-bold">{failureCategory}</p>}
                <p className="whitespace-pre-line">{submitError}</p>
                {videoUploadFailed && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleStagedSubmit('publish')}
                      className="btn-gradient-primary rounded-[10px] px-3.5 py-2 text-[12px] font-semibold text-white"
                    >
                      Retry Video & Publish
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleStagedSubmit('publish', { skipVideo: true })}
                      className="rounded-[10px] border border-[#17233D]/15 bg-white px-3.5 py-2 text-[12px] font-semibold text-[#17233D] hover:bg-[#F7F8FE]"
                    >
                      Continue Without Video & Publish
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={submitting || loading || !firebaseUser || !auth.currentUser}
                onClick={() => handleStagedSubmit('publish')}
                className="btn-gradient-primary inline-flex items-center gap-2 rounded-[12px] px-6 py-3 text-[13px] font-semibold text-white disabled:opacity-60"
              >
                <Check className="h-4 w-4" />
                {submitting
                  ? publishStageStatus || 'Processing...'
                  : settings?.requireAdminApproval
                  ? 'Save, Upload & Submit for Review'
                  : 'Save, Upload & Publish'}
              </button>
              <button
                type="button"
                disabled={submitting || loading || !firebaseUser || !auth.currentUser}
                onClick={() => handleStagedSubmit('draft')}
                className="rounded-[12px] border border-[#17233D]/15 bg-white px-5 py-3 text-[13px] font-semibold text-[#17233D] transition-colors hover:border-[#4169F5]/40 hover:bg-[#F7F8FE] disabled:opacity-60"
              >
                Save Draft Only
              </button>
            </div>
          </div>
        )}

        {/* Wizard Navigation Controls */}
        <div className="mt-8 flex items-center justify-between border-t border-[#17233D]/10 pt-5">
          <button
            type="button"
            disabled={step <= 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#17233D]/15 bg-white px-4 py-2.5 text-[13px] font-semibold text-[#17233D] transition-colors hover:bg-[#F7F8FE] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          {step < STEPS.length && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(STEPS.length, s + 1))}
              className="btn-gradient-primary inline-flex items-center gap-1.5 rounded-[12px] px-5 py-2.5 text-[13px] font-semibold text-white"
            >
              Next
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};
