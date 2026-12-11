import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getMetadata,
  ref as storageRef,
  updateMetadata,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  AuditLogItem,
  CustomGeographyItem,
  EnquiryItem,
  NotificationItem,
  OwnerPublicProfile,
  OwnerType,
  OwnerVerification,
  PlatformSettings,
  PropertyContact,
  PropertyDailyStat,
  PropertyHistory,
  PropertyListing,
  PropertyMediaImage,
  PropertyMediaVideo,
  PropertyPhoto,
  PropertyUnit,
  RentalAgreementItem,
  ReportItem,
  ScreeningCheckState,
  SearchFilters,
  TenantScreeningItem,
  UserProfile,
} from '../types/marketplace';
import { toGeoSlug } from '../data/odishaGeography';
import { auth, db, storage, handleFirestoreError, OperationType } from './firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { validateAndLogPropertyWriteDiagnostic } from '../services/firestore';

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  platformName: 'GharSetu Odisha',
  maxActiveListings: 25,
  maxPhotosPerProperty: 15,
  maxImageSizeMb: 6,
  listingExpiryDays: 90,
  requireAdminApproval: false,
  supportEmail: '',
  supportPhone: '',
};

export function createSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  let date: Date | null = null;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    date = (ts as { toDate: () => Date }).toDate();
  } else if (typeof ts === 'string' || typeof ts === 'number') {
    date = new Date(ts);
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function generatePropertyCode(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `OD-RNT-${num}`;
}

export function generatePropertySlug(title: string, districtSlug: string, locality: string): string {
  const shortSuffix = Math.random().toString(36).slice(2, 8) || 'listing';
  const rawBase = toGeoSlug(`${title}-${locality}-${districtSlug}`).slice(0, 120);
  const base = rawBase || 'odisha-property';
  return `${base}-${shortSuffix}`;
}

export function maskPhoneNumber(phone?: string): string {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length < 4) return 'Protected';
  return `••••••${cleaned.slice(-4)}`;
}

// --- Public Runtime Config ---
export interface PublicRuntimeConfig {
  supportEmail: string;
  supportPhone: string;
  smsConfigured: boolean;
}

export async function fetchPublicRuntimeConfig(): Promise<PublicRuntimeConfig> {
  try {
    const res = await fetch('/api/config/public');
    if (!res.ok) throw new Error('Config unavailable');
    return await res.json();
  } catch {
    return {
      supportEmail: '',
      supportPhone: '',
      smsConfigured: false,
    };
  }
}

function toBoundedInt(val: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.min(max, Math.max(min, Math.round(n)));
  return clamped === 0 ? 0 : clamped;
}

function toBoundedNumber(val: unknown, min: number, max: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.min(max, Math.max(min, n));
  return clamped === 0 ? 0 : clamped;
}

function cleanStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function cleanStringList(val: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, maxItemLen))
    .slice(0, maxItems);
}

function cleanPlainObject<T extends Record<string, unknown>>(obj: T | undefined): Record<string, unknown> {
  if (!obj || typeof obj !== 'object') return {};
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined) continue;
    if (Array.isArray(val)) {
      out[key] = val.filter((v) => v !== undefined);
    } else {
      out[key] = val;
    }
  }
  return out;
}

class PublishStepError extends Error {
  readonly isFormattedPublishError = true;
  constructor(message: string) {
    super(message);
    this.name = 'PublishStepError';
  }
}

export function formatPublishError(err: unknown, stepLabel?: string, devDiagnostic?: string): Error {
  if (err instanceof PublishStepError) {
    return err;
  }
  const firebaseCode =
    err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  let innerError = rawMessage;
  let innerPath = '';
  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed && typeof parsed.error === 'string') {
      innerError = parsed.error;
    }
    if (parsed && typeof parsed.path === 'string') {
      innerPath = parsed.path;
    }
  } catch {
    // plain error message
  }

  const diagSuffix = import.meta.env.DEV && devDiagnostic ? `\n\n${devDiagnostic}` : '';
  const lower = innerError.toLowerCase();
  const codeLower = firebaseCode.toLowerCase();
  if (
    lower.includes('please sign in as an owner') ||
    lower.includes('authentication required') ||
    lower.includes('unauthenticated') ||
    codeLower.includes('unauthenticated')
  ) {
    return new PublishStepError(
      lower.includes('please sign in as an owner')
        ? innerError
        : 'Please sign in as an owner before creating a property.'
    );
  }
  if (lower.includes('required property field') || lower.includes('invalid property field')) {
    return new PublishStepError(`${innerError}${diagSuffix}`);
  }
  if (lower.includes('image upload failed') || lower.includes('unable to upload photo')) {
    return new PublishStepError(`Image upload failed: ${innerError}`);
  }
  if (lower.includes('permission') || lower.includes('insufficient') || codeLower.includes('permission-denied')) {
    const ctx = stepLabel || innerPath || 'listing data';
    const codeTag = firebaseCode ? ` [${firebaseCode}]` : '';
    return new PublishStepError(
      `Permission denied while saving (${ctx})${codeTag}. Please confirm you are signed in with the owning Google account and that all required fields are valid.${diagSuffix}`
    );
  }
  if (lower.includes('offline') || lower.includes('network') || codeLower.includes('unavailable')) {
    return new PublishStepError('Firestore write failed: Unable to reach the database. Check your internet connection and retry.');
  }
  return new PublishStepError(
    stepLabel
      ? `Firestore write failed while ${stepLabel}: ${innerError || 'Please try again.'}${diagSuffix}`
      : `${innerError || 'Firestore write failed. Please try again.'}${diagSuffix}`
  );
}

// --- Media & OTP API Helpers ---
async function getAuthBearerToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to your owner account first.');
  }
  return user.getIdToken();
}

export function isDisplayableMediaUrl(url?: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) return false;
  return trimmed.startsWith('https://') || trimmed.startsWith('/uploads/');
}

export function isHttpsMediaUrl(url?: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeStorageFileName(rawName: string, fallbackExt: string): string {
  const base = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  if (!base) return `media_${Date.now()}.${fallbackExt}`;
  return base;
}

function formatStorageFailure(err: unknown, mediaKind: 'Photo' | 'Video'): Error {
  const code =
    err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  const msg = err instanceof Error ? err.message : String(err || '');
  if (code === 'storage/unauthorized' || msg.toLowerCase().includes('unauthorized')) {
    return new PublishStepError(
      `${mediaKind} upload failed: Firebase Storage permission denied. Confirm you are signed in and Storage rules allow owner uploads.`
    );
  }
  if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found' || msg.includes('404')) {
    return new PublishStepError(
      `${mediaKind} upload failed: Firebase Storage bucket is not provisioned or reachable for this project yet.`
    );
  }
  if (code === 'storage/canceled') {
    return new PublishStepError(`${mediaKind} upload failed: Upload was cancelled.`);
  }
  return new PublishStepError(`${mediaKind} upload failed: ${msg || 'Unable to upload file to Firebase Storage.'}`);
}

let cachedStorageAvailable: boolean | null = null;

