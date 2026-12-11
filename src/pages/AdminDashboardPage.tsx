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
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
          Verifying session permissions...
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="surface-architectural overflow-hidden rounded-2xl">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#071E36] via-[#C89B54] to-[#EA580C]" />
          <div className="p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF2F7] text-[#0F3D6E]">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-display text-2xl font-extrabold text-[#071E36]">
              Operations &amp; Moderation Console
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Sign in with an authorized GharSetu Odisha administrator Google account to access
              moderation, identity verification, and governance controls.
            </p>
            <button
              type="button"
              onClick={() => signInWithGoogle()}
              className="mt-6 w-full rounded-xl bg-gradient-to-b from-[#0F3D6E] to-[#0A2C52] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:from-[#0C335E] hover:to-[#071E36] transition-all"
            >
              Sign In with Google
            </button>
            <Link
              to="/"
              className="mt-4 block text-center text-xs font-medium text-slate-500 hover:text-slate-700"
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
        <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-display text-xl font-bold text-slate-900">
            Administrator Access Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Signed in as <span className="font-medium text-slate-900">{firebaseUser.email}</span>.
            This account does not hold moderation privileges for GharSetu Odisha.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/owner/dashboard"
              className="rounded-lg bg-[#0F3D6E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B2E54]"
            >
              Go to Owner Dashboard
            </Link>
            <button
              type="button"
              onClick={() => signOutUser()}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Coastal Navy Operations Header */}
      <div className="banner-coastal-navy relative overflow-hidden border-b border-[#143B64] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#0D9488] via-[#C89B54] to-[#EA580C]"
        />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#D4A85F]">
                GharSetu Odisha Internal Operations
              </p>
              <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
                Moderation &amp; Coverage Console
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Signed in as {firebaseUser.email} &middot; Platform listing data only
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => loadConsoleData()}
                disabled={dataLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
                Refresh Data
              </button>
              <Link
                to="/odisha-rentals"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#F06418] to-[#EA580C] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-[#EA580C] hover:to-[#C2410C]"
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
          <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              {toast}
            </span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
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
          <div className="surface-architectural rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Total Listings</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#071E36]">
              {metrics.totalProperties}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {metrics.publishedCount} live &middot; {metrics.rentedCount} rented
            </p>
          </div>
          <div className="surface-architectural rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Pending Review</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-amber-700">
              {metrics.pendingReviewCount}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {metrics.duplicateFlags} duplicate flag{metrics.duplicateFlags === 1 ? '' : 's'}
            </p>
          </div>
          <div className="surface-architectural rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Owner Accounts</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#071E36]">
              {metrics.totalOwners}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Registered owners</p>
          </div>
          <div className="surface-architectural rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Pending ID Checks</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#0F3D6E]">
              {metrics.pendingVerifications}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {verifications.length} total requests
            </p>
          </div>
          <div className="surface-architectural rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">Open Reports</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-red-700">
              {metrics.openReports}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {metrics.totalEnquiries} total enquiries
            </p>
          </div>
          <div className="surface-architectural rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500">District Coverage</p>
            <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#071E36]">
              {metrics.districtsWithListings}/30
            </p>
            <p className="mt-0.5 text-xs text-slate-500">Districts with listings</p>
          </div>
        </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex items-center gap-1 overflow-x-auto border-b border-slate-200">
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
              className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                active
                  ? 'border-[#0F3D6E] text-[#0F3D6E]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-slate-800">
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
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={propQuery}
                onChange={(e) => setPropQuery(e.target.value)}
                placeholder="Search by Property ID (OD-RNT-...), title, owner, district, locality..."
                className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-[#0F3D6E] focus:outline-none"
              />
            </div>
            <select
              value={propDistrictFilter}
              onChange={(e) => setPropDistrictFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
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
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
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
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
              <Building2 className="mx-auto h-9 w-9 text-slate-300" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                No matching listings found
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                When owners submit listings across Odisha, they will appear here for review and
                moderation.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Rent / Month</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredProperties.map((prop) => (
                    <tr key={prop.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-mono text-xs text-slate-500">{prop.propertyCode}</div>
                        <div className="mt-0.5 font-semibold text-slate-900 line-clamp-1">
                          {prop.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {prop.propertyType} &middot; {prop.photoCount || 0} photos
                          {prop.propertyVerified && (
                            <span className="ml-2 font-medium text-emerald-700">
                              &bull; Property Verified
                            </span>
                          )}
                          {prop.flaggedDuplicate && (
                            <span className="ml-2 font-medium text-amber-700">
                              &bull; Possible Duplicate
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-slate-700">
                        <div className="font-medium text-slate-900">{prop.districtName}</div>
                        <div>{prop.blockName || prop.ulbName || '—'}</div>
                        <div className="text-slate-500">{prop.locality}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs">
                        <div className="font-medium text-slate-900">{prop.ownerName}</div>
                        <div className="text-slate-500">{prop.ownerType || 'Owner'}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono text-sm font-semibold tabular-nums text-slate-900">
                        {formatINR(prop.monthlyRent)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className="inline-block rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-800">
                          {prop.status}
                        </span>
                        <div className="mt-1 text-xs text-slate-500">{prop.availabilityStatus}</div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex flex-wrap gap-1.5">
                          <Link
                            to={`/property/${prop.slug}`}
                            className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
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
                            className="rounded bg-[#0F3D6E] px-2 py-1 text-xs font-medium text-white hover:bg-[#0B2E54]"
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
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
              <FileCheck2 className="mx-auto h-9 w-9 text-slate-300" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                No owner verification requests yet
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                When owners upload ID or ownership documents for review, their submissions appear
                here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {verifications.map((ver) => (
                <div
                  key={ver.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">{ver.ownerName}</h3>
                        <p className="text-xs text-slate-500">
                          {ver.idType}
                          {ver.idLastFour ? ` (ending ••••${ver.idLastFour})` : ''} &middot;{' '}
                          Submitted {formatTimestamp(ver.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-semibold ${
                          ver.status === 'approved'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : ver.status === 'rejected'
                            ? 'border-red-200 bg-red-50 text-red-800'
                            : 'border-amber-200 bg-amber-50 text-amber-800'
                        }`}
                      >
                        {ver.status}
                      </span>
                    </div>
                    {ver.note && (
                      <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                        Owner note: {ver.note}
                      </p>
                    )}
                    {ver.adminNote && (
                      <p className="mt-2 text-xs text-slate-500">Moderator note: {ver.adminNote}</p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="font-mono text-xs text-slate-400">UID: {ver.ownerUid.slice(0, 12)}...</span>
                    <button
                      type="button"
                      onClick={() => {
                        setVerTarget(ver);
                        setVerDecision('approved');
                        setVerNote(ver.adminNote || '');
                        loadVerificationDocPreview(ver.documentUrl);
                      }}
                      className="rounded-lg bg-[#0F3D6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B2E54]"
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
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
            <span className="text-sm font-medium text-slate-700">
              Visitor Listing Reports ({filteredReports.length})
            </span>
            <select
              value={reportStatusFilter}
              onChange={(e) => setReportStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700"
            >
              <option value="all">All Reports</option>
              <option value="open">Open</option>
              <option value="reviewing">Reviewing</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>

          {filteredReports.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
              <Flag className="mx-auto h-9 w-9 text-slate-300" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                No reports in this queue
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Visitor reports submitted from property detail pages appear here with district and
                reason context.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-slate-500">{rep.propertyCode}</span>
                      <span className="font-semibold text-red-700">{rep.reason}</span>
                      <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
                        {rep.status}
                      </span>
                    </div>
                    <h3 className="mt-1 font-semibold text-slate-900">{rep.propertyTitle}</h3>
                    {rep.explanation && (
                      <p className="mt-1 text-sm text-slate-600">{rep.explanation}</p>
                    )}
                    <p className="mt-1 text-xs text-slate-400">
                      Reported {formatTimestamp(rep.createdAt)}
                      {rep.districtSlug ? ` · District: ${rep.districtSlug}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={`/property/${rep.propertyId}`}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
                      className="rounded-lg bg-[#0F3D6E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B2E54]"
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
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Odisha 30-District Supply &amp; Enquiry Coverage
                </h2>
                <p className="text-xs text-slate-500">
                  Live database counts across all 30 districts and 314 blocks (Platform listing data)
                </p>
              </div>
              <span className="font-mono text-xs text-slate-600 tabular-nums">
                {metrics.districtsWithListings} / 30 Districts Active
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-600">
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
                <tbody className="divide-y divide-slate-200">
                  {metrics.districtCoverage.map((row) => (
                    <tr key={row.district.slug} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-medium text-slate-900">
                        <Link to={`/odisha/${row.district.slug}`} className="hover:text-[#0F3D6E]">
                          {row.district.name}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-slate-600">{row.district.region}</td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-600">
                        {row.district.blocks.length}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-800">
                        {row.blocksRepresented}
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold tabular-nums text-emerald-700">
                        {row.published}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                        {row.rented}
                      </td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-700">
                        {row.enquiries}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">
              Property Type Distribution
            </h2>
            {metrics.typeBreakdown.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                No listings recorded yet. Breakdown appears automatically as properties are added.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {metrics.typeBreakdown.map(([type, count]) => (
                  <div
                    key={type}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5"
                  >
                    <span className="text-sm font-medium text-slate-800">{type}</span>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#0F3D6E]">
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
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">
                Add Locality / Town / Landmark
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Base registry: {ODISHA_GEOGRAPHY_METADATA.totalDistricts} districts,{' '}
                {ODISHA_GEOGRAPHY_METADATA.totalSubdivisions} subdivisions,{' '}
                {ODISHA_GEOGRAPHY_METADATA.totalBlocks} blocks. Source:{' '}
                {ODISHA_GEOGRAPHY_METADATA.sourceName} ({ODISHA_GEOGRAPHY_METADATA.sourceDate}).
              </p>

              <form onSubmit={handleAddCustomGeo} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">District</label>
                  <select
                    value={geoDistrict}
                    onChange={(e) => {
                      setGeoDistrict(e.target.value);
                      setGeoBlock('');
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {ODISHA_DISTRICTS.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Block / Subdivision (Optional)
                  </label>
                  <select
                    value={geoBlock}
                    onChange={(e) => setGeoBlock(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-slate-700">
                      Locality / Town Name
                    </label>
                    <input
                      type="text"
                      required
                      value={geoLocality}
                      onChange={(e) => setGeoLocality(e.target.value)}
                      placeholder="e.g., Patia, Khandagiri"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Area Type</label>
                    <select
                      value={geoAreaType}
                      onChange={(e) => setGeoAreaType(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
                    <label className="block text-xs font-medium text-slate-700">PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={geoPincode}
                      onChange={(e) => setGeoPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="751024"
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Source Date</label>
                    <input
                      type="date"
                      value={geoSourceDate}
                      onChange={(e) => setGeoSourceDate(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Landmarks (comma separated)
                  </label>
                  <input
                    type="text"
                    value={geoLandmarks}
                    onChange={(e) => setGeoLandmarks(e.target.value)}
                    placeholder="KIIT Square, Railway Station"
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Source Reference
                  </label>
                  <input
                    type="text"
                    value={geoSourceName}
                    onChange={(e) => setGeoSourceName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyAction}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F3D6E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2E54] disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  Save Custom Locality
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Bulk CSV / JSON Locality Import
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Paste CSV rows (<code>districtSlug,blockSlug,localityName,areaType,pincode</code>) or a
                JSON array to add localities in bulk.
              </p>
              <textarea
                rows={4}
                value={bulkImportText}
                onChange={(e) => setBulkImportText(e.target.value)}
                placeholder="khordha,bhubaneswar,Patia,Urban Locality,751024"
                className="mt-3 w-full rounded-lg border border-slate-200 p-2.5 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleBulkGeoImport}
                disabled={bulkImporting || !bulkImportText.trim()}
                className="mt-2 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {bulkImporting ? 'Importing...' : 'Import Geography Records'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-semibold text-slate-900">
                Custom Localities &amp; Landmarks ({customGeo.length})
              </h2>
              {customGeo.length === 0 ? (
                <div className="py-12 text-center">
                  <MapPin className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2 text-sm text-slate-500">
                    No custom localities added yet. Owners can still enter any locality name
                    directly inside any of the 30 districts and 314 blocks.
                  </p>
                </div>
              ) : (
                <div className="mt-4 divide-y divide-slate-200">
                  {customGeo.map((item) => (
                    <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {item.localityName}{' '}
                          <span className="font-normal text-slate-500">({item.areaType})</span>
                        </div>
                        <div className="text-xs text-slate-600">
                          District: <span className="font-medium">{item.districtSlug}</span>
                          {item.blockSlug ? ` · Block: ${item.blockSlug}` : ''}
                          {item.pincode ? ` · PIN ${item.pincode}` : ''}
                        </div>
                        {item.sourceName && (
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            Source: {item.sourceName}
                            {item.sourceDate ? ` (${item.sourceDate})` : ''}
                          </div>
                        )}
                      </div>
                      <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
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
        <div className="mt-6 max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-900">Marketplace Limits &amp; Rules</h2>
          <p className="mt-1 text-xs text-slate-500">
            Stored in Firestore and applied across owner listing workflows and public configuration.
          </p>

          <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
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
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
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
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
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
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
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
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Support Email (Optional)
                </label>
                <input
                  type="email"
                  value={settings.supportEmail || ''}
                  onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                  placeholder="support@example.org"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Support Phone (Optional)
                </label>
                <input
                  type="text"
                  value={settings.supportPhone || ''}
                  onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                  placeholder="Leave blank if unconfigured"
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireAdminApproval}
                onChange={(e) =>
                  setSettings({ ...settings, requireAdminApproval: e.target.checked })
                }
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F3D6E]"
              />
              <span className="text-xs text-slate-700">
                <strong className="block text-slate-900">Require Admin Approval Before Publish</strong>
                When enabled, newly submitted owner listings enter Pending Review instead of going
                live immediately.
              </span>
            </label>

            <button
              type="submit"
              disabled={busyAction}
              className="rounded-lg bg-[#0F3D6E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B2E54] disabled:opacity-50"
            >
              {busyAction ? 'Saving...' : 'Save Platform Settings'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 7: AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {auditLogs.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm text-slate-500">No moderation audit logs recorded yet.</p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Moderator</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatTimestamp(log.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-800">{log.actorEmail}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#0F3D6E]">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">
                      {log.targetType}:{log.targetId.slice(0, 14)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{log.details || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* MODERATION MODAL */}
      {modTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-slate-500">{modTarget.propertyCode}</p>
                <h3 className="text-lg font-bold text-slate-900">Moderate Listing</h3>
              </div>
              <button
                type="button"
                onClick={() => setModTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600 line-clamp-2">{modTarget.title}</p>

            <form onSubmit={handleModerateSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Action</label>
                <select
                  value={modAction}
                  onChange={(e) => setModAction(e.target.value as typeof modAction)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
                <label className="block text-xs font-medium text-slate-700">
                  Moderator Note (Sent to Owner &amp; Audit Log)
                </label>
                <textarea
                  rows={3}
                  value={modNote}
                  onChange={(e) => setModNote(e.target.value)}
                  placeholder="Provide reason or requested changes..."
                  className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="rounded-lg bg-[#0F3D6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2E54] disabled:opacity-50"
                >
                  {busyAction ? 'Applying...' : 'Confirm Action'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VERIFICATION REVIEW MODAL */}
      {verTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Review Verification: {verTarget.ownerName}
                </h3>
                <p className="text-xs text-slate-500">
                  {verTarget.idType} {verTarget.idLastFour ? `••••${verTarget.idLastFour}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-medium text-slate-700 mb-2">Submitted Document</p>
              {docPreviewLoading ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Loading authenticated document preview...
                </p>
              ) : docPreviewUrl ? (
                <img
                  src={docPreviewUrl}
                  alt="Submitted verification document"
                  className="max-h-64 w-full rounded-lg object-contain bg-white"
                />
              ) : (
                <p className="py-6 text-center text-xs text-slate-500">
                  {docPreviewError || 'No document image attached.'}
                </p>
              )}
            </div>

            <form onSubmit={handleVerificationSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Decision</label>
                <select
                  value={verDecision}
                  onChange={(e) => setVerDecision(e.target.value as typeof verDecision)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="approved">Approve Identity Verified Badge</option>
                  <option value="needs_changes">Request Clearer Document</option>
                  <option value="rejected">Reject Verification</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Admin Note</label>
                <textarea
                  rows={2}
                  value={verNote}
                  onChange={(e) => setVerNote(e.target.value)}
                  placeholder="Optional feedback for owner..."
                  className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setVerTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="rounded-lg bg-[#0F3D6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2E54] disabled:opacity-50"
                >
                  {busyAction ? 'Saving...' : 'Submit Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REPORT RESOLUTION MODAL */}
      {repTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-slate-500">{repTarget.propertyCode}</p>
                <h3 className="text-lg font-bold text-slate-900">Resolve Listing Report</h3>
              </div>
              <button
                type="button"
                onClick={() => setRepTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs font-medium text-red-700">Reason: {repTarget.reason}</p>

            <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Status</label>
                <select
                  value={repStatus}
                  onChange={(e) => setRepStatus(e.target.value as ReportItem['status'])}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="reviewing">Under Review</option>
                  <option value="resolved">Resolved (Action Taken)</option>
                  <option value="dismissed">Dismissed (No Issue Found)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Resolution Note</label>
                <textarea
                  rows={3}
                  required
                  value={repNote}
                  onChange={(e) => setRepNote(e.target.value)}
                  placeholder="Document findings and outcome..."
                  className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRepTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyAction}
                  className="rounded-lg bg-[#0F3D6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2E54] disabled:opacity-50"
                >
                  {busyAction ? 'Updating...' : 'Save Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
