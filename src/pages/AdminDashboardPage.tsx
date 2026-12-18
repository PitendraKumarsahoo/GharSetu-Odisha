import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FileText,
  Flag,
  Globe2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ODISHA_DISTRICTS, ODISHA_GEOGRAPHY_METADATA, toGeoSlug } from '../data/odishaGeography';
import {
  adminModerateProperty,
  adminResolveReport,
  adminReviewVerification,
  adminSaveCustomGeography,
  adminSavePlatformSettings,
  DEFAULT_PLATFORM_SETTINGS,
  fetchAdminDashboardData,
  fetchPlatformSettings,
  formatINR,
  formatTimestamp,
} from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import {
  AuditLogItem,
  CustomGeographyItem,
  EnquiryItem,
  OwnerVerification,
  PlatformSettings,
  PropertyListing,
  ReportItem,
  UserProfile,
} from '../types/marketplace';

type AdminTab =
  | 'moderation'
  | 'verifications'
  | 'reports'
  | 'coverage'
  | 'geography'
  | 'settings'
  | 'audit';

export const AdminDashboardPage: React.FC = () => {
  const { firebaseUser, isAdmin, loading, signInWithGoogle, signOutUser } = useAuth();

  const [tab, setTab] = useState<AdminTab>('moderation');
  const [dataLoading, setDataLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [owners, setOwners] = useState<UserProfile[]>([]);
  const [verifications, setVerifications] = useState<OwnerVerification[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [customGeo, setCustomGeo] = useState<CustomGeographyItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);

  // Filters
  const [propQuery, setPropQuery] = useState('');
  const [propStatusFilter, setPropStatusFilter] = useState<string>('all');
  const [propDistrictFilter, setPropDistrictFilter] = useState<string>('');
  const [reportStatusFilter, setReportStatusFilter] = useState<string>('all');

  // Action Modals / Notes
  const [modTarget, setModTarget] = useState<PropertyListing | null>(null);
  const [modAction, setModAction] = useState<
    'approve' | 'reject' | 'request_changes' | 'suspend' | 'verify_property' | 'remove'
  >('approve');
  const [modNote, setModNote] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const [verTarget, setVerTarget] = useState<OwnerVerification | null>(null);
  const [verDecision, setVerDecision] = useState<'approved' | 'rejected' | 'needs_changes'>('approved');
  const [verNote, setVerNote] = useState('');
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const [docPreviewLoading, setDocPreviewLoading] = useState(false);
  const [docPreviewError, setDocPreviewError] = useState<string | null>(null);

  const [repTarget, setRepTarget] = useState<ReportItem | null>(null);
  const [repStatus, setRepStatus] = useState<ReportItem['status']>('resolved');
  const [repNote, setRepNote] = useState('');

  // Custom Geography Form & Bulk Import
  const [geoDistrict, setGeoDistrict] = useState('khordha');
  const [geoBlock, setGeoBlock] = useState('');
  const [geoLocality, setGeoLocality] = useState('');
  const [geoAreaType, setGeoAreaType] = useState('Urban Locality');
  const [geoPincode, setGeoPincode] = useState('');
  const [geoLandmarks, setGeoLandmarks] = useState('');
  const [geoSourceName, setGeoSourceName] = useState('Admin Administrative Update');
  const [geoSourceDate, setGeoSourceDate] = useState(new Date().toISOString().slice(0, 10));
  const [bulkImportText, setBulkImportText] = useState('');
  const [bulkImporting, setBulkImporting] = useState(false);

  useEffect(() => {
    updateSeoMeta({
      title: 'Moderation & Operations Console — GharSetu Odisha',
      description: 'Internal moderation, owner verification, geography governance, and audit console.',
      canonicalPath: '/admin',
    });
  }, []);

  const loadConsoleData = useCallback(async () => {
    if (!firebaseUser || !isAdmin) return;
    setDataLoading(true);
    setError(null);
    try {
      const [dashboard, currentSettings] = await Promise.all([
        fetchAdminDashboardData(),
        fetchPlatformSettings(),
      ]);
      setProperties(dashboard.properties);
      setOwners(dashboard.owners);
      setVerifications(dashboard.verifications);
      setReports(dashboard.reports);
      setEnquiries(dashboard.enquiries);
      setCustomGeo(dashboard.customGeo);
      setAuditLogs(dashboard.auditLogs);
      setSettings(currentSettings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load console data. Confirm your admin permissions.'
      );
    } finally {
      setDataLoading(false);
    }
  }, [firebaseUser, isAdmin]);

  useEffect(() => {
    if (!loading && firebaseUser && isAdmin) {
      loadConsoleData();
    }
  }, [loading, firebaseUser, isAdmin, loadConsoleData]);

  // Secure authenticated fetch for private verification documents
  const loadVerificationDocPreview = async (docPath?: string) => {
    if (docPreviewUrl) {
      URL.revokeObjectURL(docPreviewUrl);
      setDocPreviewUrl(null);
    }
    setDocPreviewError(null);
    if (!docPath || !firebaseUser) return;
    setDocPreviewLoading(true);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch(docPath, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Document preview unavailable.');
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      setDocPreviewUrl(objectUrl);
    } catch {
      setDocPreviewError('Could not load uploaded verification image.');
    } finally {
      setDocPreviewLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (docPreviewUrl) URL.revokeObjectURL(docPreviewUrl);
    };
  }, [docPreviewUrl]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Real derived analytics from Firestore records (zero fake stats)
  const metrics = useMemo(() => {
    const publishedCount = properties.filter((p) => p.status === 'published').length;
    const rentedCount = properties.filter((p) => p.status === 'rented').length;
    const pendingReviewCount = properties.filter((p) => p.status === 'pending_review').length;
    const duplicateFlags = properties.filter((p) => p.flaggedDuplicate).length;
    const pendingVerifications = verifications.filter((v) => v.status === 'pending').length;
    const openReports = reports.filter((r) => r.status === 'open' || r.status === 'reviewing').length;

    const districtCoverage = ODISHA_DISTRICTS.map((dist) => {
      const inDistrict = properties.filter((p) => p.districtSlug === dist.slug);
      const published = inDistrict.filter((p) => p.status === 'published').length;
      const rented = inDistrict.filter((p) => p.status === 'rented').length;
      const enquiriesInDist = inDistrict.reduce((sum, p) => sum + (p.enquiriesCount || 0), 0);
      const blocksRepresented = new Set(inDistrict.map((p) => p.blockSlug).filter(Boolean)).size;
      return {
        district: dist,
        total: inDistrict.length,
        published,
        rented,
        enquiries: enquiriesInDist,
        blocksRepresented,
      };
    });

    const districtsWithListings = districtCoverage.filter((d) => d.total > 0).length;

    const typeBreakdown = properties.reduce<Record<string, number>>((acc, p) => {
      acc[p.propertyType] = (acc[p.propertyType] || 0) + 1;
      return acc;
    }, {});

    return {
      totalProperties: properties.length,
      publishedCount,
      rentedCount,
      pendingReviewCount,
      duplicateFlags,
      totalOwners: owners.length,
      pendingVerifications,
      openReports,
      totalEnquiries: enquiries.length,
      districtsWithListings,
      districtCoverage,
      typeBreakdown: Object.entries(typeBreakdown).sort((a, b) => b[1] - a[1]),
    };
  }, [properties, owners, verifications, reports, enquiries]);

  const filteredProperties = useMemo(() => {
    const q = propQuery.trim().toLowerCase();
    return properties.filter((p) => {
      if (propStatusFilter !== 'all') {
        if (propStatusFilter === 'flagged') {
          if (!p.flaggedDuplicate) return false;
        } else if (p.status !== propStatusFilter) {
          return false;
        }
      }
      if (propDistrictFilter && p.districtSlug !== propDistrictFilter) return false;
      if (q) {
        const hay = [
          p.propertyCode,
          p.title,
          p.ownerName,
          p.districtName,
          p.blockName,
          p.locality,
          p.propertyType,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, propStatusFilter, propDistrictFilter, propQuery]);

  const filteredReports = useMemo(() => {
    if (reportStatusFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportStatusFilter);
  }, [reports, reportStatusFilter]);

  const handleModerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modTarget || !firebaseUser) return;
    setBusyAction(true);
    try {
      await adminModerateProperty({
        adminUid: firebaseUser.uid,
        adminEmail: firebaseUser.email || 'admin@gharsetu-odisha',
        property: modTarget,
        action: modAction,
        note: modNote.trim(),
      });
      setModTarget(null);
      setModNote('');
      showToast(`Listing ${modTarget.propertyCode} updated (${modAction}).`);
      await loadConsoleData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation update failed.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verTarget || !firebaseUser) return;
    setBusyAction(true);
    try {
      await adminReviewVerification({
        adminUid: firebaseUser.uid,
        adminEmail: firebaseUser.email || 'admin@gharsetu-odisha',
        verification: verTarget,
        decision: verDecision,
        adminNote: verNote.trim(),
      });
      setVerTarget(null);
      setVerNote('');
      if (docPreviewUrl) {
        URL.revokeObjectURL(docPreviewUrl);
        setDocPreviewUrl(null);
      }
      showToast(`Verification for ${verTarget.ownerName} marked as ${verDecision}.`);
      await loadConsoleData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save verification decision.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repTarget || !firebaseUser || !repTarget.id) return;
    setBusyAction(true);
    try {
      await adminResolveReport({
        adminUid: firebaseUser.uid,
        adminEmail: firebaseUser.email || 'admin@gharsetu-odisha',
        reportId: repTarget.id,
        status: repStatus,
        resolutionNote: repNote.trim() || `Marked as ${repStatus}`,
      });
      setRepTarget(null);
      setRepNote('');
      showToast(`Report ${repTarget.propertyCode} marked ${repStatus}.`);
      await loadConsoleData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update report.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleAddCustomGeo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !geoLocality.trim()) return;
    setBusyAction(true);
    try {
      await adminSaveCustomGeography({
        adminUid: firebaseUser.uid,
        adminEmail: firebaseUser.email || 'admin@gharsetu-odisha',
        item: {
          districtSlug: geoDistrict,
          blockSlug: geoBlock || undefined,
          localityName: geoLocality.trim(),
          areaType: geoAreaType,
          pincode: geoPincode.trim() || undefined,
          landmarks: geoLandmarks
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          sourceName: geoSourceName.trim() || undefined,
          sourceDate: geoSourceDate || undefined,
          status: 'active',
        },
      });
      setGeoLocality('');
      setGeoPincode('');
      setGeoLandmarks('');
      showToast('Locality added to Odisha geography directory.');
      await loadConsoleData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add locality.');
    } finally {
      setBusyAction(false);
    }
  };

  const handleBulkGeoImport = async () => {
    if (!firebaseUser || !bulkImportText.trim()) return;
    setBulkImporting(true);
    setError(null);
    try {
      let rows: Array<{
        districtSlug: string;
        blockSlug?: string;
        localityName: string;
        areaType?: string;
        pincode?: string;
        landmarks?: string[];
      }> = [];

      const raw = bulkImportText.trim();
      if (raw.startsWith('[')) {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error('JSON must be an array of locality records.');
        rows = parsed;
      } else {
        // Parse CSV: districtSlug,blockSlug,localityName,areaType,pincode
        const lines = raw
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        for (const line of lines) {
          if (line.toLowerCase().startsWith('district')) continue;
          const [dSlug, bSlug, locName, areaType, pincode] = line.split(',').map((s) => s.trim());
          if (dSlug && locName) {
            rows.push({
              districtSlug: toGeoSlug(dSlug),
              blockSlug: bSlug ? toGeoSlug(bSlug) : undefined,
              localityName: locName,
              areaType: areaType || 'Locality',
              pincode: pincode || undefined,
            });
          }
        }
      }

      if (rows.length === 0) {
        throw new Error('No valid locality rows found. Check format and try again.');
      }

      let imported = 0;
      for (const row of rows.slice(0, 100)) {
        const districtExists = ODISHA_DISTRICTS.some((d) => d.slug === row.districtSlug);
        if (!districtExists || !row.localityName) continue;
        await adminSaveCustomGeography({
          adminUid: firebaseUser.uid,
          adminEmail: firebaseUser.email || 'admin@gharsetu-odisha',
          item: {
            districtSlug: row.districtSlug,
            blockSlug: row.blockSlug || undefined,
            localityName: row.localityName.slice(0, 120),
            areaType: row.areaType || 'Locality',
            pincode: row.pincode || undefined,
            landmarks: Array.isArray(row.landmarks) ? row.landmarks.slice(0, 20) : [],
            sourceName: geoSourceName.trim() || 'Bulk Administrative Import',
            sourceDate: geoSourceDate || undefined,
            status: 'active',
          },
        });
        imported += 1;
      }

      setBulkImportText('');
      showToast(`Imported ${imported} Odisha locality record${imported === 1 ? '' : 's'}.`);
      await loadConsoleData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk geography import failed.');
    } finally {
      setBulkImporting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setBusyAction(true);
    try {
      const sanitized: PlatformSettings = {
        platformName: settings.platformName.trim() || 'GharSetu Odisha',
        maxActiveListings: Math.min(1000, Math.max(1, Math.round(Number(settings.maxActiveListings) || 25))),
        maxPhotosPerProperty: Math.min(30, Math.max(1, Math.round(Number(settings.maxPhotosPerProperty) || 15))),
        maxImageSizeMb: Math.min(20, Math.max(1, Math.round(Number(settings.maxImageSizeMb) || 6))),
        listingExpiryDays: Math.min(365, Math.max(7, Math.round(Number(settings.listingExpiryDays) || 90))),
        requireAdminApproval: Boolean(settings.requireAdminApproval),
        supportEmail: (settings.supportEmail || '').trim(),
        supportPhone: (settings.supportPhone || '').trim(),
      };
      await adminSavePlatformSettings({
        adminUid: firebaseUser.uid,
        adminEmail: firebaseUser.email || 'admin@gharsetu-odisha',
        settings: sanitized,
      });
      setSettings(sanitized);
      showToast('Platform settings saved and logged.');
      await loadConsoleData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save platform settings.');
    } finally {
      setBusyAction(false);
    }
  };

  const selectedGeoDistrictObj = useMemo(
    () => ODISHA_DISTRICTS.find((d) => d.slug === geoDistrict),
    [geoDistrict]
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="surface-architectural rounded-[16px] p-8 text-[13px] font-medium text-[#718096]">
          Verifying session permissions...
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="surface-architectural overflow-hidden rounded-[18px]">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]" />
          <div className="p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#4169F5]/10 text-[#4169F5]">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-display text-[22px] font-extrabold text-[#17233D]">
              Operations &amp; Moderation Console
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#718096]">
              Sign in with an authorized GharSetu Odisha administrator Google account to access
              moderation, identity verification, and governance controls.
            </p>
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="btn-gradient-primary mt-6 w-full rounded-[12px] px-4 py-3 text-[13px] font-semibold text-white"
            >
              Sign In with Google
            </button>
            <Link
              to="/"
              className="mt-4 block text-center text-[12px] font-medium text-[#718096] hover:text-[#17233D]"
            >
              Return to Public Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20">
        <div className="surface-architectural overflow-hidden rounded-[18px]">
          <div className="h-1.5 w-full bg-gradient-to-r from-red-600 to-[#F28A35]" />
          <div className="p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-red-50 text-red-700">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-display text-[20px] font-bold text-[#17233D]">
              Administrator Access Required
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#718096]">
              Signed in as <span className="font-semibold text-[#17233D]">{firebaseUser.email}</span>.
              This account does not hold moderation privileges for GharSetu Odisha.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/owner/dashboard"
                className="btn-gradient-primary rounded-[12px] px-4 py-2 text-[13px] font-semibold text-white"
              >
                Go to Owner Dashboard
              </Link>
              <button
                type="button"
                onClick={() => signOutUser()}
                className="rounded-[12px] border border-[#17233D]/15 bg-white px-4 py-2 text-[13px] font-medium text-[#17233D] hover:bg-[#F7F8FE]"
              >
                Switch Account
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F1F2FC] min-h-screen">
      {/* Deep Navy Operations Header */}
      <div className="banner-coastal-navy relative overflow-hidden border-b border-white/10 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]"
        />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#16B8A6]">
                GharSetu Odisha Internal Operations
              </p>
              <h1 className="mt-1 font-display text-[26px] font-extrabold text-white sm:text-[30px]">
                Moderation &amp; Coverage Console
              </h1>
              <p className="mt-1 text-[13px] text-slate-300">
                Signed in as {firebaseUser.email} &middot; Platform listing data only
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => loadConsoleData()}
                disabled={dataLoading}
                className="inline-flex items-center gap-2 rounded-[12px] border border-white/20 bg-white/10 px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-white/20 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
                Refresh Data
              </button>
              <Link
                to="/odisha-rentals"
                className="btn-cta-orange inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2 text-[12px] font-semibold text-white"
              >
                View Live Marketplace
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {toast && (
          <div className="mb-4 flex items-center justify-between rounded-[14px] border border-[#16B8A6]/30 bg-[#16B8A6]/10 px-4 py-3 text-[13px] text-[#0F9687]">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 text-[#0F9687]" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center justify-between rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-900">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-700 shrink-0" />
              {error}
            </span>
            <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Real Database Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="surface-architectural rounded-[16px] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#718096]">Total Listings</p>
            <p className="mt-1 font-mono text-[22px] font-extrabold tabular-nums text-[#17233D]">
              {metrics.totalProperties}
            </p>
            <p className="mt-0.5 text-[11px] text-[#718096] tabular-nums">
              {metrics.publishedCount} live &middot; {metrics.rentedCount} rented
            </p>
          </div>
          <div className="surface-architectural rounded-[16px] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#718096]">Pending Review</p>
            <p className="mt-1 font-mono text-[22px] font-extrabold tabular-nums text-[#C26216]">
              {metrics.pendingReviewCount}
            </p>
            <p className="mt-0.5 text-[11px] text-[#718096] tabular-nums">
              {metrics.duplicateFlags} duplicate flag{metrics.duplicateFlags === 1 ? '' : 's'}
            </p>
          </div>
          <div className="surface-architectural rounded-[16px] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#718096]">Owner Accounts</p>
            <p className="mt-1 font-mono text-[22px] font-extrabold tabular-nums text-[#17233D]">
              {metrics.totalOwners}
            </p>
            <p className="mt-0.5 text-[11px] text-[#718096]">Registered owners</p>
          </div>
          <div className="surface-architectural rounded-[16px] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#718096]">Pending ID Checks</p>
            <p className="mt-1 font-mono text-[22px] font-extrabold tabular-nums text-[#4169F5]">
              {metrics.pendingVerifications}
            </p>
            <p className="mt-0.5 text-[11px] text-[#718096] tabular-nums">
              {verifications.length} total requests
            </p>
          </div>
          <div className="surface-architectural rounded-[16px] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#718096]">Open Reports</p>
            <p className="mt-1 font-mono text-[22px] font-extrabold tabular-nums text-red-700">
              {metrics.openReports}
            </p>
            <p className="mt-0.5 text-[11px] text-[#718096] tabular-nums">
              {metrics.totalEnquiries} total enquiries
            </p>
          </div>
          <div className="surface-architectural rounded-[16px] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#718096]">District Coverage</p>
            <p className="mt-1 font-mono text-[22px] font-extrabold tabular-nums text-[#0F9687]">
              {metrics.districtsWithListings}/30
            </p>
            <p className="mt-0.5 text-[11px] text-[#718096]">Districts with listings</p>
          </div>
        </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex items-center gap-1 overflow-x-auto border-b border-[#17233D]/10">
        {(
          [
            { id: 'moderation', label: 'Listings Moderation', icon: Building2, badge: metrics.pendingReviewCount },
            { id: 'verifications', label: 'Owner Verifications', icon: FileCheck2, badge: metrics.pendingVerifications },
            { id: 'reports', label: 'Reports', icon: Flag, badge: metrics.openReports },
            { id: 'coverage', label: 'Coverage & Analytics', icon: BarChart3 },
            { id: 'geography', label: 'Odisha Geography', icon: Globe2 },
            { id: 'settings', label: 'Platform Settings', icon: Settings },
            { id: 'audit', label: 'Audit Logs', icon: FileText },
          ] as Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }>
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-[13px] font-semibold transition-colors ${
                active
                  ? 'border-[#4169F5] text-[#4169F5]'
                  : 'border-transparent text-[#718096] hover:text-[#17233D]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="rounded-md bg-[#4169F5]/10 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#4169F5]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LISTINGS MODERATION */}
      {tab === 'moderation' && (
        <div className="mt-6 space-y-4">
          <div className="surface-architectural flex flex-col gap-3 rounded-[16px] p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
              <input
                type="text"
                value={propQuery}
                onChange={(e) => setPropQuery(e.target.value)}
                placeholder="Search by Property ID (OD-RNT-...), title, owner, district, locality..."
                className="w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] pl-9 pr-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={propDistrictFilter}
              onChange={(e) => setPropDistrictFilter(e.target.value)}
              className="rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
            >
              <option value="">All 30 Districts</option>
              {ODISHA_DISTRICTS.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
            <select
              value={propStatusFilter}
              onChange={(e) => setPropStatusFilter(e.target.value)}
              className="rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="pending_review">Pending Review</option>
              <option value="published">Published</option>
              <option value="rented">Rented</option>
              <option value="paused">Paused / Suspended</option>
              <option value="flagged">Flagged Duplicate</option>
              <option value="draft">Draft</option>
              <option value="rejected">Rejected</option>
              <option value="removed">Removed</option>
            </select>
          </div>

          {filteredProperties.length === 0 ? (
            <div className="surface-architectural rounded-[18px] p-12 text-center">
              <Building2 className="mx-auto h-9 w-9 text-[#718096]/50" />
              <h2 className="mt-3 text-[16px] font-semibold text-[#17233D]">
                No matching listings found
              </h2>
              <p className="mt-1 text-[13px] text-[#718096]">
                When owners submit listings across Odisha, they will appear here for review and
                moderation.
              </p>
            </div>
          ) : (
            <div className="surface-architectural overflow-x-auto rounded-[18px]">
              <table className="min-w-full divide-y divide-[#17233D]/10 text-left text-[13px]">
                <thead className="bg-[#F7F8FE] text-[11px] font-bold uppercase tracking-wider text-[#718096]">
                  <tr>
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Rent / Month</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#17233D]/10 bg-white">
                  {filteredProperties.map((prop) => (
                    <tr key={prop.id} className="hover:bg-[#F7F8FE]/80">
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-mono text-[11px] text-[#718096]">{prop.propertyCode}</div>
                        <div className="mt-0.5 font-semibold text-[#17233D] line-clamp-1">
                          {prop.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#718096]">
                          {prop.propertyType} &middot; {prop.photoCount || 0} photos
                          {prop.propertyVerified && (
                            <span className="ml-2 font-semibold text-[#0F9687]">
                              &bull; Property Verified
                            </span>
                          )}
                          {prop.flaggedDuplicate && (
                            <span className="ml-2 font-semibold text-[#C26216]">
                              &bull; Possible Duplicate
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-[12px] text-[#718096]">
                        <div className="font-semibold text-[#17233D]">{prop.districtName}</div>
                        <div>{prop.blockName || prop.ulbName || '—'}</div>
                        <div>{prop.locality}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-[12px]">
                        <div className="font-semibold text-[#17233D]">{prop.ownerName}</div>
                        <div className="text-[#718096]">{prop.ownerType || 'Owner'}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono text-[13px] font-bold tabular-nums text-[#17233D]">
                        {formatINR(prop.monthlyRent)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className="inline-block rounded-md border border-[#17233D]/10 bg-[#F7F8FE] px-2 py-0.5 text-[11px] font-semibold text-[#17233D]">
                          {prop.status}
                        </span>
                        <div className="mt-1 text-[11px] text-[#718096]">{prop.availabilityStatus}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-wrap gap-1.5">
                          <Link
                            to={`/property/${prop.slug}`}
                            className="rounded-[8px] border border-[#17233D]/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#17233D] hover:bg-[#F7F8FE]"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setModTarget(prop);
                              setModAction('approve');
                              setModNote(prop.moderationNote || '');
                            }}
                            className="btn-gradient-primary rounded-[8px] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Moderate
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: OWNER VERIFICATIONS */}
      {tab === 'verifications' && (
        <div className="mt-6 space-y-4">
          {verifications.length === 0 ? (
            <div className="surface-architectural rounded-[18px] p-12 text-center">
              <FileCheck2 className="mx-auto h-9 w-9 text-[#718096]/50" />
              <h2 className="mt-3 text-[16px] font-semibold text-[#17233D]">
                No owner verification requests yet
              </h2>
              <p className="mt-1 text-[13px] text-[#718096]">
                When owners upload ID or ownership documents for review, their submissions appear
                here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {verifications.map((ver) => (
                <div
                  key={ver.id}
                  className="surface-architectural rounded-[16px] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-[15px] font-bold text-[#17233D]">{ver.ownerName}</h3>
                        <p className="text-[12px] text-[#718096]">
                          {ver.idType}
                          {ver.idLastFour ? ` (ending ••••${ver.idLastFour})` : ''} &middot;{' '}
                          Submitted {formatTimestamp(ver.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase ${
                          ver.status === 'approved'
                            ? 'border-[#16B8A6]/30 bg-[#16B8A6]/10 text-[#0F9687]'
                            : ver.status === 'rejected'
                            ? 'border-red-200 bg-red-50 text-red-800'
                            : 'border-[#F28A35]/30 bg-[#F28A35]/10 text-[#C26216]'
                        }`}
                      >
                        {ver.status}
                      </span>
                    </div>
                    {ver.note && (
                      <p className="mt-3 rounded-[10px] bg-[#F7F8FE] p-3 text-[12px] text-[#17233D]">
                        Owner note: {ver.note}
                      </p>
                    )}
                    {ver.adminNote && (
                      <p className="mt-2 text-[12px] text-[#718096]">Moderator note: {ver.adminNote}</p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#17233D]/10 pt-3">
                    <span className="font-mono text-[11px] text-[#718096]">UID: {ver.ownerUid.slice(0, 12)}...</span>
                    <button
                      type="button"
                      onClick={() => {
                        setVerTarget(ver);
                        setVerDecision('approved');
                        setVerNote(ver.adminNote || '');
                        loadVerificationDocPreview(ver.documentUrl);
                      }}
                      className="btn-gradient-primary rounded-[10px] px-3 py-1.5 text-[12px] font-semibold text-white"
                    >
                      Inspect &amp; Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: REPORTS */}
      {tab === 'reports' && (
        <div className="mt-6 space-y-4">
          <div className="surface-architectural flex items-center justify-between rounded-[16px] p-4">
            <span className="text-[13px] font-semibold text-[#17233D]">
              Visitor Listing Reports (<span className="font-mono tabular-nums">{filteredReports.length}</span>)
            </span>
            <select
              value={reportStatusFilter}
              onChange={(e) => setReportStatusFilter(e.target.value)}
              className="rounded-[10px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-1.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
            >
              <option value="all">All Reports</option>
              <option value="open">Open</option>
              <option value="reviewing">Reviewing</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>

          {filteredReports.length === 0 ? (
            <div className="surface-architectural rounded-[18px] p-12 text-center">
              <Flag className="mx-auto h-9 w-9 text-[#718096]/50" />
              <h2 className="mt-3 text-[16px] font-semibold text-[#17233D]">
                No reports in this queue
              </h2>
              <p className="mt-1 text-[13px] text-[#718096]">
                Visitor reports submitted from property detail pages appear here with district and
                reason context.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => (
                <div
                  key={rep.id}
                  className="surface-architectural rounded-[16px] p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="font-mono text-[#718096]">{rep.propertyCode}</span>
                      <span className="font-semibold text-red-700">{rep.reason}</span>
                      <span className="rounded-md border border-[#17233D]/10 bg-[#F7F8FE] px-2 py-0.5 font-semibold text-[#17233D]">
                        {rep.status}
                      </span>
                    </div>
                    <h3 className="mt-1 text-[15px] font-bold text-[#17233D]">{rep.propertyTitle}</h3>
                    {rep.explanation && (
                      <p className="mt-1 text-[13px] text-[#718096]">{rep.explanation}</p>
                    )}
                    <p className="mt-1 text-[11px] font-mono text-[#718096]">
                      Reported {formatTimestamp(rep.createdAt)}
                      {rep.districtSlug ? ` · District: ${rep.districtSlug}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/property/${rep.propertyId}`}
                      className="rounded-[10px] border border-[#17233D]/15 bg-white px-3 py-1.5 text-[12px] font-semibold text-[#17233D] hover:bg-[#F7F8FE]"
                    >
                      Inspect Listing
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setRepTarget(rep);
                        setRepStatus(rep.status === 'open' ? 'resolved' : rep.status);
                        setRepNote(rep.resolutionNote || '');
                      }}
                      className="btn-gradient-primary rounded-[10px] px-3 py-1.5 text-[12px] font-semibold text-white"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: COVERAGE & ANALYTICS */}
      {tab === 'coverage' && (
        <div className="mt-6 space-y-6">
          <div className="surface-architectural rounded-[18px] p-5 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-[17px] font-bold text-[#17233D]">
                  Odisha 30-District Supply &amp; Enquiry Coverage
                </h2>
                <p className="text-[12px] text-[#718096]">
                  Live database counts across all 30 districts and 314 blocks (Platform listing data)
                </p>
              </div>
              <span className="font-mono text-[12px] font-semibold text-[#4169F5] tabular-nums">
                {metrics.districtsWithListings} / 30 Districts Active
              </span>
            </div>

            <div className="mt-4 overflow-x-auto rounded-[12px] border border-[#17233D]/10">
              <table className="min-w-full divide-y divide-[#17233D]/10 text-left text-[12px]">
                <thead className="bg-[#F7F8FE] font-bold uppercase tracking-wider text-[#718096] text-[11px]">
                  <tr>
                    <th className="px-3 py-2.5">District</th>
                    <th className="px-3 py-2.5">Region</th>
                    <th className="px-3 py-2.5">Official Blocks</th>
                    <th className="px-3 py-2.5">Blocks Covered</th>
                    <th className="px-3 py-2.5">Published</th>
                    <th className="px-3 py-2.5">Rented</th>
                    <th className="px-3 py-2.5">Enquiries</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#17233D]/10 bg-white">
                  {metrics.districtCoverage.map((row) => (
                    <tr key={row.district.slug} className="hover:bg-[#F7F8FE]">
                      <td className="px-3 py-2 font-semibold text-[#17233D]">
                        <Link to={`/odisha/${row.district.slug}`} className="hover:text-[#4169F5]">
                          {row.district.name}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-[#718096]">{row.district.region}</td>
                      <td className="px-3 py-2 font-mono tabular-nums text-[#718096]">
                        {row.district.blocks.length}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-[#17233D]">
                        {row.blocksRepresented}
                      </td>
                      <td className="px-3 py-2 font-mono font-bold tabular-nums text-[#0F9687]">
                        {row.published}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-[#17233D]">
                        {row.rented}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-[#17233D]">
                        {row.enquiries}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="surface-architectural rounded-[18px] p-5 sm:p-6">
            <h2 className="font-display text-[17px] font-bold text-[#17233D]">
              Property Type Distribution
            </h2>
            {metrics.typeBreakdown.length === 0 ? (
              <p className="mt-2 text-[13px] text-[#718096]">
                No listings recorded yet. Breakdown appears automatically as properties are added.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {metrics.typeBreakdown.map(([type, count]) => (
                  <div
                    key={type}
                    className="flex items-center justify-between rounded-[12px] border border-[#17233D]/10 bg-[#F7F8FE] px-3.5 py-2.5"
                  >
                    <span className="text-[13px] font-semibold text-[#17233D]">{type}</span>
                    <span className="font-mono text-[14px] font-bold tabular-nums text-[#4169F5]">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ODISHA GEOGRAPHY GOVERNANCE */}
      {tab === 'geography' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="surface-architectural rounded-[18px] p-5 sm:p-6">
              <h2 className="font-display text-[17px] font-bold text-[#17233D]">
                Add Locality / Town / Landmark
              </h2>
              <p className="mt-1 text-[12px] text-[#718096]">
                Base registry: {ODISHA_GEOGRAPHY_METADATA.totalDistricts} districts,{' '}
                {ODISHA_GEOGRAPHY_METADATA.totalSubdivisions} subdivisions,{' '}
                {ODISHA_GEOGRAPHY_METADATA.totalBlocks} blocks. Source:{' '}
                {ODISHA_GEOGRAPHY_METADATA.sourceName} ({ODISHA_GEOGRAPHY_METADATA.sourceDate}).
              </p>

              <form onSubmit={handleAddCustomGeo} className="mt-4 space-y-3">
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">District</label>
                  <select
                    value={geoDistrict}
                    onChange={(e) => {
                      setGeoDistrict(e.target.value);
                      setGeoBlock('');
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
                  <label className="block text-[12px] font-semibold text-[#17233D]">
                    Block / Subdivision (Optional)
                  </label>
                  <select
                    value={geoBlock}
                    onChange={(e) => setGeoBlock(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  >
                    <option value="">All / Urban Headquarter</option>
                    {selectedGeoDistrictObj?.blocks.map((b) => (
                      <option key={b.slug} value={b.slug}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#17233D]">
                      Locality / Town Name
                    </label>
                    <input
                      type="text"
                      required
                      value={geoLocality}
                      onChange={(e) => setGeoLocality(e.target.value)}
                      placeholder="e.g., Patia, Khandagiri"
                      className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#17233D]">Area Type</label>
                    <select
                      value={geoAreaType}
                      onChange={(e) => setGeoAreaType(e.target.value)}
                      className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                    >
                      <option value="Urban Locality">Urban Locality</option>
                      <option value="Town / NAC">Town / NAC</option>
                      <option value="Industrial Area">Industrial Area</option>
                      <option value="Institutional Hub">Institutional Hub</option>
                      <option value="Gram Panchayat / Village">Gram Panchayat / Village</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-semibold text-[#17233D]">PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={geoPincode}
                      onChange={(e) => setGeoPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="751024"
                      className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#17233D]">Source Date</label>
                    <input
                      type="date"
                      value={geoSourceDate}
                      onChange={(e) => setGeoSourceDate(e.target.value)}
                      className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">
                    Landmarks (comma separated)
                  </label>
                  <input
                    type="text"
                    value={geoLandmarks}
                    onChange={(e) => setGeoLandmarks(e.target.value)}
                    placeholder="KIIT Square, Railway Station"
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">
                    Source Reference
                  </label>
                  <input
                    type="text"
                    value={geoSourceName}
                    onChange={(e) => setGeoSourceName(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyAction}
                  className="btn-gradient-primary inline-flex w-full items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  Save Custom Locality
                </button>
              </form>
            </div>

            <div className="surface-architectural rounded-[18px] p-5 sm:p-6">
              <h3 className="font-display text-[15px] font-bold text-[#17233D]">
                Bulk CSV / JSON Locality Import
              </h3>
              <p className="mt-1 text-[12px] text-[#718096]">
                Paste CSV rows (<code>districtSlug,blockSlug,localityName,areaType,pincode</code>) or a
                JSON array to add localities in bulk.
              </p>
              <textarea
                rows={4}
                value={bulkImportText}
                onChange={(e) => setBulkImportText(e.target.value)}
                placeholder="khordha,bhubaneswar,Patia,Urban Locality,751024"
                className="mt-3 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] p-2.5 font-mono text-[12px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleBulkGeoImport}
                disabled={bulkImporting || !bulkImportText.trim()}
                className="mt-2.5 inline-flex items-center gap-2 rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2 text-[12px] font-semibold text-[#17233D] hover:bg-[#F1F2FC] disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5 text-[#4169F5]" />
                {bulkImporting ? 'Importing...' : 'Import Geography Records'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="surface-architectural rounded-[18px] p-5 sm:p-6">
              <h2 className="font-display text-[17px] font-bold text-[#17233D]">
                Custom Localities &amp; Landmarks (<span className="font-mono tabular-nums">{customGeo.length}</span>)
              </h2>
              {customGeo.length === 0 ? (
                <div className="py-12 text-center">
                  <MapPin className="mx-auto h-8 w-8 text-[#718096]/50" />
                  <p className="mt-2 text-[13px] text-[#718096]">
                    No custom localities added yet. Owners can still enter any locality name
                    directly inside any of the 30 districts and 314 blocks.
                  </p>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-[#17233D]/10">
                  {customGeo.map((item) => (
                    <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[14px] font-semibold text-[#17233D]">
                          {item.localityName}{' '}
                          <span className="font-normal text-[#718096]">({item.areaType})</span>
                        </div>
                        <div className="text-[12px] text-[#718096]">
                          District: <span className="font-semibold text-[#17233D]">{item.districtSlug}</span>
                          {item.blockSlug ? ` · Block: ${item.blockSlug}` : ''}
                          {item.pincode ? ` · PIN ${item.pincode}` : ''}
                        </div>
                        {item.sourceName && (
                          <div className="mt-0.5 text-[11px] text-[#718096]">
                            Source: {item.sourceName}
                            {item.sourceDate ? ` (${item.sourceDate})` : ''}
                          </div>
                        )}
                      </div>
                      <span className="rounded-md border border-[#17233D]/10 bg-[#F7F8FE] px-2 py-0.5 text-[11px] font-semibold text-[#17233D]">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: PLATFORM SETTINGS */}
      {tab === 'settings' && (
        <div className="mt-6 max-w-2xl surface-architectural rounded-[18px] p-6">
          <h2 className="font-display text-[17px] font-bold text-[#17233D]">Marketplace Limits &amp; Rules</h2>
          <p className="mt-1 text-[12px] text-[#718096]">
            Stored in Firestore and applied across owner listing workflows and public configuration.
          </p>

          <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Max Active Listings per Owner
                </label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={settings.maxActiveListings}
                  onChange={(e) =>
                    setSettings({ ...settings, maxActiveListings: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Max Photos per Property
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={settings.maxPhotosPerProperty}
                  onChange={(e) =>
                    setSettings({ ...settings, maxPhotosPerProperty: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Max Image Upload Size (MB)
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={settings.maxImageSizeMb}
                  onChange={(e) =>
                    setSettings({ ...settings, maxImageSizeMb: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Listing Expiry Duration (Days)
                </label>
                <input
                  type="number"
                  min={7}
                  max={365}
                  value={settings.listingExpiryDays}
                  onChange={(e) =>
                    setSettings({ ...settings, listingExpiryDays: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Support Email (Optional)
                </label>
                <input
                  type="email"
                  value={settings.supportEmail || ''}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  placeholder="support@example.org"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#17233D]">
                  Support Phone (Optional)
                </label>
                <input
                  type="text"
                  value={settings.supportPhone || ''}
                  onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                  placeholder="Leave blank if unconfigured"
                  className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3 py-2 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireAdminApproval}
                onChange={(e) =>
                  setSettings({ ...settings, requireAdminApproval: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded accent-[#4169F5]"
              />
              <span className="text-[12px] text-[#718096]">
                <strong className="block text-[#17233D]">Require Admin Approval Before Publish</strong>
                When enabled, newly submitted owner listings enter Pending Review instead of going
                live immediately.
              </span>
            </label>

            <button
              type="submit"
              disabled={busyAction}
              className="btn-gradient-primary rounded-[12px] px-5 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
            >
              {busyAction ? 'Saving...' : 'Save Platform Settings'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 7: AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="surface-architectural mt-6 overflow-hidden rounded-[18px]">
          {auditLogs.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="mx-auto h-8 w-8 text-[#718096]/50" />
              <p className="mt-2 text-[13px] text-[#718096]">No moderation audit logs recorded yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#17233D]/10 text-left text-[12px]">
                <thead className="bg-[#F7F8FE] text-[11px] font-bold uppercase tracking-wider text-[#718096]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Moderator</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Target</th>
                    <th className="px-4 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#17233D]/8">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="transition-colors hover:bg-[#F7F8FE]">
                      <td className="px-4 py-2.5 text-[#718096] whitespace-nowrap">
                        {formatTimestamp(log.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#17233D]">{log.actorEmail}</td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-[#4169F5]">
                        {log.action}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#718096]">
                        {log.targetType}:{log.targetId.slice(0, 14)}
                      </td>
                      <td className="px-4 py-2.5 text-[#17233D]">{log.details || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* MODERATION MODAL */}
      {modTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[18px] border border-[#17233D]/12 bg-white shadow-2xl">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]" />
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-[11px] font-semibold text-[#4169F5]">
                    {modTarget.propertyCode}
                  </p>
                  <h3 className="font-display text-[17px] font-bold text-[#17233D]">
                    Moderate Listing
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModTarget(null)}
                  className="rounded-[10px] p-1.5 text-[#718096] transition-colors hover:bg-[#F7F8FE] hover:text-[#17233D]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-1 text-[12px] text-[#718096] line-clamp-2">{modTarget.title}</p>

              <form onSubmit={handleModerateSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Action</label>
                  <select
                    value={modAction}
                    onChange={(e) => setModAction(e.target.value as typeof modAction)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  >
                    <option value="approve">Approve &amp; Publish</option>
                    <option value="verify_property">Mark Property Verified</option>
                    <option value="request_changes">Request Changes (Move to Draft)</option>
                    <option value="suspend">Suspend / Pause Listing</option>
                    <option value="reject">Reject Listing</option>
                    <option value="remove">Remove Listing</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">
                    Moderator Note (Sent to Owner &amp; Audit Log)
                  </label>
                  <textarea
                    rows={3}
                    value={modNote}
                    onChange={(e) => setModNote(e.target.value)}
                    placeholder="Provide reason or requested changes..."
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] p-3 text-[13px] text-[#17233D] placeholder:text-[#718096] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setModTarget(null)}
                    className="rounded-[12px] border border-[#17233D]/15 bg-white px-4 py-2 text-[12px] font-semibold text-[#17233D] transition-colors hover:bg-[#F7F8FE]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="btn-gradient-primary rounded-[12px] px-4 py-2 text-[12px] font-semibold text-white disabled:opacity-50"
                  >
                    {busyAction ? 'Applying...' : 'Confirm Action'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* VERIFICATION REVIEW MODAL */}
      {verTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg overflow-hidden rounded-[18px] border border-[#17233D]/12 bg-white shadow-2xl max-h-[90vh] flex flex-col">
            <div className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]" />
            <div className="overflow-y-auto p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-[17px] font-bold text-[#17233D]">
                    Review Verification: {verTarget.ownerName}
                  </h3>
                  <p className="text-[12px] text-[#718096]">
                    {verTarget.idType} {verTarget.idLastFour ? `••••${verTarget.idLastFour}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setVerTarget(null)}
                  className="rounded-[10px] p-1.5 text-[#718096] transition-colors hover:bg-[#F7F8FE] hover:text-[#17233D]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-3">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#718096]">
                  Submitted Document
                </p>
                {docPreviewLoading ? (
                  <p className="py-8 text-center text-[12px] text-[#718096]">
                    Loading authenticated document preview...
                  </p>
                ) : docPreviewUrl ? (
                  <img
                    src={docPreviewUrl}
                    alt="Submitted verification document"
                    className="max-h-64 w-full rounded-[10px] bg-white object-contain"
                  />
                ) : (
                  <p className="py-6 text-center text-[12px] text-[#718096]">
                    {docPreviewError || 'No document image attached.'}
                  </p>
                )}
              </div>

              <form onSubmit={handleVerificationSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Decision</label>
                  <select
                    value={verDecision}
                    onChange={(e) => setVerDecision(e.target.value as typeof verDecision)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  >
                    <option value="approved">Approve Identity Verified Badge</option>
                    <option value="needs_changes">Request Clearer Document</option>
                    <option value="rejected">Reject Verification</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Admin Note</label>
                  <textarea
                    rows={2}
                    value={verNote}
                    onChange={(e) => setVerNote(e.target.value)}
                    placeholder="Optional feedback for owner..."
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] p-3 text-[13px] text-[#17233D] placeholder:text-[#718096] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setVerTarget(null)}
                    className="rounded-[12px] border border-[#17233D]/15 bg-white px-4 py-2 text-[12px] font-semibold text-[#17233D] transition-colors hover:bg-[#F7F8FE]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="btn-gradient-primary rounded-[12px] px-4 py-2 text-[12px] font-semibold text-white disabled:opacity-50"
                  >
                    {busyAction ? 'Saving...' : 'Submit Decision'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* REPORT RESOLUTION MODAL */}
      {repTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B35]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[18px] border border-[#17233D]/12 bg-white shadow-2xl">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]" />
            <div className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-mono text-[11px] font-semibold text-[#4169F5]">
                    {repTarget.propertyCode}
                  </p>
                  <h3 className="font-display text-[17px] font-bold text-[#17233D]">
                    Resolve Listing Report
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRepTarget(null)}
                  className="rounded-[10px] p-1.5 text-[#718096] transition-colors hover:bg-[#F7F8FE] hover:text-[#17233D]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-1 text-[12px] font-semibold text-red-700">
                Reason: {repTarget.reason}
              </p>

              <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">Status</label>
                  <select
                    value={repStatus}
                    onChange={(e) => setRepStatus(e.target.value as ReportItem['status'])}
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] px-3.5 py-2.5 text-[13px] text-[#17233D] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  >
                    <option value="reviewing">Under Review</option>
                    <option value="resolved">Resolved (Action Taken)</option>
                    <option value="dismissed">Dismissed (No Issue Found)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#17233D]">
                    Resolution Note
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={repNote}
                    onChange={(e) => setRepNote(e.target.value)}
                    placeholder="Document findings and outcome..."
                    className="mt-1.5 w-full rounded-[12px] border border-[#17233D]/15 bg-[#F7F8FE] p-3 text-[13px] text-[#17233D] placeholder:text-[#718096] focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setRepTarget(null)}
                    className="rounded-[12px] border border-[#17233D]/15 bg-white px-4 py-2 text-[12px] font-semibold text-[#17233D] transition-colors hover:bg-[#F7F8FE]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busyAction}
                    className="btn-gradient-primary rounded-[12px] px-4 py-2 text-[12px] font-semibold text-white disabled:opacity-50"
                  >
                    {busyAction ? 'Updating...' : 'Save Resolution'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