async function checkFirebaseStorageAvailable(): Promise<boolean> {
  if (cachedStorageAvailable !== null) return cachedStorageAvailable;
  const bucket = firebaseConfig.storageBucket;
  if (!bucket) {
    cachedStorageAvailable = false;
    return false;
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?maxResults=1`,
      { method: 'GET', signal: controller.signal }
    );
    window.clearTimeout(timer);
    // 200 (public), 401/403 (rules protected) mean the bucket exists; 404 means bucket is not provisioned
    cachedStorageAvailable = res.status !== 404;
    return cachedStorageAvailable;
  } catch {
    window.clearTimeout(timer);
    cachedStorageAvailable = false;
    return false;
  }
}

function withPromiseTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(timeoutMessage)), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function uploadPropertyImageToStorage(params: {
  propertyId: string;
  blob: Blob;
  variants?: { thumb: Blob; medium: Blob; large: Blob };
  filename?: string;
  category?: string;
  caption?: string;
  isCover?: boolean;
  onProgress?: (percent: number) => void;
}): Promise<PropertyMediaImage> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new PublishStepError('Please sign in as an owner before uploading property photos.');
  }
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(params.propertyId)) {
    throw new PublishStepError('Photo upload failed: Invalid property draft ID.');
  }
  if (!(params.blob instanceof Blob) || params.blob.size === 0) {
    throw new PublishStepError('Photo upload failed: Selected image file is empty.');
  }

  await currentUser.getIdToken();
  const category = cleanStr(params.category, 50, 'Other');
  const caption = params.caption ? cleanStr(params.caption, 120) : undefined;
  const isCover = Boolean(params.isCover);

  const storageReady = await checkFirebaseStorageAvailable();
  if (storageReady) {
    const safeName = sanitizeStorageFileName(
      params.filename || `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.webp`,
      'webp'
    );
    const path = `properties/${params.propertyId}/images/${Date.now()}_${safeName}`;
    const fileRef = storageRef(storage, path);

    try {
      await withPromiseTimeout(
        new Promise<void>((resolve, reject) => {
          const task = uploadBytesResumable(fileRef, params.blob, {
            contentType: params.blob.type || 'image/webp',
            cacheControl: 'public, max-age=31536000',
            customMetadata: {
              ownerId: currentUser.uid,
              propertyId: params.propertyId,
              visibility: 'draft',
            },
          });
          task.on(
            'state_changed',
            (snapshot) => {
              if (params.onProgress && snapshot.totalBytes > 0) {
                params.onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
              }
            },
            (error) => reject(error),
            () => resolve()
          );
        }),
        8000,
        'Firebase Storage photo upload timed out.'
      );

      const url = await getDownloadURL(fileRef);
      if (!isHttpsMediaUrl(url)) {
        throw new Error('Storage returned a non-HTTPS download URL.');
      }

      return {
        url,
        path,
        type: 'image',
        thumbUrl: url,
        mediumUrl: url,
        category,
        ...(caption ? { caption } : {}),
        isCover,
      };
    } catch {
      cachedStorageAvailable = false;
      // Fall back to authenticated server media storage below
    }
  }

  try {
    const fallbackVariants = params.variants || {
      thumb: params.blob,
      medium: params.blob,
      large: params.blob,
    };
    const uploaded = await uploadOptimizedPhoto(fallbackVariants);
    if (!isDisplayableMediaUrl(uploaded.largeUrl)) {
      throw new Error('Upload service did not return a valid photo URL.');
    }
    return {
      url: uploaded.largeUrl,
      path: '',
      type: 'image',
      thumbUrl: uploaded.thumbUrl || uploaded.largeUrl,
      mediumUrl: uploaded.mediumUrl || uploaded.largeUrl,
      category,
      ...(caption ? { caption } : {}),
      isCover,
    };
  } catch (err) {
    throw formatStorageFailure(err, 'Photo');
  }
}

export async function uploadPropertyVideoToStorage(params: {
  propertyId: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<PropertyMediaVideo> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new PublishStepError('Please sign in as an owner before uploading property video.');
  }
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(params.propertyId)) {
    throw new PublishStepError('Video upload failed: Invalid property draft ID.');
  }
  if (!(params.file instanceof File) || params.file.size === 0) {
    throw new PublishStepError('Video upload failed: Selected video file is invalid.');
  }
  if (params.file.size > 15 * 1024 * 1024) {
    throw new PublishStepError('Video upload failed: Video file must be 15 MB or smaller.');
  }
  const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime'];
  if (params.file.type && !allowedTypes.includes(params.file.type)) {
    throw new PublishStepError('Video upload failed: Only MP4 or WebM video files are supported.');
  }

  await currentUser.getIdToken();
  const storageReady = await checkFirebaseStorageAvailable();
  if (storageReady) {
    const safeName = sanitizeStorageFileName(params.file.name || `walkthrough_${Date.now()}.mp4`, 'mp4');
    const path = `properties/${params.propertyId}/video/${Date.now()}_${safeName}`;
    const fileRef = storageRef(storage, path);

    try {
      await withPromiseTimeout(
        new Promise<void>((resolve, reject) => {
          const task = uploadBytesResumable(fileRef, params.file, {
            contentType: params.file.type || 'video/mp4',
            cacheControl: 'public, max-age=31536000',
            customMetadata: {
              ownerId: currentUser.uid,
              propertyId: params.propertyId,
              visibility: 'draft',
            },
          });
          task.on(
            'state_changed',
            (snapshot) => {
              if (params.onProgress && snapshot.totalBytes > 0) {
                params.onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
              }
            },
            (error) => reject(error),
            () => resolve()
          );
        }),
        15000,
        'Firebase Storage video upload timed out.'
      );

      const url = await getDownloadURL(fileRef);
      if (!isHttpsMediaUrl(url)) {
        throw new Error('Storage returned a non-HTTPS video download URL.');
      }

      return {
        url,
        path,
        type: 'video',
      };
    } catch {
      cachedStorageAvailable = false;
      // Fall back to authenticated server media storage below
    }
  }

  try {
    const uploaded = await uploadPropertyVideo(params.file);
    if (!isDisplayableMediaUrl(uploaded.videoUrl)) {
      throw new Error('Upload service did not return a valid video URL.');
    }
    return {
      url: uploaded.videoUrl,
      path: '',
      type: 'video',
    };
  } catch (err) {
    throw formatStorageFailure(err, 'Video');
  }
}

export async function uploadOptimizedPhoto(variants: {
  thumb: Blob;
  medium: Blob;
  large: Blob;
}): Promise<{ thumbUrl: string; mediumUrl: string; largeUrl: string }> {
  const token = await getAuthBearerToken();
  const formData = new FormData();
  formData.append('thumb', variants.thumb, 'thumb.webp');
  formData.append('medium', variants.medium, 'medium.webp');
  formData.append('large', variants.large, 'large.webp');

  const res = await fetch('/api/uploads/photo', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'Unable to upload photo.');
  }
  return payload;
}

export async function uploadPropertyVideo(file: File): Promise<{ videoUrl: string }> {
  const token = await getAuthBearerToken();
  const formData = new FormData();
  formData.append('video', file);

  const res = await fetch('/api/uploads/video', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'Unable to upload video.');
  }
  return payload;
}

export async function uploadVerificationDocument(file: File): Promise<{ documentUrl: string }> {
  const token = await getAuthBearerToken();
  const formData = new FormData();
  formData.append('document', file);

  const res = await fetch('/api/uploads/verification-doc', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'Unable to upload verification document.');
  }
  return payload;
}

export async function requestMobileOtp(
  mobile: string
): Promise<{ sent: boolean; mode: string; devCode?: string }> {
  const token = await getAuthBearerToken();
  const res = await fetch('/api/otp/request', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ mobile }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'Unable to send OTP.');
  }
  return payload;
}

export async function verifyMobileOtp(
  mobile: string,
  code: string
): Promise<{ verified: boolean; mobile: string }> {
  const token = await getAuthBearerToken();
  const res = await fetch('/api/otp/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ mobile, code }),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'Invalid OTP code.');
  }
  return payload;
}

// --- User & Owner Profile ---
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveOwnerOnboarding(params: {
  uid: string;
  fullName: string;
  mobile: string;
  email: string;
  ownerType: OwnerType;
  phoneVerified: boolean;
  emailVerified: boolean;
  existingProfile: UserProfile | null;
}): Promise<UserProfile> {
  const path = `users/${params.uid}`;
  const pubPath = `owner_public_profiles/${params.uid}`;
  try {
    const batch = writeBatch(db);
    const userRef = doc(db, 'users', params.uid);
    const pubRef = doc(db, 'owner_public_profiles', params.uid);

    if (!params.existingProfile) {
      const payload = {
        uid: params.uid,
        fullName: params.fullName.trim(),
        mobile: params.mobile.trim(),
        email: params.email.trim(),
        ownerType: params.ownerType,
        phoneVerified: params.phoneVerified,
        emailVerified: params.emailVerified,
        identityVerified: false,
        propertyVerified: false,
        trustedOwner: false,
        verificationStatus: 'unverified',
        termsAcceptedAt: serverTimestamp(),
        activeListingsCount: 0,
        suspended: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(userRef, payload);
      batch.set(pubRef, {
        uid: params.uid,
        displayName: params.fullName.trim(),
        ownerType: params.ownerType,
        phoneVerified: params.phoneVerified,
        emailVerified: params.emailVerified,
        identityVerified: false,
        propertyVerified: false,
        activeListingsCount: 0,
        memberSince: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, {
        fullName: params.fullName.trim(),
        mobile: params.mobile.trim(),
        email: params.email.trim(),
        ownerType: params.ownerType,
        phoneVerified: params.phoneVerified,
        emailVerified: params.emailVerified,
        updatedAt: serverTimestamp(),
      });
      batch.set(
        pubRef,
        {
          uid: params.uid,
          displayName: params.fullName.trim(),
          ownerType: params.ownerType,
          phoneVerified: params.phoneVerified,
          emailVerified: params.emailVerified,
          identityVerified: params.existingProfile.identityVerified,
          propertyVerified: params.existingProfile.propertyVerified,
          activeListingsCount: params.existingProfile.activeListingsCount,
          memberSince: params.existingProfile.createdAt || serverTimestamp(),
          lastActiveAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    await batch.commit();
    const fresh = await getUserProfile(params.uid);
    return fresh!;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path} & ${pubPath}`);
  }
}

export async function getOwnerPublicProfile(uid: string): Promise<OwnerPublicProfile | null> {
  const path = `owner_public_profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'owner_public_profiles', uid));
    return snap.exists() ? (snap.data() as OwnerPublicProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// --- Public Properties & Search ---
export async function fetchPublicProperties(): Promise<PropertyListing[]> {
  const path = 'properties';
  try {
    const q = query(
      collection(db, 'properties'),
      where('status', 'in', ['published', 'rented', 'paused', 'expired']),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PropertyListing, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribePublicProperties(
  onUpdate: (listings: PropertyListing[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'properties';
  const q = query(
    collection(db, 'properties'),
    where('status', 'in', ['published', 'rented', 'paused', 'expired']),
    limit(300)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        ...(d.data() as Omit<PropertyListing, 'id'>),
        id: d.id,
      }));
      onUpdate(items);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch {
          // Swallow unhandled callback throw
        }
      }
    }
  );
}

export async function fetchPropertyBySlugOrId(slugOrId: string): Promise<PropertyListing | null> {
  const path = `properties/${slugOrId}`;
  try {
    // Try direct ID first if it matches safe ID syntax
    if (/^[a-zA-Z0-9_-]+$/.test(slugOrId)) {
      const direct = await getDoc(doc(db, 'properties', slugOrId));
      if (direct.exists()) {
        return { ...(direct.data() as Omit<PropertyListing, 'id'>), id: direct.id };
      }
    }
    const q = query(
      collection(db, 'properties'),
      where('status', 'in', ['published', 'rented', 'paused', 'expired']),
      where('slug', '==', slugOrId)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const first = snap.docs[0];
      return { ...(first.data() as Omit<PropertyListing, 'id'>), id: first.id };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPropertyPhotos(propertyId: string): Promise<PropertyPhoto[]> {
  const path = `properties/${propertyId}/photos`;
  try {
    const q = query(collection(db, 'properties', propertyId, 'photos'), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PropertyPhoto, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPropertyUnits(propertyId: string): Promise<PropertyUnit[]> {
  const path = `properties/${propertyId}/units`;
  try {
    const snap = await getDocs(collection(db, 'properties', propertyId, 'units'));
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PropertyUnit, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPropertyContact(propertyId: string): Promise<PropertyContact | null> {
  const path = `property_contacts/${propertyId}`;
  try {
    const snap = await getDoc(doc(db, 'property_contacts', propertyId));
    return snap.exists() ? (snap.data() as PropertyContact) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function getIstDateKey(dateInput?: Date): string {
  const date = dateInput || new Date();
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
  return /^\d{4}-\d{2}-\d{2}$/.test(formatted) ? formatted : date.toISOString().slice(0, 10);
}

export async function recordDailyPropertyStat(
  propertyId: string,
  ownerUid: string,
  field: 'viewsCount' | 'sharesCount' | 'enquiriesCount'
): Promise<void> {
  if (!propertyId || !ownerUid) return;
  const dateKey = getIstDateKey();
  const statId = `${propertyId}__${dateKey}`;
  const statRef = doc(db, 'property_daily_stats', statId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(statRef);
      if (!snap.exists()) {
        tx.set(statRef, {
          propertyId,
          ownerUid,
          date: dateKey,
          viewsCount: field === 'viewsCount' ? 1 : 0,
          enquiriesCount: field === 'enquiriesCount' ? 1 : 0,
          sharesCount: field === 'sharesCount' ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
      } else {
        const current = Number(snap.data()?.[field] || 0);
        tx.update(statRef, {
          [field]: current + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch {
    // Non-blocking daily analytics bucket write
  }
}

export async function fetchOwnerDailyStats(ownerUid: string): Promise<PropertyDailyStat[]> {
  const path = 'property_daily_stats';
  try {
    const q = query(
      collection(db, 'property_daily_stats'),
      where('ownerUid', '==', ownerUid),
      limit(365)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PropertyDailyStat, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function incrementPropertyCounter(
  propertyId: string,
  field: 'viewsCount' | 'sharesCount' | 'enquiriesCount',
  currentValue: number,
  ownerId?: string
): Promise<void> {
  try {
    await Promise.allSettled([
      updateDoc(doc(db, 'properties', propertyId), {
        [field]: currentValue + 1,
      }),
      ownerId ? recordDailyPropertyStat(propertyId, ownerId, field) : Promise.resolve(),
    ]);
  } catch {
    // Non-blocking telemetry counter update
  }
}

// --- Client-side Multi-Facet Filter & Sort over Verified DB Results ---
export function filterAndSortProperties(
  listings: PropertyListing[],
  filters: SearchFilters
): PropertyListing[] {
  const qLower = filters.query.trim().toLowerCase();
  const minRent = filters.minRent ? Number(filters.minRent) : null;
  const maxRent = filters.maxRent ? Number(filters.maxRent) : null;

  const filtered = listings.filter((item) => {
    // Availability rule (default hides currently_rented / expired / paused)
    if (filters.availability === 'available_only') {
      if (
        item.status !== 'published' ||
        (item.availabilityStatus !== 'available' && item.availabilityStatus !== 'available_soon')
      ) {
        return false;
      }
    } else if (filters.availability === 'available_soon') {
      if (item.status !== 'published' || item.availabilityStatus !== 'available_soon') {
        return false;
      }
    } else if (filters.availability === 'include_rented') {
      if (!['published', 'rented', 'paused', 'expired'].includes(item.status)) {
        return false;
      }
    }

    if (filters.districtSlug && item.districtSlug !== filters.districtSlug) return false;
    if (filters.blockSlug && item.blockSlug !== filters.blockSlug) return false;
    if (filters.ulbName && item.ulbName !== filters.ulbName) return false;
    if (
      filters.locality &&
      !item.locality.toLowerCase().includes(filters.locality.trim().toLowerCase())
    ) {
      return false;
    }
    if (filters.category && item.category !== filters.category) return false;
    if (filters.propertyType && item.propertyType !== filters.propertyType) return false;

    if (minRent !== null && Number.isFinite(minRent) && item.monthlyRent < minRent) return false;
    if (maxRent !== null && Number.isFinite(maxRent) && item.monthlyRent > maxRent) return false;

    if (filters.bhk) {
      if (filters.bhk === '5+ BHK') {
        if ((item.bedrooms || 0) < 5 && item.bhkLabel !== '5+ BHK') return false;
      } else if (
        item.bhkLabel !== filters.bhk &&
        `${item.bedrooms || 0} BHK` !== filters.bhk
      ) {
        return false;
      }
    }

    if (filters.furnishing && item.furnishingStatus !== filters.furnishing) return false;

    if (filters.floorGroup) {
      const f = (item.floorLabel || '').toLowerCase();
      if (filters.floorGroup === 'ground' && !f.includes('ground')) return false;
      if (filters.floorGroup === '1-3' && !['1', '2', '3'].some((n) => f.includes(n))) return false;
      if (filters.floorGroup === '4-6' && !['4', '5', '6'].some((n) => f.includes(n))) return false;
      if (filters.floorGroup === '7+' && !['7', '8', '9', '10'].some((n) => f.includes(n))) return false;
    }

    if (filters.tenantPreference) {
      const prefs = item.tenantPreferences || [];
      if (!prefs.includes(filters.tenantPreference) && !prefs.includes('Any Suitable Tenant')) {
        return false;
      }
    }

    if (filters.amenities.length > 0) {
      const itemAmenities = item.amenities || [];
      if (!filters.amenities.every((a) => itemAmenities.includes(a))) return false;
    }

    if (filters.verifiedOnly) {
      if (!item.propertyVerified && !(item.ownerBadges || []).includes('Identity Verified')) {
        return false;
      }
    }

    if (qLower) {
      const haystack = [
        item.title,
        item.propertyCode,
        item.propertyType,
        item.districtName,
        item.blockName,
        item.ulbName,
        item.locality,
        item.address,
        item.landmark,
        item.pincode,
        item.description,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(qLower)) return false;
    }

    return true;
  });

  const getMs = (val: unknown): number => {
    if (
      val &&
      typeof val === 'object' &&
      'toMillis' in val &&
      typeof (val as { toMillis: () => number }).toMillis === 'function'
    ) {
      return (val as { toMillis: () => number }).toMillis();
    }
    return 0;
  };

  return [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'rent_asc':
        return a.monthlyRent - b.monthlyRent;
      case 'rent_desc':
        return b.monthlyRent - a.monthlyRent;
      case 'updated':
        return getMs(b.updatedAt) - getMs(a.updatedAt);
      case 'newest':
        return getMs(b.createdAt) - getMs(a.createdAt);
      case 'relevant':
      default: {
        const scoreA =
          (a.availabilityStatus === 'available' ? 10 : 0) +
          (a.propertyVerified ? 4 : 0) +
          (a.photoCount || 0);
        const scoreB =
          (b.availabilityStatus === 'available' ? 10 : 0) +
          (b.propertyVerified ? 4 : 0) +
          (b.photoCount || 0);
        if (scoreB !== scoreA) return scoreB - scoreA;
        return getMs(b.updatedAt) - getMs(a.updatedAt);
      }
    }
  });
}

// --- Owner Property CRUD & Workflow ---
export async function fetchOwnerProperties(ownerId: string): Promise<PropertyListing[]> {
  const path = 'properties';
  try {
    const q = query(collection(db, 'properties'), where('ownerId', '==', ownerId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PropertyListing, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPropertyHistory(propertyId: string): Promise<PropertyHistory[]> {
  const path = `properties/${propertyId}/history`;
  try {
    const q = query(collection(db, 'properties', propertyId, 'history'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<PropertyHistory, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function checkDuplicateCandidate(
  ownerId: string,
  districtSlug: string,
  locality: string,
  title: string,
  excludePropertyId?: string
): Promise<boolean> {
  try {
    const existing = await fetchOwnerProperties(ownerId);
    const normTitle = title.trim().toLowerCase();
    const normLoc = locality.trim().toLowerCase();
    return existing.some(
      (p) =>
        p.id !== excludePropertyId &&
        p.status !== 'removed' &&
        p.status !== 'archived' &&
        p.districtSlug === districtSlug &&
        p.locality.trim().toLowerCase() === normLoc &&
        p.title.trim().toLowerCase() === normTitle
    );
  } catch {
    return false;
  }
}

export interface SavePropertyInput {
  existingId?: string;
  existingPropertyCode?: string;
  existingViewsCount?: number;
  existingEnquiriesCount?: number;
  existingSharesCount?: number;
  ownerId: string;
  ownerName: string;
  ownerType: string;
  ownerBadges: string[];
  data: {
    category: PropertyListing['category'];
    propertyType: string;
    subType?: string;
    title: string;
    description: string;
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
    locationPrivacy: 'approximate' | 'exact_after_contact';
    approxLat?: number;
    approxLng?: number;
    monthlyRent: number;
    securityDeposit: number;
    maintenanceCharge: number;
    electricityArrangement: PropertyListing['electricityArrangement'];
    waterCharge: PropertyListing['waterCharge'];
    brokerageApplicable: boolean;
    brokerageAmount?: number;
    availableFrom: string;
    minRentalPeriodMonths: number;
    preferredDurationMonths: number;
    floorLabel: string;
    totalFloors: number;
    propertyAge: string;
    furnishingStatus: PropertyListing['furnishingStatus'];
    furnishingItems: string[];
    bedrooms: number;
    bathrooms: number;
    balconies: number;
    bhkLabel: string;
    areaSqFt: number;
    areaUnit: string;
    facing: string;
    roadWidthFt: number;
    parkingType: string;
    amenities: string[];
    tenantPreferences: string[];
    rules: PropertyListing['rules'];
    pgDetails?: PropertyListing['pgDetails'];
    commercialDetails?: PropertyListing['commercialDetails'];
    multiUnitEnabled?: boolean;
    images?: PropertyMediaImage[];
    video?: PropertyMediaVideo;
    videoUrl?: string;
    showPhone: boolean;
    allowWhatsApp: boolean;
    allowEnquiry: boolean;
    contactPhone: string;
    whatsappNumber: string;
    status: 'draft' | 'pending_review' | 'published';
    availabilityStatus: 'available' | 'available_soon';
  };
  photos: Array<{
    id?: string;
    thumbUrl: string;
    mediumUrl: string;
    largeUrl: string;
    category: string;
    caption?: string;
    order: number;
    isCover: boolean;
  }>;
  units?: Array<{
    id?: string;
    unitNumber: string;
    floorLabel: string;
    unitType: string;
    monthlyRent: number;
    securityDeposit?: number;
    availabilityStatus: PropertyUnit['availabilityStatus'];
    tenantPreferences?: string[];
  }>;
}

const PROPERTY_REQUIRED_KEYS = [
  'propertyCode', 'slug', 'ownerId', 'ownerName', 'category', 'propertyType',
  'title', 'districtSlug', 'districtName', 'locality', 'monthlyRent',
  'securityDeposit', 'maintenanceCharge', 'estimatedMonthlyCost',
  'furnishingStatus', 'status', 'availabilityStatus', 'propertyVerified',
  'viewsCount', 'enquiriesCount', 'sharesCount', 'createdAt', 'updatedAt',
] as const;

const PROPERTY_ALLOWED_KEYS = new Set<string>([
  'propertyCode', 'slug', 'ownerId', 'ownerName', 'ownerType', 'ownerBadges',
  'category', 'propertyType', 'subType', 'title', 'description',
  'districtSlug', 'districtName', 'subdivision', 'tahasil', 'blockSlug', 'blockName',
  'ulbName', 'locality', 'address', 'landmark', 'pincode', 'locationPrivacy', 'approxLat', 'approxLng',
  'monthlyRent', 'securityDeposit', 'maintenanceCharge', 'estimatedMonthlyCost',
  'electricityArrangement', 'waterCharge', 'brokerageApplicable', 'brokerageAmount',
  'availableFrom', 'minRentalPeriodMonths', 'preferredDurationMonths',
  'floorLabel', 'totalFloors', 'propertyAge', 'furnishingStatus', 'furnishingItems',
  'bedrooms', 'bathrooms', 'balconies', 'bhkLabel', 'areaSqFt', 'areaUnit',
  'facing', 'roadWidthFt', 'parkingType', 'amenities', 'tenantPreferences',
  'rules', 'pgDetails', 'commercialDetails', 'multiUnitEnabled', 'unitsCount',
  'images', 'video', 'coverPhotoThumb', 'photoCount', 'videoUrl', 'contactPreferences',
  'status', 'availabilityStatus', 'propertyVerified', 'flaggedDuplicate', 'moderationNote',
  'viewsCount', 'enquiriesCount', 'sharesCount',
  'lastConfirmedAvailableAt', 'expiresAt', 'createdAt', 'updatedAt',
]);

export async function savePropertyListing(input: SavePropertyInput): Promise<{ propertyId: string; slug: string; propertyCode: string }> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw formatPublishError(new Error('Please sign in as an owner before creating a property.'));
  }
  if (import.meta.env.DEV) {
    console.log('Authenticated UID:', currentUser.uid);
    console.log('Authenticated email:', currentUser.email);
  }
  // Ensure Firebase Auth token is fresh before writing
  await currentUser.getIdToken();
  const ownerId = currentUser.uid;
  if (input.ownerId && input.ownerId !== ownerId) {
    throw formatPublishError(new Error('Permission denied: Owner UID mismatch'), 'verifying ownership');
  }

  const safeTitle = cleanStr(input.data.title, 140);
  if (safeTitle.length < 5) {
    throw formatPublishError(new Error('Required property field missing: Title must be at least 5 characters.'));
  }
  const safeDistrictSlug = cleanStr(input.data.districtSlug, 60);
  const safeDistrictName = cleanStr(input.data.districtName, 60);
  const safeLocality = cleanStr(input.data.locality, 120);
  if (!safeDistrictSlug || !safeDistrictName || !safeLocality) {
    throw formatPublishError(new Error('Required property field missing: District and locality are required.'));
  }

  const isNew = !input.existingId;
  const propertyId = input.existingId || createSafeId('prop');
  const path = `properties/${propertyId}`;
  const propertyCode = cleanStr(input.existingPropertyCode, 32) || generatePropertyCode();
  const slug = generatePropertySlug(safeTitle, safeDistrictSlug, safeLocality);

  const safeMonthlyRent = toBoundedNumber(input.data.monthlyRent, 0, 10000000, 0);
  const safeSecurityDeposit = toBoundedNumber(input.data.securityDeposit, 0, 50000000, 0);
  const safeMaintenance = toBoundedNumber(input.data.maintenanceCharge, 0, 1000000, 0);
  const estimatedMonthlyCost = toBoundedNumber(safeMonthlyRent + safeMaintenance, 0, 11000000, 0);

  const rawOwnerName = cleanStr(input.ownerName || currentUser.displayName || 'Property Owner', 120, 'Property Owner');
  const safeOwnerName = rawOwnerName.length >= 2 ? rawOwnerName : 'Property Owner';

  const safeCategory: PropertyListing['category'] =
    input.data.category === 'commercial' || input.data.category === 'other'
      ? input.data.category
      : 'residential';
  const safeFurnishingStatus: PropertyListing['furnishingStatus'] =
    input.data.furnishingStatus === 'Fully Furnished' ||
    input.data.furnishingStatus === 'Semi-Furnished' ||
    input.data.furnishingStatus === 'Unfurnished'
      ? input.data.furnishingStatus
      : 'Unfurnished';
  const safeElectricity: NonNullable<PropertyListing['electricityArrangement']> =
    input.data.electricityArrangement === 'Included' ||
    input.data.electricityArrangement === 'Separate Meter' ||
    input.data.electricityArrangement === 'Actual Usage' ||
    input.data.electricityArrangement === 'Fixed Charge'
      ? input.data.electricityArrangement
      : 'Separate Meter';
  const safeWaterCharge: NonNullable<PropertyListing['waterCharge']> =
    input.data.waterCharge === 'Included' ||
    input.data.waterCharge === 'Separate' ||
    input.data.waterCharge === 'Fixed'
      ? input.data.waterCharge
      : 'Included';
  const safeLocationPrivacy: NonNullable<PropertyListing['locationPrivacy']> =
    input.data.locationPrivacy === 'exact_after_contact' ? 'exact_after_contact' : 'approximate';
  const safeStatus: SavePropertyInput['data']['status'] =
    input.data.status === 'draft' ||
    input.data.status === 'pending_review' ||
    input.data.status === 'published'
      ? input.data.status
      : 'draft';
  const safeAvailabilityStatus: PropertyListing['availabilityStatus'] =
    safeStatus === 'pending_review'
      ? 'under_review'
      : input.data.availabilityStatus === 'available_soon'
      ? 'available_soon'
      : 'available';

  const flaggedDuplicate = isNew
    ? await Promise.race([
        checkDuplicateCandidate(
          ownerId,
          safeDistrictSlug,
          safeLocality,
          safeTitle,
          input.existingId
        ),
        new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), 1500)),
      ])
    : false;

  const safePhotos = input.photos
    .filter(
      (p) =>
        isDisplayableMediaUrl(p.largeUrl) &&
        isDisplayableMediaUrl(p.mediumUrl) &&
        isDisplayableMediaUrl(p.thumbUrl)
    )
    .slice(0, 30);
  const coverPhoto = safePhotos.find((p) => p.isCover) || safePhotos[0];

  const safeImages: PropertyMediaImage[] = (
    input.data.images && input.data.images.length > 0
      ? input.data.images.filter((img) => isDisplayableMediaUrl(img.url))
      : safePhotos.map((p) => ({
          url: cleanStr(p.largeUrl, 1000),
          path: '',
          type: 'image' as const,
          thumbUrl: cleanStr(p.thumbUrl, 1000),
          mediumUrl: cleanStr(p.mediumUrl, 1000),
          category: cleanStr(p.category, 50, 'Other'),
          ...(p.caption ? { caption: cleanStr(p.caption, 120) } : {}),
          isCover: Boolean(p.isCover),
        }))
  ).slice(0, 30);

  const rawVideoUrl = input.data.video?.url || input.data.videoUrl;
  const safeVideo: PropertyMediaVideo | undefined = isDisplayableMediaUrl(rawVideoUrl)
    ? {
        url: cleanStr(rawVideoUrl, 1000),
        path: cleanStr(input.data.video?.path, 300),
        type: 'video',
      }
    : undefined;

  const safeUnits = (input.units || []).slice(0, 500).map((unit, idx) => ({
    unitNumber: cleanStr(unit.unitNumber, 40, `Unit ${idx + 1}`),
    floorLabel: cleanStr(unit.floorLabel, 40, 'Ground Floor'),
    unitType: cleanStr(unit.unitType, 60, cleanStr(input.data.propertyType, 60, 'Unit')),
    monthlyRent: toBoundedNumber(unit.monthlyRent, 0, 10000000, safeMonthlyRent),
    securityDeposit: toBoundedNumber(unit.securityDeposit, 0, 50000000, 0),
    availabilityStatus: unit.availabilityStatus || 'available',
    tenantPreferences: cleanStringList(unit.tenantPreferences, 20, 50),
  }));

  const safeContactPhone = cleanStr(input.data.contactPhone, 20);
  const safeWhatsappNumber = cleanStr(input.data.whatsappNumber || input.data.contactPhone, 20);
  const safePropertyType = cleanStr(input.data.propertyType, 60, 'Residential');

  const safeRules = cleanPlainObject({
    petsAllowed: Boolean(input.data.rules?.petsAllowed),
    smokingAllowed: Boolean(input.data.rules?.smokingAllowed),
    nonVegAllowed: Boolean(input.data.rules?.nonVegAllowed ?? true),
    noticePeriodDays: toBoundedInt(input.data.rules?.noticePeriodDays, 0, 365, 30),
    notes: cleanStr(input.data.rules?.notes, 500),
  });

  const safePgDetails = input.data.pgDetails
    ? cleanPlainObject({
        ...input.data.pgDetails,
        bedCount: toBoundedInt(input.data.pgDetails.bedCount, 1, 50, 1),
      } as Record<string, unknown>)
    : undefined;

  const safeCommercialDetails = input.data.commercialDetails
    ? cleanPlainObject({
        ...input.data.commercialDetails,
        frontageFt: toBoundedNumber(input.data.commercialDetails.frontageFt, 0, 5000, 0),
        suitableUses: cleanStringList(input.data.commercialDetails.suitableUses, 20, 60),
      } as Record<string, unknown>)
    : undefined;

  const editableFields = {
    slug,
    ownerName: safeOwnerName,
    ownerType: cleanStr(input.ownerType, 40, 'Individual Owner'),
    ownerBadges: cleanStringList(input.ownerBadges, 10, 40),
    category: safeCategory,
    propertyType: safePropertyType.length >= 2 ? safePropertyType : 'Residential',
    subType: cleanStr(input.data.subType, 60),
    title: safeTitle,
    description: cleanStr(input.data.description, 3000),
    districtSlug: safeDistrictSlug,
    districtName: safeDistrictName,
    subdivision: cleanStr(input.data.subdivision, 80),
    tahasil: cleanStr(input.data.tahasil, 80),
    blockSlug: cleanStr(input.data.blockSlug, 80),
    blockName: cleanStr(input.data.blockName, 80),
    ulbName: cleanStr(input.data.ulbName, 100),
    locality: safeLocality,
    address: cleanStr(input.data.address, 300),
    landmark: cleanStr(input.data.landmark, 160),
    pincode: cleanStr(input.data.pincode, 10),
    locationPrivacy: safeLocationPrivacy,
    ...(typeof input.data.approxLat === 'number' && Number.isFinite(input.data.approxLat)
      ? { approxLat: input.data.approxLat }
      : {}),
    ...(typeof input.data.approxLng === 'number' && Number.isFinite(input.data.approxLng)
      ? { approxLng: input.data.approxLng }
      : {}),
    monthlyRent: safeMonthlyRent,
    securityDeposit: safeSecurityDeposit,
    maintenanceCharge: safeMaintenance,
    estimatedMonthlyCost,
    electricityArrangement: safeElectricity,
    waterCharge: safeWaterCharge,
    brokerageApplicable: Boolean(input.data.brokerageApplicable),
    brokerageAmount: toBoundedNumber(input.data.brokerageAmount, 0, 10000000, 0),
    availableFrom: cleanStr(input.data.availableFrom, 20),
    minRentalPeriodMonths: toBoundedInt(input.data.minRentalPeriodMonths, 0, 120, 1),
    preferredDurationMonths: toBoundedInt(input.data.preferredDurationMonths, 0, 120, 11),
    floorLabel: cleanStr(input.data.floorLabel, 40),
    totalFloors: toBoundedInt(input.data.totalFloors, 0, 100, 1),
    propertyAge: cleanStr(input.data.propertyAge, 40),
    furnishingStatus: safeFurnishingStatus,
    furnishingItems: cleanStringList(input.data.furnishingItems, 30, 50),
    bedrooms: toBoundedInt(input.data.bedrooms, 0, 50, 0),
    bathrooms: toBoundedInt(input.data.bathrooms, 0, 50, 0),
    balconies: toBoundedInt(input.data.balconies, 0, 30, 0),
    bhkLabel: cleanStr(input.data.bhkLabel, 20),
    areaSqFt: toBoundedNumber(input.data.areaSqFt, 0, 10000000, 0),
    areaUnit: cleanStr(input.data.areaUnit, 20, 'sq ft'),
    facing: cleanStr(input.data.facing, 30),
    roadWidthFt: toBoundedNumber(input.data.roadWidthFt, 0, 500, 0),
    parkingType: cleanStr(input.data.parkingType, 60),
    amenities: cleanStringList(input.data.amenities, 40, 50),
    tenantPreferences: cleanStringList(input.data.tenantPreferences, 20, 50),
    rules: safeRules,
    ...(safePgDetails ? { pgDetails: safePgDetails } : {}),
    ...(safeCommercialDetails ? { commercialDetails: safeCommercialDetails } : {}),
    multiUnitEnabled: Boolean(input.data.multiUnitEnabled),
    unitsCount: toBoundedInt(safeUnits.length, 0, 500, 0),
    images: safeImages,
    ...(safeVideo ? { video: safeVideo } : {}),
    coverPhotoThumb: cleanStr(
      coverPhoto?.mediumUrl || coverPhoto?.thumbUrl || safeImages[0]?.url,
      1000
    ),
    photoCount: toBoundedInt(Math.max(safePhotos.length, safeImages.length), 0, 30, 0),
    videoUrl: safeVideo ? safeVideo.url : '',
    contactPreferences: {
      showPhone: Boolean(input.data.showPhone),
      allowWhatsApp: Boolean(input.data.allowWhatsApp),
      allowEnquiry: Boolean(input.data.allowEnquiry),
      maskedPhone: maskPhoneNumber(safeContactPhone),
    },
    status: safeStatus,
    availabilityStatus: safeAvailabilityStatus,
    flaggedDuplicate: Boolean(flaggedDuplicate),
    lastConfirmedAvailableAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const fullDocCheckTarget: Record<string, unknown> = {
    ...editableFields,
    propertyCode,
    ownerId,
    propertyVerified: false,
    viewsCount: 0,
    enquiriesCount: 0,
    sharesCount: 0,
    createdAt: true,
  };

  const validationFailures: string[] = [];
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(propertyId)) validationFailures.push(`propertyId(${propertyId})`);
  for (const reqKey of PROPERTY_REQUIRED_KEYS) {
    if (!(reqKey in fullDocCheckTarget)) validationFailures.push(`missingKey:${reqKey}`);
  }
  for (const key of Object.keys(fullDocCheckTarget)) {
    if (!PROPERTY_ALLOWED_KEYS.has(key)) validationFailures.push(`extraKey:${key}`);
  }
  if (propertyCode.length < 4 || propertyCode.length > 32) validationFailures.push(`propertyCode(len=${propertyCode.length})`);
  if (slug.length < 4 || slug.length > 180) validationFailures.push(`slug(len=${slug.length})`);
  if (!ownerId || ownerId.length > 128) validationFailures.push(`ownerId(len=${ownerId.length})`);
  if (safeOwnerName.length < 2 || safeOwnerName.length > 120) validationFailures.push(`ownerName(len=${safeOwnerName.length})`);
  if (editableFields.ownerType.length > 40) validationFailures.push(`ownerType(len=${editableFields.ownerType.length})`);
  if (editableFields.propertyType.length < 2 || editableFields.propertyType.length > 60) validationFailures.push(`propertyType(len=${editableFields.propertyType.length})`);
  if (editableFields.subType.length > 60) validationFailures.push(`subType(len=${editableFields.subType.length})`);
  if (editableFields.title.length < 5 || editableFields.title.length > 140) validationFailures.push(`title(len=${editableFields.title.length})`);
  if (editableFields.description.length > 3000) validationFailures.push(`description(len=${editableFields.description.length})`);
  if (editableFields.districtSlug.length < 2 || editableFields.districtSlug.length > 60) validationFailures.push(`districtSlug(len=${editableFields.districtSlug.length})`);
  if (editableFields.districtName.length < 2 || editableFields.districtName.length > 60) validationFailures.push(`districtName(len=${editableFields.districtName.length})`);
  if (editableFields.locality.length < 1 || editableFields.locality.length > 120) validationFailures.push(`locality(len=${editableFields.locality.length})`);
  if (editableFields.coverPhotoThumb.length > 1000) validationFailures.push(`coverPhotoThumb(len=${editableFields.coverPhotoThumb.length})`);
  if (editableFields.videoUrl.length > 1000) validationFailures.push(`videoUrl(len=${editableFields.videoUrl.length})`);
  if (!Number.isFinite(editableFields.monthlyRent) || editableFields.monthlyRent < 0 || editableFields.monthlyRent > 10000000) validationFailures.push(`monthlyRent(${editableFields.monthlyRent})`);
  if (!Number.isFinite(editableFields.securityDeposit) || editableFields.securityDeposit < 0 || editableFields.securityDeposit > 50000000) validationFailures.push(`securityDeposit(${editableFields.securityDeposit})`);
  if (!Number.isFinite(editableFields.maintenanceCharge) || editableFields.maintenanceCharge < 0 || editableFields.maintenanceCharge > 1000000) validationFailures.push(`maintenanceCharge(${editableFields.maintenanceCharge})`);
  if (!Number.isFinite(editableFields.estimatedMonthlyCost) || editableFields.estimatedMonthlyCost < 0 || editableFields.estimatedMonthlyCost > 11000000) validationFailures.push(`estimatedMonthlyCost(${editableFields.estimatedMonthlyCost})`);
  if (!Number.isInteger(editableFields.minRentalPeriodMonths) || editableFields.minRentalPeriodMonths < 0 || editableFields.minRentalPeriodMonths > 120) validationFailures.push(`minRentalPeriodMonths(${editableFields.minRentalPeriodMonths})`);
  if (!Number.isInteger(editableFields.preferredDurationMonths) || editableFields.preferredDurationMonths < 0 || editableFields.preferredDurationMonths > 120) validationFailures.push(`preferredDurationMonths(${editableFields.preferredDurationMonths})`);
  if (!Number.isInteger(editableFields.totalFloors) || editableFields.totalFloors < 0 || editableFields.totalFloors > 100) validationFailures.push(`totalFloors(${editableFields.totalFloors})`);
  if (!Number.isInteger(editableFields.bedrooms) || editableFields.bedrooms < 0 || editableFields.bedrooms > 50) validationFailures.push(`bedrooms(${editableFields.bedrooms})`);
  if (!Number.isInteger(editableFields.bathrooms) || editableFields.bathrooms < 0 || editableFields.bathrooms > 50) validationFailures.push(`bathrooms(${editableFields.bathrooms})`);
  if (!Number.isInteger(editableFields.balconies) || editableFields.balconies < 0 || editableFields.balconies > 30) validationFailures.push(`balconies(${editableFields.balconies})`);
  if (!Number.isInteger(editableFields.unitsCount) || editableFields.unitsCount < 0 || editableFields.unitsCount > 500) validationFailures.push(`unitsCount(${editableFields.unitsCount})`);
  if (!Number.isInteger(editableFields.photoCount) || editableFields.photoCount < 0 || editableFields.photoCount > 30) validationFailures.push(`photoCount(${editableFields.photoCount})`);

  if (validationFailures.length > 0) {
    throw formatPublishError(
      new Error(`Invalid property field(s): ${validationFailures.join(', ')}`),
      'validating property fields'
    );
  }

  // Step 1: Write main property document
  try {
    const propRef = doc(db, 'properties', propertyId);
    if (isNew) {
      const createPayload = {
        ...editableFields,
        propertyCode,
        ownerId,
        propertyVerified: false,
        viewsCount: 0,
        enquiriesCount: 0,
        sharesCount: 0,
        createdAt: serverTimestamp(),
      };
      await validateAndLogPropertyWriteDiagnostic({
        operation: 'setDoc',
        collectionPath: 'properties',
        documentId: propertyId,
        propertyPayload: createPayload,
        requireOwnerId: true,
      });
      await setDoc(propRef, createPayload);
    } else {
      await validateAndLogPropertyWriteDiagnostic({
        operation: 'updateDoc',
        collectionPath: 'properties',
        documentId: propertyId,
        propertyPayload: editableFields,
        requireOwnerId: false,
      });
      await updateDoc(propRef, editableFields);
    }
  } catch (error) {
    const errorCode = (error as { code?: string })?.code || 'unknown';
    const errorMsg = error instanceof Error ? error.message : String(error);
    const devDiag = import.meta.env.DEV
      ? [
          'Firestore write failed',
          `Code: ${errorCode}`,
          `Message: ${errorMsg}`,
          `Collection: properties (${path})`,
          `Authenticated: ${auth.currentUser ? 'yes' : 'no'} (${currentUser.uid})`,
          'Owner field: ownerId',
          `Owner UID matches authenticated UID: ${ownerId === auth.currentUser?.uid ? 'yes' : 'no'} (${ownerId})`,
        ].join('\n')
      : undefined;
    if (import.meta.env.DEV) {
      console.error('[GharSetu Publish Error] properties write failed:', {
        propertyId,
        uid: currentUser.uid,
        ownerId,
        ownerMatchesAuthUid: ownerId === auth.currentUser?.uid,
        isNew,
        validationFailures,
        code: errorCode,
        message: errorMsg,
      });
    }
    throw formatPublishError(error, isNew ? 'creating property record' : 'updating property record', devDiag);
  }

  // Step 2: Sync protected contact document
  try {
    await setDoc(doc(db, 'property_contacts', propertyId), {
      propertyId,
      ownerUid: ownerId,
      showPhone: Boolean(input.data.showPhone),
      allowWhatsApp: Boolean(input.data.allowWhatsApp),
      allowEnquiry: Boolean(input.data.allowEnquiry),
      contactPhone: safeContactPhone,
      whatsappNumber: safeWhatsappNumber,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('[GharSetu Publish Error] property_contacts write failed:', {
        propertyId,
        ownerId,
        code: (error as { code?: string })?.code,
      });
    }
    throw formatPublishError(error, 'saving owner contact preferences');
  }

  // Step 3: Save photos, optional units, and history entry
  try {
    const batch = writeBatch(db);
    if (!isNew) {
      const existingPhotosSnap = await getDocs(collection(db, 'properties', propertyId, 'photos'));
      existingPhotosSnap.docs.forEach((d) => batch.delete(d.ref));
    }

    safePhotos.forEach((photo, idx) => {
      const pId = createSafeId('img');
      batch.set(doc(db, 'properties', propertyId, 'photos', pId), {
        propertyId,
        ownerUid: ownerId,
        thumbUrl: cleanStr(photo.thumbUrl, 1000),
        mediumUrl: cleanStr(photo.mediumUrl, 1000),
        largeUrl: cleanStr(photo.largeUrl, 1000),
        category: cleanStr(photo.category, 50, 'Other'),
        caption: cleanStr(photo.caption, 120),
        order: idx,
        isCover: idx === 0 ? true : Boolean(photo.isCover),
        createdAt: serverTimestamp(),
      });
    });

    if (input.units) {
      if (!isNew) {
        const existingUnitsSnap = await getDocs(collection(db, 'properties', propertyId, 'units'));
        existingUnitsSnap.docs.forEach((d) => batch.delete(d.ref));
      }
      safeUnits.forEach((unit) => {
        const uId = createSafeId('unit');
        batch.set(doc(db, 'properties', propertyId, 'units', uId), {
          propertyId,
          ownerUid: ownerId,
          unitNumber: unit.unitNumber,
          floorLabel: unit.floorLabel,
          unitType: unit.unitType,
          monthlyRent: unit.monthlyRent,
          securityDeposit: unit.securityDeposit,
          availabilityStatus: unit.availabilityStatus,
          tenantPreferences: unit.tenantPreferences,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    const histId = createSafeId('hist');
    batch.set(doc(db, 'properties', propertyId, 'history', histId), {
      propertyId,
      actorUid: ownerId,
      actorRole: 'owner',
      action: isNew ? 'Listing Created' : 'Listing Updated',
      newStatus: editableFields.status,
      newRent: editableFields.monthlyRent,
      note: flaggedDuplicate ? 'Flagged for potential duplicate review' : 'Saved by owner',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return { propertyId, slug, propertyCode };
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('[GharSetu Publish Error] subcollection batch failed:', {
        path,
        ownerId,
        code: (error as { code?: string })?.code,
      });
    }
    throw formatPublishError(error, 'saving photos, units, or history');
  }
}

/**
 * Stage A: Save or update the property draft in Firestore first so a verified
 * `properties/{propertyId}` document exists before any media uploads begin.
 */
export async function savePropertyDraft(
  input: Omit<SavePropertyInput, 'data'> & {
    data: Omit<SavePropertyInput['data'], 'status'>;
  }
): Promise<{ propertyId: string; slug: string; propertyCode: string }> {
  return savePropertyListing({
    ...input,
    data: {
      ...input.data,
      status: 'draft',
    },
  });
}

/**
 * Stages B & C sync: Persist verified Storage image/video URLs onto the existing
 * draft property document and photos subcollection without creating duplicates.
 */
export async function syncPropertyMediaToDraft(params: {
  propertyId: string;
  images: PropertyMediaImage[];
  video?: PropertyMediaVideo | null;
}): Promise<void> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new PublishStepError('Please sign in as an owner before saving property media.');
  }
  await currentUser.getIdToken();
  const ownerId = currentUser.uid;

  const validImages: PropertyMediaImage[] = params.images
    .filter((img) => isDisplayableMediaUrl(img.url))
    .slice(0, 30)
    .map((img, idx) => ({
      url: cleanStr(img.url, 1000),
      path: cleanStr(img.path, 300),
      type: 'image',
      thumbUrl: cleanStr(img.thumbUrl || img.url, 1000),
      mediumUrl: cleanStr(img.mediumUrl || img.url, 1000),
      category: cleanStr(img.category, 50, idx === 0 ? 'Cover / Exterior' : 'Other'),
      ...(img.caption ? { caption: cleanStr(img.caption, 120) } : {}),
      isCover: idx === 0 ? true : Boolean(img.isCover),
    }));

  const cover = validImages.find((img) => img.isCover) || validImages[0];
  const validVideo: PropertyMediaVideo | null =
    params.video && isDisplayableMediaUrl(params.video.url)
      ? {
          url: cleanStr(params.video.url, 1000),
          path: cleanStr(params.video.path, 300),
          type: 'video',
        }
      : null;

  try {
    const propRef = doc(db, 'properties', params.propertyId);
    const updatePayload: Record<string, unknown> = {
      images: validImages,
      coverPhotoThumb: cover ? cover.mediumUrl || cover.url : '',
      photoCount: validImages.length,
      videoUrl: validVideo ? validVideo.url : '',
      video: validVideo ? validVideo : deleteField(),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(propRef, updatePayload);

    const batch = writeBatch(db);
    const existingPhotosSnap = await getDocs(collection(db, 'properties', params.propertyId, 'photos'));
    existingPhotosSnap.docs.forEach((d) => batch.delete(d.ref));

    validImages.forEach((img, idx) => {
      const pId = createSafeId('img');
      batch.set(doc(db, 'properties', params.propertyId, 'photos', pId), {
        propertyId: params.propertyId,
        ownerUid: ownerId,
        thumbUrl: img.thumbUrl || img.url,
        mediumUrl: img.mediumUrl || img.url,
        largeUrl: img.url,
        category: img.category || 'Other',
        caption: img.caption || '',
        order: idx,
        isCover: Boolean(img.isCover),
        createdAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (err) {
    throw formatPublishError(err, 'saving uploaded media metadata');
  }
}

/**
 * Stages D & E: Verify draft exists, ownership matches, required fields and media URLs
 * are valid (and exist in Storage when stored there), then transition the SAME document
 * from `draft` to `published` or `pending_review`.
 */
export async function validateAndPublishProperty(params: {
  propertyId: string;
  targetStatus: 'pending_review' | 'published';
  availabilityStatus: 'available' | 'available_soon';
}): Promise<{ propertyId: string; slug: string }> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new PublishStepError('Please sign in as an owner before publishing.');
  }
  await currentUser.getIdToken();

  const propRef = doc(db, 'properties', params.propertyId);
  let snap;
  try {
    snap = await withPromiseTimeout(getDocFromServer(propRef), 4000, 'Timed out verifying draft');
  } catch {
    snap = await getDoc(propRef);
  }

  if (!snap.exists()) {
    throw new PublishStepError('Publishing failed: Draft property document could not be found.');
  }

  const data = snap.data() as Partial<PropertyListing>;
  if (!data.ownerId || data.ownerId !== currentUser.uid) {
    throw new PublishStepError('Publishing failed: Authenticated user does not match property ownerId.');
  }
  if (!data.title || data.title.trim().length < 5 || !data.districtSlug || !data.locality || !data.propertyType) {
    throw new PublishStepError('Publishing failed: Required property details or location fields are missing.');
  }

  const images = Array.isArray(data.images) ? data.images : [];
  const hasStoragePaths =
    images.some((i) => Boolean(i.path && i.path.startsWith('properties/'))) ||
    Boolean(data.video?.path && data.video.path.startsWith('properties/'));
  const verifyStorageObjects = hasStoragePaths ? await checkFirebaseStorageAvailable() : false;

  for (const img of images) {
    if (!isDisplayableMediaUrl(img?.url)) {
      throw new PublishStepError('Publishing failed: Property contains an invalid or temporary image URL.');
    }
    if (verifyStorageObjects && img.path && img.path.startsWith('properties/')) {
      try {
        await getMetadata(storageRef(storage, img.path));
      } catch {
        throw new PublishStepError('Publishing failed: Uploaded image file could not be verified in Storage.');
      }
    }
  }

  const videoObj = data.video;
  if (videoObj?.url) {
    if (!isDisplayableMediaUrl(videoObj.url)) {
      throw new PublishStepError('Publishing failed: Property contains an invalid or temporary video URL.');
    }
    if (verifyStorageObjects && videoObj.path && videoObj.path.startsWith('properties/')) {
      try {
        await getMetadata(storageRef(storage, videoObj.path));
      } catch {
        throw new PublishStepError('Publishing failed: Uploaded video file could not be verified in Storage.');
      }
    }
  } else if (data.videoUrl && !isDisplayableMediaUrl(data.videoUrl)) {
    throw new PublishStepError('Publishing failed: Property contains an invalid video URL.');
  }

  if (params.targetStatus === 'published' && verifyStorageObjects) {
    const mediaPaths = [
      ...images.map((i) => i.path).filter((p): p is string => Boolean(p && p.startsWith('properties/'))),
      ...(videoObj?.path && videoObj.path.startsWith('properties/') ? [videoObj.path] : []),
    ];
    if (mediaPaths.length > 0) {
      await Promise.allSettled(
        mediaPaths.map((p) =>
          updateMetadata(storageRef(storage, p), {
            customMetadata: {
              ownerId: currentUser.uid,
              propertyId: params.propertyId,
              visibility: 'public',
            },
          })
        )
      );
    }
  }

  const nextAvailability: PropertyListing['availabilityStatus'] =
    params.targetStatus === 'pending_review' ? 'under_review' : params.availabilityStatus;

  try {
    const batch = writeBatch(db);
    batch.update(propRef, {
      status: params.targetStatus,
      availabilityStatus: nextAvailability,
      lastConfirmedAvailableAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const histId = createSafeId('hist');
    batch.set(doc(db, 'properties', params.propertyId, 'history', histId), {
      propertyId: params.propertyId,
      actorUid: currentUser.uid,
      actorRole: 'owner',
      action: params.targetStatus === 'published' ? 'Published' : 'Submitted for Review',
      previousStatus: data.status || 'draft',
      newStatus: params.targetStatus,
      newRent: typeof data.monthlyRent === 'number' ? data.monthlyRent : 0,
      note: 'Verified and published via staged workflow',
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      propertyId: params.propertyId,
      slug: data.slug || params.propertyId,
    };
  } catch (err) {
    throw formatPublishError(err, 'publishing listing');
  }
}

export async function updateOwnerPropertyStatus(params: {
  property: PropertyListing;
  ownerUid: string;
  newStatus: PropertyListing['status'];
  newAvailability: PropertyListing['availabilityStatus'];
  rentalStartDate?: string;
  expectedEndDate?: string;
  newRent?: number;
  note?: string;
}) {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw formatPublishError(new Error('Authentication required'));
  }
  await currentUser.getIdToken();
  const path = `properties/${params.property.id}`;
  try {
    const batch = writeBatch(db);
    const propRef = doc(db, 'properties', params.property.id);
    const rentToSave = toBoundedNumber(
      typeof params.newRent === 'number' ? params.newRent : params.property.monthlyRent,
      0,
      10000000,
      0
    );
    const estCost = toBoundedNumber(rentToSave + (params.property.maintenanceCharge || 0), 0, 11000000, 0);

    batch.update(propRef, {
      status: params.newStatus,
      availabilityStatus: params.newAvailability,
      monthlyRent: rentToSave,
      estimatedMonthlyCost: estCost,
      lastConfirmedAvailableAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const histId = createSafeId('hist');
    batch.set(doc(db, 'properties', params.property.id, 'history', histId), {
      propertyId: params.property.id,
      actorUid: currentUser.uid,
      actorRole: 'owner',
      action:
        params.newStatus === 'rented'
          ? 'Marked Rented'
          : params.newStatus === 'published'
          ? 'Marked Available'
          : `Status Changed to ${params.newStatus}`,
      previousStatus: params.property.status,
      newStatus: params.newStatus,
      previousRent: params.property.monthlyRent,
      newRent: rentToSave,
      ...(params.rentalStartDate ? { rentalStartDate: cleanStr(params.rentalStartDate, 20) } : {}),
      ...(params.expectedEndDate ? { expectedEndDate: cleanStr(params.expectedEndDate, 20) } : {}),
      note: cleanStr(params.note, 500),
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOwnerProperty(propertyId: string): Promise<void> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw formatPublishError(new Error('Authentication required'));
  }
  await currentUser.getIdToken();
  const path = `properties/${propertyId}`;
  try {
    const [photosSnap, unitsSnap, statsSnap] = await Promise.all([
      getDocs(collection(db, 'properties', propertyId, 'photos')).catch(() => null),
      getDocs(collection(db, 'properties', propertyId, 'units')).catch(() => null),
      getDocs(query(collection(db, 'property_daily_stats'), where('ownerUid', '==', currentUser.uid), limit(365))).catch(() => null),
    ]);
    const batch = writeBatch(db);
    photosSnap?.docs.forEach((d) => batch.delete(d.ref));
    unitsSnap?.docs.forEach((d) => batch.delete(d.ref));
    statsSnap?.docs.forEach((d) => {
      if ((d.data() as { propertyId?: string }).propertyId === propertyId) {
        batch.delete(d.ref);
      }
    });
    await batch.commit();

    await deleteDoc(doc(db, 'property_contacts', propertyId)).catch(() => null);
    await deleteDoc(doc(db, 'properties', propertyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export const deleteDraftProperty = deleteOwnerProperty;

// --- Enquiries & Reports ---
export async function submitVisitorEnquiry(input: {
  property: PropertyListing;
  visitorName: string;
  visitorPhone: string;
  tenantType: string;
  occupantsCount?: number;
  moveInDate?: string;
  budget?: number;
  message?: string;
}): Promise<string> {
  const enquiryId = createSafeId('enq');
  const path = `enquiries/${enquiryId}`;
  try {
    await setDoc(doc(db, 'enquiries', enquiryId), {
      propertyId: input.property.id,
      propertyTitle: input.property.title,
      propertyCode: input.property.propertyCode,
      ownerUid: input.property.ownerId,
      visitorName: input.visitorName.trim(),
      visitorPhone: input.visitorPhone.trim(),
      tenantType: input.tenantType,
      ...(input.occupantsCount ? { occupantsCount: Number(input.occupantsCount) } : {}),
      ...(input.moveInDate ? { moveInDate: input.moveInDate } : {}),
      ...(typeof input.budget === 'number' && input.budget > 0 ? { budget: input.budget } : {}),
      ...(input.message ? { message: input.message.trim() } : {}),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await incrementPropertyCounter(
      input.property.id,
      'enquiriesCount',
      input.property.enquiriesCount || 0,
      input.property.ownerId
    );
    return enquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOwnerEnquiries(ownerUid: string): Promise<EnquiryItem[]> {
  const path = 'enquiries';
  try {
    const q = query(collection(db, 'enquiries'), where('ownerUid', '==', ownerUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<EnquiryItem, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateEnquiryStatus(
  enquiryId: string,
  status: EnquiryItem['status']
): Promise<void> {
  const path = `enquiries/${enquiryId}`;
  try {
    await updateDoc(doc(db, 'enquiries', enquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitListingReport(input: {
  property: PropertyListing;
  reason: string;
  explanation?: string;
}): Promise<string> {
  const reportId = createSafeId('rep');
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      propertyId: input.property.id,
      propertyTitle: input.property.title,
      propertyCode: input.property.propertyCode,
      districtSlug: input.property.districtSlug,
      blockSlug: input.property.blockSlug || '',
      reason: input.reason,
      explanation: (input.explanation || '').trim(),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Owner Verifications & Notifications ---
export async function fetchOwnerVerifications(ownerUid: string): Promise<OwnerVerification[]> {
  const path = 'owner_verifications';
  try {
    const q = query(collection(db, 'owner_verifications'), where('ownerUid', '==', ownerUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<OwnerVerification, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitOwnerVerification(input: {
  ownerUid: string;
  ownerName: string;
  idType: OwnerVerification['idType'];
  idLastFour: string;
  documentUrl: string;
  ownershipProofUrl?: string;
  note?: string;
}): Promise<string> {
  const verId = createSafeId('ver');
  const path = `owner_verifications/${verId}`;
  try {
    await setDoc(doc(db, 'owner_verifications', verId), {
      ownerUid: input.ownerUid,
      ownerName: input.ownerName,
      idType: input.idType,
      idLastFour: input.idLastFour.trim(),
      documentUrl: input.documentUrl,
      ownershipProofUrl: input.ownershipProofUrl || '',
      note: (input.note || '').trim(),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', input.ownerUid), {
      verificationStatus: 'pending',
      updatedAt: serverTimestamp(),
    });
    return verId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOwnerNotifications(ownerUid: string): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, 'notifications'), where('recipientUid', '==', ownerUid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<NotificationItem, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Custom Geography & Platform Settings ---
export async function fetchActiveCustomGeography(): Promise<CustomGeographyItem[]> {
  const path = 'geography_custom';
  try {
    const q = query(collection(db, 'geography_custom'), where('status', '==', 'active'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<CustomGeographyItem, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPlatformSettings(): Promise<PlatformSettings> {
  const path = 'platform_settings/public';
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'public'));
    if (snap.exists()) {
      return { ...DEFAULT_PLATFORM_SETTINGS, ...(snap.data() as Partial<PlatformSettings>) };
    }
    return DEFAULT_PLATFORM_SETTINGS;
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

// --- Admin Operations ---
export async function fetchAdminDashboardData(): Promise<{
  properties: PropertyListing[];
  owners: UserProfile[];
  verifications: OwnerVerification[];
  reports: ReportItem[];
  enquiries: EnquiryItem[];
  customGeo: CustomGeographyItem[];
  auditLogs: AuditLogItem[];
}> {
  try {
    const [propsSnap, usersSnap, verSnap, repSnap, enqSnap, geoSnap, auditSnap] = await Promise.all([
      getDocs(collection(db, 'properties')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'owner_verifications')),
      getDocs(collection(db, 'reports')),
      getDocs(collection(db, 'enquiries')),
      getDocs(collection(db, 'geography_custom')),
      getDocs(collection(db, 'audit_logs')),
    ]);

    return {
      properties: propsSnap.docs.map((d) => ({ ...(d.data() as Omit<PropertyListing, 'id'>), id: d.id })),
      owners: usersSnap.docs.map((d) => d.data() as UserProfile),
      verifications: verSnap.docs.map((d) => ({ ...(d.data() as Omit<OwnerVerification, 'id'>), id: d.id })),
      reports: repSnap.docs.map((d) => ({ ...(d.data() as Omit<ReportItem, 'id'>), id: d.id })),
      enquiries: enqSnap.docs.map((d) => ({ ...(d.data() as Omit<EnquiryItem, 'id'>), id: d.id })),
      customGeo: geoSnap.docs.map((d) => ({ ...(d.data() as Omit<CustomGeographyItem, 'id'>), id: d.id })),
      auditLogs: auditSnap.docs.map((d) => ({ ...(d.data() as Omit<AuditLogItem, 'id'>), id: d.id })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

export async function adminModerateProperty(params: {
  adminUid: string;
  adminEmail: string;
  property: PropertyListing;
  action: 'approve' | 'reject' | 'request_changes' | 'suspend' | 'verify_property' | 'remove';
  note?: string;
}) {
  const path = `properties/${params.property.id}`;
  try {
    const batch = writeBatch(db);
    const propRef = doc(db, 'properties', params.property.id);

    let nextStatus = params.property.status;
    let nextAvail = params.property.availabilityStatus;
    let nextVerified = params.property.propertyVerified;

    if (params.action === 'approve') {
      nextStatus = 'published';
      nextAvail = 'available';
    } else if (params.action === 'reject') {
      nextStatus = 'rejected';
      nextAvail = 'temporarily_unavailable';
    } else if (params.action === 'request_changes') {
      nextStatus = 'draft';
      nextAvail = 'temporarily_unavailable';
    } else if (params.action === 'suspend') {
      nextStatus = 'paused';
      nextAvail = 'temporarily_unavailable';
    } else if (params.action === 'remove') {
      nextStatus = 'removed';
      nextAvail = 'removed';
    } else if (params.action === 'verify_property') {
      nextVerified = true;
    }

    batch.update(propRef, {
      status: nextStatus,
      availabilityStatus: nextAvail,
      propertyVerified: nextVerified,
      moderationNote: params.note || '',
      updatedAt: serverTimestamp(),
    });

    const histId = createSafeId('hist');
    batch.set(doc(db, 'properties', params.property.id, 'history', histId), {
      propertyId: params.property.id,
      actorUid: params.adminUid,
      actorRole: 'admin',
      action: `Admin: ${params.action}`,
      previousStatus: params.property.status,
      newStatus: nextStatus,
      note: params.note || '',
      createdAt: serverTimestamp(),
    });

    const notifId = createSafeId('notif');
    batch.set(doc(db, 'notifications', notifId), {
      recipientUid: params.property.ownerId,
      type: `moderation_${params.action}`,
      title: `Listing ${params.property.propertyCode} update`,
      body: params.note
        ? `Moderator action (${params.action}): ${params.note}`
        : `Your listing "${params.property.title}" status is now ${nextStatus}.`,
      propertyId: params.property.id,
      read: false,
      createdAt: serverTimestamp(),
    });

    const logId = createSafeId('audit');
    batch.set(doc(db, 'audit_logs', logId), {
      actorUid: params.adminUid,
      actorEmail: params.adminEmail,
      action: `property_${params.action}`,
      targetType: 'property',
      targetId: params.property.id,
      details: params.note || `${params.property.propertyCode} -> ${nextStatus}`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminReviewVerification(params: {
  adminUid: string;
  adminEmail: string;
  verification: OwnerVerification;
  decision: 'approved' | 'rejected' | 'needs_changes';
  adminNote?: string;
}) {
  const path = `owner_verifications/${params.verification.id}`;
  try {
    const batch = writeBatch(db);
    if (params.verification.id) {
      batch.update(doc(db, 'owner_verifications', params.verification.id), {
        status: params.decision,
        adminNote: params.adminNote || '',
        reviewedBy: params.adminUid,
        updatedAt: serverTimestamp(),
      });
    }

    const identityVerified = params.decision === 'approved';
    batch.update(doc(db, 'users', params.verification.ownerUid), {
      identityVerified,
      verificationStatus: params.decision,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'owner_public_profiles', params.verification.ownerUid), {
      identityVerified,
      lastActiveAt: serverTimestamp(),
    });

    const notifId = createSafeId('notif');
    batch.set(doc(db, 'notifications', notifId), {
      recipientUid: params.verification.ownerUid,
      type: 'verification_update',
      title: `Identity Verification ${params.decision}`,
      body: params.adminNote || `Your verification request status is ${params.decision}.`,
      read: false,
      createdAt: serverTimestamp(),
    });

    const logId = createSafeId('audit');
    batch.set(doc(db, 'audit_logs', logId), {
      actorUid: params.adminUid,
      actorEmail: params.adminEmail,
      action: `verification_${params.decision}`,
      targetType: 'owner_verification',
      targetId: params.verification.id || params.verification.ownerUid,
      details: params.adminNote || '',
      createdAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminResolveReport(params: {
  adminUid: string;
  adminEmail: string;
  reportId: string;
  status: ReportItem['status'];
  resolutionNote: string;
}) {
  const path = `reports/${params.reportId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'reports', params.reportId), {
      status: params.status,
      resolutionNote: params.resolutionNote,
      updatedAt: serverTimestamp(),
    });
    const logId = createSafeId('audit');
    batch.set(doc(db, 'audit_logs', logId), {
      actorUid: params.adminUid,
      actorEmail: params.adminEmail,
      action: `report_${params.status}`,
      targetType: 'report',
      targetId: params.reportId,
      details: params.resolutionNote,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSaveCustomGeography(params: {
  adminUid: string;
  adminEmail: string;
  item: Omit<CustomGeographyItem, 'id' | 'updatedBy' | 'updatedAt'>;
}) {
  const docId = createSafeId('geo');
  const path = `geography_custom/${docId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'geography_custom', docId), {
      ...params.item,
      updatedBy: params.adminUid,
      updatedAt: serverTimestamp(),
    });
    const logId = createSafeId('audit');
    batch.set(doc(db, 'audit_logs', logId), {
      actorUid: params.adminUid,
      actorEmail: params.adminEmail,
      action: 'geography_added',
      targetType: 'geography_custom',
      targetId: docId,
      details: `${params.item.localityName} (${params.item.districtSlug})`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminSavePlatformSettings(params: {
  adminUid: string;
  adminEmail: string;
  settings: PlatformSettings;
}) {
  const path = 'platform_settings/public';
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'platform_settings', 'public'), {
      ...params.settings,
      updatedAt: serverTimestamp(),
    });
    const logId = createSafeId('audit');
    batch.set(doc(db, 'audit_logs', logId), {
      actorUid: params.adminUid,
      actorEmail: params.adminEmail,
      action: 'settings_updated',
      targetType: 'platform_settings',
      targetId: 'public',
      details: 'Updated marketplace configuration',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Tenant Screening & Digital Rental Agreements (Owner Dashboard) ---
function normalizeCheckState(val: unknown): ScreeningCheckState {
  if (val === 'verified' || val === 'flagged') return val;
  return 'pending';
}

export async function fetchOwnerTenantScreenings(ownerUid: string): Promise<TenantScreeningItem[]> {
  const path = 'tenant_screenings';
  try {
    const q = query(
      collection(db, 'tenant_screenings'),
      where('ownerUid', '==', ownerUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<TenantScreeningItem, 'id'>), id: d.id }))
      .sort((a, b) => {
        const ta = (a.updatedAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const tb = (b.updatedAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveOwnerTenantScreening(params: {
  screeningId?: string;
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
  idType: TenantScreeningItem['idType'];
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
  status: TenantScreeningItem['status'];
  notes?: string;
}): Promise<string> {
  const id = params.screeningId && /^[a-zA-Z0-9_-]+$/.test(params.screeningId)
    ? params.screeningId
    : createSafeId('scr');
  const path = `tenant_screenings/${id}`;
  const isUpdate = Boolean(params.screeningId);

  const payload = {
    ownerUid: params.ownerUid,
    propertyId: params.propertyId,
    propertyTitle: cleanStr(params.propertyTitle, 140, 'Rental Property'),
    propertyCode: cleanStr(params.propertyCode, 32, 'OD-RNT'),
    ...(params.enquiryId ? { enquiryId: cleanStr(params.enquiryId, 128) } : {}),
    applicantName: cleanStr(params.applicantName, 100, 'Applicant'),
    applicantPhone: cleanStr(params.applicantPhone, 20, '0000000000'),
    ...(params.applicantEmail ? { applicantEmail: cleanStr(params.applicantEmail, 200) } : {}),
    tenantType: cleanStr(params.tenantType, 50, 'Family'),
    occupantsCount: toBoundedInt(params.occupantsCount, 1, 50, 1),
    ...(params.moveInDate ? { moveInDate: cleanStr(params.moveInDate, 20) } : {}),
    monthlyIncome: toBoundedNumber(params.monthlyIncome, 0, 10000000, 0),
    idType: params.idType,
    ...(params.idLastFour ? { idLastFour: cleanStr(params.idLastFour, 12) } : {}),
    ...(params.employerOrInstitute
      ? { employerOrInstitute: cleanStr(params.employerOrInstitute, 140) }
      : {}),
    govIdChecked: normalizeCheckState(params.govIdChecked),
    incomeProofChecked: normalizeCheckState(params.incomeProofChecked),
    employmentChecked: normalizeCheckState(params.employmentChecked),
    addressRefChecked: normalizeCheckState(params.addressRefChecked),
    policeIntimationChecked: normalizeCheckState(params.policeIntimationChecked),
    occupantsVerified: normalizeCheckState(params.occupantsVerified),
    depositAgreed: normalizeCheckState(params.depositAgreed),
    moveInChecklistReady: normalizeCheckState(params.moveInChecklistReady),
    status: params.status,
    ...(params.notes ? { notes: cleanStr(params.notes, 1000) } : {}),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'tenant_screenings', id), payload);
    } else {
      await setDoc(doc(db, 'tenant_screenings', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteOwnerTenantScreening(screeningId: string): Promise<void> {
  const path = `tenant_screenings/${screeningId}`;
  try {
    await deleteDoc(doc(db, 'tenant_screenings', screeningId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchOwnerRentalAgreements(ownerUid: string): Promise<RentalAgreementItem[]> {
  const path = 'rental_agreements';
  try {
    const q = query(
      collection(db, 'rental_agreements'),
      where('ownerUid', '==', ownerUid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as Omit<RentalAgreementItem, 'id'>), id: d.id }))
      .sort((a, b) => {
        const ta = (a.updatedAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        const tb = (b.updatedAt as { toMillis?: () => number })?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveOwnerRentalAgreement(params: {
  agreementId?: string;
  ownerUid: string;
  propertyId: string;
  propertyCode: string;
  propertyTitle: string;
  screeningId?: string;
  agreementType: RentalAgreementItem['agreementType'];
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
}): Promise<string> {
  const id = params.agreementId && /^[a-zA-Z0-9_-]+$/.test(params.agreementId)
    ? params.agreementId
    : createSafeId('agr');
  const path = `rental_agreements/${id}`;
  const isUpdate = Boolean(params.agreementId);

  const payload = {
    ownerUid: params.ownerUid,
    propertyId: params.propertyId,
    propertyCode: cleanStr(params.propertyCode, 32, 'OD-RNT'),
    propertyTitle: cleanStr(params.propertyTitle, 140, 'Rental Property'),
    ...(params.screeningId ? { screeningId: cleanStr(params.screeningId, 128) } : {}),
    agreementType: params.agreementType,
    ownerName: cleanStr(params.ownerName, 120, 'Property Owner'),
    ...(params.ownerAddress ? { ownerAddress: cleanStr(params.ownerAddress, 300) } : {}),
    tenantName: cleanStr(params.tenantName, 100, 'Tenant'),
    tenantPhone: cleanStr(params.tenantPhone, 20, '0000000000'),
    ...(params.tenantIdRef ? { tenantIdRef: cleanStr(params.tenantIdRef, 80) } : {}),
    ...(params.tenantPermanentAddress
      ? { tenantPermanentAddress: cleanStr(params.tenantPermanentAddress, 300) }
      : {}),
    propertyAddress: cleanStr(params.propertyAddress, 300, 'Odisha'),
    districtName: cleanStr(params.districtName, 60, 'Khordha'),
    ...(params.blockOrUlb ? { blockOrUlb: cleanStr(params.blockOrUlb, 100) } : {}),
    monthlyRent: toBoundedNumber(params.monthlyRent, 0, 10000000, 0),
    securityDeposit: toBoundedNumber(params.securityDeposit, 0, 50000000, 0),
    maintenanceCharge: toBoundedNumber(params.maintenanceCharge, 0, 1000000, 0),
    leaseMonths: toBoundedInt(params.leaseMonths, 1, 120, 11),
    startDate: cleanStr(params.startDate, 20, new Date().toISOString().slice(0, 10)),
    noticePeriodDays: toBoundedInt(params.noticePeriodDays, 0, 180, 30),
    escalationPct: toBoundedNumber(params.escalationPct, 0, 50, 5),
    lateFeePerDay: toBoundedNumber(params.lateFeePerDay, 0, 50000, 200),
    ...(params.meterReadingElec ? { meterReadingElec: cleanStr(params.meterReadingElec, 40) } : {}),
    jurisdictionDistrict: cleanStr(params.jurisdictionDistrict, 60, params.districtName || 'Khordha'),
    ...(params.customClauses ? { customClauses: cleanStr(params.customClauses, 1500) } : {}),
    status: params.status,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'rental_agreements', id), payload);
    } else {
      await setDoc(doc(db, 'rental_agreements', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteOwnerRentalAgreement(agreementId: string): Promise<void> {
  const path = `rental_agreements/${agreementId}`;
  try {
    await deleteDoc(doc(db, 'rental_agreements', agreementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
