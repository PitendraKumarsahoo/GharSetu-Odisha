import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  History,
  LogOut,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  deleteOwnerProperty,
  fetchOwnerDailyStats,
  fetchOwnerEnquiries,
  fetchOwnerNotifications,
  fetchOwnerProperties,
  fetchOwnerRentalAgreements,
  fetchOwnerTenantScreenings,
  fetchOwnerVerifications,
  fetchPropertyHistory,
  formatINR,
  formatPublishError,
  formatTimestamp,
  markNotificationRead,
  submitOwnerVerification,
  updateEnquiryStatus,
  updateOwnerPropertyStatus,
  uploadVerificationDocument,
} from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';
import {
  EnquiryItem,
  NotificationItem,
  OwnerVerification,
  PropertyDailyStat,
  PropertyHistory,
  PropertyListing,
  RentalAgreementItem,
  TenantScreeningItem,
} from '../types/marketplace';
import { OwnerLeadAnalytics } from '../components/OwnerLeadAnalytics';
import { OwnerTenantScreeningTab } from '../components/OwnerTenantScreeningTab';
import { getAvailabilityDisplay } from '../components/PropertyCard';

type DashboardTab =
  | 'properties'
  | 'analytics'
  | 'enquiries'
  | 'screening'
  | 'notifications'
  | 'verification';

export const OwnerDashboardPage: React.FC = () => {
  const { firebaseUser, profile, loading, isAdmin, signOutUser } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<DashboardTab>('properties');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [dailyStats, setDailyStats] = useState<PropertyDailyStat[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [verifications, setVerifications] = useState<OwnerVerification[]>([]);
  const [screenings, setScreenings] = useState<TenantScreeningItem[]>([]);
  const [agreements, setAgreements] = useState<RentalAgreementItem[]>([]);
  const [screeningPreselectedEnquiry, setScreeningPreselectedEnquiry] =
    useState<EnquiryItem | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mark Rented Modal
  const [rentedModalProp, setRentedModalProp] = useState<PropertyListing | null>(null);
  const [rentalStartDate, setRentalStartDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [expectedEndDate, setExpectedEndDate] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Reactivate Modal
  const [reactivateProp, setReactivateProp] = useState<PropertyListing | null>(null);
  const [reactivateRent, setReactivateRent] = useState('');

  // History Modal
  const [historyProp, setHistoryProp] = useState<PropertyListing | null>(null);
  const [historyItems, setHistoryItems] = useState<PropertyHistory[]>([]);

  // Verification submission
  const [idType, setIdType] = useState<OwnerVerification['idType']>('Aadhaar (Masked)');
  const [idLastFour, setIdLastFour] = useState('');
  const [idDocFile, setIdDocFile] = useState<File | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [verNote, setVerNote] = useState('');
  const [verSubmitting, setVerSubmitting] = useState(false);
  const [verFeedback, setVerFeedback] = useState<string | null>(null);

  useEffect(() => {
    updateSeoMeta({
      title: 'Owner Dashboard — GharSetu Odisha',
      description: 'Manage your Odisha rental properties, availability, enquiries, and verification.',
      canonicalPath: '/owner/dashboard',
    });
  }, []);

  const loadOwnerData = async (uid: string) => {
    setDataLoading(true);
    try {
      const [propsRes, enqRes, statsRes, notifRes, verRes, scrRes, agrRes] = await Promise.all([
        fetchOwnerProperties(uid),
        fetchOwnerEnquiries(uid),
        fetchOwnerDailyStats(uid).catch(() => []),
        fetchOwnerNotifications(uid).catch(() => []),
        fetchOwnerVerifications(uid).catch(() => []),
        fetchOwnerTenantScreenings(uid).catch(() => []),
        fetchOwnerRentalAgreements(uid).catch(() => []),
      ]);
      setProperties(propsRes);
      setEnquiries(enqRes);
      setDailyStats(statsRes);
      setNotifications(notifRes);
      setVerifications(verRes);
      setScreenings(scrRes);
      setAgreements(agrRes);
      setError(null);
    } catch {
      setError('Unable to load your dashboard data. Please refresh and try again.');
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (loading) return;
    if (!firebaseUser) {
      navigate('/owner/login');
      return;
    }
    if (!profile) {
      navigate('/owner/login');
      return;
    }
    loadOwnerData(firebaseUser.uid);
  }, [firebaseUser, profile, loading, navigate]);

  const metrics = useMemo(() => {
    const published = properties.filter((p) => p.status === 'published').length;
    const rented = properties.filter((p) => p.status === 'rented').length;
    const pending = properties.filter((p) => p.status === 'pending_review').length;
    const drafts = properties.filter((p) => p.status === 'draft').length;
    const totalViews = properties.reduce((acc, p) => acc + (p.viewsCount || 0), 0);
    const totalEnquiries = enquiries.length;
    const newEnquiries = enquiries.filter((e) => e.status === 'new').length;
    return { published, rented, pending, drafts, totalViews, totalEnquiries, newEnquiries };
  }, [properties, enquiries]);

  const filteredProperties = useMemo(() => {
    if (statusFilter === 'all') return properties.filter((p) => p.status !== 'archived');
    return properties.filter((p) => p.status === statusFilter);
  }, [properties, statusFilter]);

  const handleMarkRented = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rentedModalProp || !firebaseUser) return;
    setActionBusy(true);
    setError(null);
    try {
      await updateOwnerPropertyStatus({
        property: rentedModalProp,
        ownerUid: firebaseUser.uid,
        newStatus: 'rented',
        newAvailability: 'currently_rented',
        rentalStartDate,
        expectedEndDate: expectedEndDate || undefined,
        note: 'Marked as rented by owner',
      });
      setRentedModalProp(null);
      await loadOwnerData(firebaseUser.uid);
    } catch (err) {
      setError(formatPublishError(err, 'updating listing status').message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleReactivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reactivateProp || !firebaseUser) return;
    setActionBusy(true);
    setError(null);
    try {
      await updateOwnerPropertyStatus({
        property: reactivateProp,
        ownerUid: firebaseUser.uid,
        newStatus: 'published',
        newAvailability: 'available',
        newRent: reactivateRent ? Number(reactivateRent) : reactivateProp.monthlyRent,
        note: 'Reactivated as available for rent',
      });
      setReactivateProp(null);
      await loadOwnerData(firebaseUser.uid);
    } catch (err) {
      setError(formatPublishError(err, 'reactivating listing').message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleTogglePause = async (prop: PropertyListing) => {
    if (!firebaseUser) return;
    setError(null);
    try {
      const pausing = prop.status === 'published';
      await updateOwnerPropertyStatus({
        property: prop,
        ownerUid: firebaseUser.uid,
        newStatus: pausing ? 'paused' : 'published',
        newAvailability: pausing ? 'temporarily_unavailable' : 'available',
        note: pausing ? 'Paused by owner' : 'Unpaused by owner',
      });
      await loadOwnerData(firebaseUser.uid);
    } catch (err) {
      setError(formatPublishError(err, 'changing listing visibility').message);
    }
  };

  const handleDeleteProperty = async (prop: PropertyListing) => {
    if (!firebaseUser) return;
    setDeletingId(prop.id);
    setError(null);
    try {
      await deleteOwnerProperty(prop.id);
      setConfirmDeleteId(null);
      await loadOwnerData(firebaseUser.uid);
    } catch (err) {
      setError(formatPublishError(err, 'deleting property').message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenHistory = async (prop: PropertyListing) => {
    setHistoryProp(prop);
    const items = await fetchPropertyHistory(prop.id).catch(() => []);
    setHistoryItems(items);
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile || !idDocFile) {
      setVerFeedback('Please select a masked Government ID image to upload.');
      return;
    }
    setVerSubmitting(true);
    setVerFeedback(null);
    try {
      const docUpload = await uploadVerificationDocument(idDocFile);
      let proofUrl = '';
      if (proofFile) {
        const proofUpload = await uploadVerificationDocument(proofFile);
        proofUrl = proofUpload.documentUrl;
      }
      await submitOwnerVerification({
        ownerUid: firebaseUser.uid,
        ownerName: profile.fullName,
        idType,
        idLastFour,
        documentUrl: docUpload.documentUrl,
        ownershipProofUrl: proofUrl,
        note: verNote,
      });
      setVerFeedback('Verification documents submitted securely for administrator review.');
      setIdDocFile(null);
      setProofFile(null);
      setVerNote('');
      await loadOwnerData(firebaseUser.uid);
    } catch (err) {
      setVerFeedback(err instanceof Error ? err.message : 'Unable to submit verification.');
    } finally {
      setVerSubmitting(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] px-4 py-12 text-[13px] text-[#64748B]">
        <div className="mx-auto max-w-7xl">Loading owner dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#172033]">
      {/* Light Lavender & Soft Blue Portfolio Header */}
      <div className="banner-coastal-navy relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A]"
        />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#097B6E] font-semibold">
                <span>{profile.ownerType}</span>
                <span>·</span>
                <span>Member since {formatTimestamp(profile.createdAt)}</span>
              </div>
              <h1 className="mt-1 font-display text-[26px] sm:text-[30px] font-extrabold text-[#172033] tracking-tight">
                {profile.fullName}
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[12px] font-medium">
                <span className={profile.phoneVerified ? 'text-[#097B6E]' : 'text-[#64748B]'}>
                  {profile.phoneVerified ? '✓ Phone Verified' : '○ Phone Unverified'}
                </span>
                <span className={profile.emailVerified ? 'text-[#097B6E]' : 'text-[#64748B]'}>
                  {profile.emailVerified ? '✓ Email Verified' : '○ Email Unverified'}
                </span>
                <span className={profile.identityVerified ? 'text-[#097B6E]' : 'text-[#64748B]'}>
                  {profile.identityVerified
                    ? '✓ Identity Verified'
                    : `Identity: ${profile.verificationStatus}`}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/owner/list-property"
                className="btn-cta-orange inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-[13px] sm:text-[14px] font-semibold"
              >
                <Plus className="h-4 w-4" />
                Add Property
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#E8EAF0] bg-[#FFFFFF] px-3.5 py-2.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F5F3FF] transition-colors"
                >
                  <ShieldCheck className="h-4 w-4 text-[#097B6E]" />
                  Moderation Console
                </Link>
              )}
              <button
                type="button"
                onClick={() => signOutUser().then(() => navigate('/'))}
                className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#E8EAF0] bg-[#FFFFFF] px-3.5 py-2.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F8FAFC] transition-colors"
              >
                <LogOut className="h-4 w-4 text-[#64748B]" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Real Portfolio Metrics */}
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: 'Available', value: metrics.published, tone: 'text-[#097B6E]' },
            { label: 'Rented', value: metrics.rented, tone: 'text-[#5146E5]' },
            { label: 'Under Review', value: metrics.pending, tone: 'text-[#C05408]' },
            { label: 'Drafts', value: metrics.drafts, tone: 'text-[#64748B]' },
            { label: 'Property Views', value: metrics.totalViews, tone: 'text-[#172033]' },
            { label: 'Enquiries', value: metrics.totalEnquiries, tone: 'text-[#5146E5]' },
          ].map((stat) => (
            <div key={stat.label} className="surface-architectural rounded-[16px] p-4 sm:p-5">
              <dt className="text-[11px] font-semibold text-[#64748B]">{stat.label}</dt>
              <dd className={`mt-1 font-mono text-[24px] font-extrabold tabular-nums ${stat.tone}`}>
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* Tabs */}
        <div className="mt-8 flex items-center gap-2 overflow-x-auto border-b border-[#E8EAF0] pb-3 no-scrollbar">
          {[
            { id: 'properties', label: `My Properties (${properties.length})` },
            { id: 'analytics', label: 'Lead Analytics' },
            {
              id: 'enquiries',
              label: `Enquiries (${metrics.totalEnquiries}${
                metrics.newEnquiries > 0 ? ` · ${metrics.newEnquiries} new` : ''
              })`,
            },
            {
              id: 'screening',
              label: `Screening & Agreements (${screenings.length + agreements.length})`,
            },
            {
              id: 'notifications',
              label: `Notifications (${notifications.filter((n) => !n.read).length})`,
            },
            { id: 'verification', label: 'Verification & Profile' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as DashboardTab)}
              className={`rounded-[10px] px-4 py-2 text-[13px] font-semibold transition-all whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'btn-gradient-primary shadow-xs'
                  : 'text-[#64748B] hover:bg-[#F5F3FF] hover:text-[#172033]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-6 rounded-[14px] border border-rose-200 bg-rose-50 p-4 text-[13px] text-rose-700">
            {error}
          </div>
        )}

        {/* Tab Content */}
        {tab === 'properties' && (
          <div className="mt-6">
            <div className="mb-4 flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'All Active & Drafts' },
                { id: 'published', label: 'Available' },
                { id: 'rented', label: 'Rented' },
                { id: 'pending_review', label: 'Under Review' },
                { id: 'paused', label: 'Paused' },
                { id: 'draft', label: 'Drafts' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={`rounded-[10px] border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    statusFilter === s.id
                      ? 'border-[#5146E5] bg-[#F5F3FF] text-[#5146E5]'
                      : 'border-[#E8EAF0] bg-[#FFFFFF] text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {dataLoading ? (
              <div className="surface-architectural rounded-[16px] p-8 text-center text-[13px] text-[#64748B]">
                Loading your properties...
              </div>
            ) : filteredProperties.length === 0 ? (
              <div className="surface-architectural rounded-[16px] p-10 text-center">
                <h2 className="font-display text-[17px] font-bold text-[#172033]">
                  Your rental portfolio is empty.
                </h2>
                <p className="mt-1.5 text-[13px] text-[#64748B]">
                  List your first property and start receiving enquiries directly from Odisha rent
                  seekers.
                </p>
                <Link
                  to="/owner/list-property"
                  className="btn-gradient-primary mt-5 inline-flex items-center gap-2 rounded-[12px] px-5 py-2.5 text-[13px] font-semibold"
                >
                  <Plus className="h-4 w-4" />
                  Add Property
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredProperties.map((prop) => {
                  const avail = getAvailabilityDisplay(prop.availabilityStatus);
                  return (
                    <div
                      key={prop.id}
                      className="surface-architectural flex flex-col gap-4 rounded-[16px] p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div className="h-20 w-28 shrink-0 overflow-hidden rounded-[12px] bg-[#F1F5F9] border border-[#E8EAF0]">
                          {prop.coverPhotoThumb ? (
                            <img
                              src={prop.coverPhotoThumb}
                              alt={prop.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[11px] text-[#64748B]">
                              No photo
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-[12px]">
                            <span className={`rounded-[6px] px-2 py-0.5 text-[11px] font-semibold ${avail.className}`}>
                              {avail.label}
                            </span>
                            <span className="font-mono text-[#5146E5] font-medium">{prop.propertyCode}</span>
                            <span className="text-[#64748B]/60">·</span>
                            <span className="capitalize text-[#64748B]">
                              {prop.status.replace('_', ' ')}
                            </span>
                          </div>

                          <Link
                            to={`/property/${prop.slug || prop.id}`}
                            className="mt-1 block font-display text-[16px] font-bold text-[#172033] hover:text-[#5146E5] transition-colors"
                          >
                            {prop.title}
                          </Link>
                          <p className="text-[12px] text-[#64748B]">
                            {prop.locality}, {prop.ulbName || prop.blockName}, {prop.districtName} ·{' '}
                            <span className="font-mono font-semibold text-[#172033]">
                              {formatINR(prop.monthlyRent)}/mo
                            </span>
                          </p>
                          <p className="mt-1 text-[12px] text-[#64748B] tabular-nums">
                            <Eye className="inline h-3.5 w-3.5 mr-1 text-[#5146E5]" />
                            {prop.viewsCount || 0} views · {prop.enquiriesCount || 0} enquiries ·{' '}
                            {prop.sharesCount || 0} shares
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/owner/list-property?edit=${prop.id}`}
                          className="inline-flex items-center gap-1 rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3 py-1.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F5F3FF]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Link>

                        {prop.status === 'published' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setRentedModalProp(prop)}
                              className="inline-flex items-center gap-1 rounded-[10px] bg-[#5146E5] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#4338CA]"
                            >
                              Mark Rented
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePause(prop)}
                              className="inline-flex items-center gap-1 rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3 py-1.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F8FAFC]"
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                              Pause
                            </button>
                          </>
                        )}

                        {(prop.status === 'rented' || prop.status === 'paused' || prop.status === 'expired') && (
                          <button
                            type="button"
                            onClick={() => {
                              setReactivateProp(prop);
                              setReactivateRent(String(prop.monthlyRent));
                            }}
                            className="inline-flex items-center gap-1 rounded-[10px] bg-[#0DAB9A] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#097B6E]"
                          >
                            <PlayCircle className="h-3.5 w-3.5" />
                            Mark Available
                          </button>
                        )}

                        <Link
                          to={`/owner/list-property?duplicate=${prop.id}`}
                          className="inline-flex items-center gap-1 rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3 py-1.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F5F3FF]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Duplicate
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleOpenHistory(prop)}
                          className="inline-flex items-center gap-1 rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3 py-1.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F5F3FF]"
                        >
                          <History className="h-3.5 w-3.5" />
                          History
                        </button>

                        {confirmDeleteId === prop.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === prop.id}
                              onClick={() => handleDeleteProperty(prop)}
                              className="inline-flex items-center gap-1 rounded-[10px] bg-rose-600 px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                            >
                              {deletingId === prop.id ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === prop.id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-2.5 py-1.5 text-[12px] font-medium text-[#172033] hover:bg-[#F8FAFC]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(prop.id)}
                            className="inline-flex items-center gap-1 rounded-[10px] border border-rose-200 bg-rose-50 px-3 py-1.5 text-[12px] font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'analytics' && (
          <OwnerLeadAnalytics
            properties={properties}
            enquiries={enquiries}
            dailyStats={dailyStats}
            onUpdateEnquiryStatus={async (enquiryId, status) => {
              await updateEnquiryStatus(enquiryId, status);
              if (firebaseUser) {
                await loadOwnerData(firebaseUser.uid);
              }
            }}
            onViewEnquiriesTab={() => setTab('enquiries')}
          />
        )}

        {tab === 'enquiries' && (
          <div className="mt-6 space-y-4">
            {enquiries.length === 0 ? (
              <div className="surface-architectural rounded-[16px] p-10 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-[#5146E5]" />
                <p className="mt-3 text-[14px] font-semibold text-[#172033]">No enquiries received yet.</p>
                <p className="mt-1 text-[12px] text-[#64748B]">
                  Enquiries submitted by visitors on your published listings appear here.
                </p>
              </div>
            ) : (
              enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="surface-architectural flex flex-col gap-3 rounded-[16px] p-5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="font-mono font-semibold text-[#097B6E]">
                        {enq.propertyCode}
                      </span>
                      <span className="text-[#64748B]">·</span>
                      <span className="font-semibold text-[#172033]">{enq.propertyTitle}</span>
                      <span className="text-[#64748B]">·</span>
                      <span className="text-[#64748B]">{formatTimestamp(enq.createdAt)}</span>
                    </div>
                    <p className="mt-1.5 text-[14px] font-semibold text-[#172033]">
                      {enq.visitorName} ·{' '}
                      <a href={`tel:${enq.visitorPhone}`} className="font-mono text-[#5146E5] underline">
                        {enq.visitorPhone}
                      </a>
                    </p>
                    <p className="mt-1 text-[12px] text-[#64748B]">
                      Tenant Type: {enq.tenantType}
                      {enq.occupantsCount ? ` · Occupants: ${enq.occupantsCount}` : ''}
                      {enq.moveInDate ? ` · Move-in: ${enq.moveInDate}` : ''}
                      {enq.budget ? ` · Budget: ${formatINR(enq.budget)}` : ''}
                    </p>
                    {enq.message && (
                      <p className="mt-2 rounded-[10px] bg-[#F8FAFC] border border-[#E8EAF0] p-3 text-[12px] text-[#172033]">
                        {enq.message}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setScreeningPreselectedEnquiry(enq);
                        setTab('screening');
                      }}
                      className="rounded-[10px] border border-[#5146E5]/30 bg-[#F5F3FF] px-3 py-1.5 text-[12px] font-semibold text-[#5146E5] hover:bg-[#5146E5] hover:text-white transition-colors"
                    >
                      Screen / Agreement
                    </button>
                    <select
                      aria-label="Enquiry status"
                      value={enq.status}
                      onChange={async (e) => {
                        await updateEnquiryStatus(enq.id, e.target.value as EnquiryItem['status']);
                        await loadOwnerData(firebaseUser!.uid);
                      }}
                      className="rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-1.5 text-[12px] font-medium text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                    >
                      <option value="new">New</option>
                      <option value="contacted">Contacted</option>
                      <option value="interested">Interested</option>
                      <option value="closed">Closed</option>
                      <option value="spam">Spam</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'screening' && firebaseUser && (
          <OwnerTenantScreeningTab
            ownerUid={firebaseUser.uid}
            profile={profile}
            properties={properties}
            enquiries={enquiries}
            screenings={screenings}
            agreements={agreements}
            preselectedEnquiry={screeningPreselectedEnquiry}
            onClearPreselectedEnquiry={() => setScreeningPreselectedEnquiry(null)}
            onRefresh={() => loadOwnerData(firebaseUser.uid)}
          />
        )}

        {tab === 'notifications' && (
          <div className="mt-6 space-y-3">
            {notifications.length === 0 ? (
              <div className="surface-architectural rounded-[16px] p-10 text-center">
                <Bell className="mx-auto h-8 w-8 text-[#64748B]" />
                <p className="mt-3 text-[13px] font-medium text-[#64748B]">No notifications right now.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-4 rounded-[14px] border p-4 transition-colors ${
                    n.read
                      ? 'border-[#E8EAF0] bg-[#FFFFFF]'
                      : 'border-[#5146E5]/35 bg-[#F5F3FF]'
                  }`}
                >
                  <div>
                    <p className="text-[14px] font-semibold text-[#172033]">{n.title}</p>
                    <p className="mt-1 text-[12px] text-[#64748B]">{n.body}</p>
                    <p className="mt-1.5 text-[11px] font-mono text-[#64748B]">
                      {formatTimestamp(n.createdAt)}
                    </p>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={async () => {
                        await markNotificationRead(n.id);
                        await loadOwnerData(firebaseUser!.uid);
                      }}
                      className="rounded-lg border border-[#0DAB9A]/30 bg-[#E6FAF7] px-2.5 py-1 text-[12px] font-semibold text-[#097B6E] hover:bg-[#0DAB9A] hover:text-white whitespace-nowrap transition-colors"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'verification' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="surface-architectural rounded-[18px] p-6 lg:col-span-7">
              <h2 className="font-display text-[17px] font-bold text-[#172033]">
                Submit Owner Identity &amp; Property Verification
              </h2>
              <p className="mt-1 text-[12px] text-[#64748B]">
                Documents are stored privately and visible only to moderation administrators. Never
                upload full unmasked Aadhaar numbers.
              </p>

              {profile.identityVerified ? (
                <div className="mt-5 flex items-center gap-2.5 rounded-[14px] border border-[#0DAB9A]/30 bg-[#E6FAF7] p-4 text-[13px] font-medium text-[#097B6E]">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>Your owner identity has been verified by GharSetu Odisha moderators.</span>
                </div>
              ) : (
                <form onSubmit={handleVerificationSubmit} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ver-idtype" className="block text-[12px] font-semibold text-[#172033]">
                        Government ID Type
                      </label>
                      <select
                        id="ver-idtype"
                        value={idType}
                        onChange={(e) => setIdType(e.target.value as OwnerVerification['idType'])}
                        className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                      >
                        <option value="Aadhaar (Masked)">Aadhaar (Masked)</option>
                        <option value="PAN">PAN</option>
                        <option value="Passport">Passport</option>
                        <option value="Voter ID">Voter ID</option>
                        <option value="Driving License">Driving License</option>
                        <option value="Other Govt ID">Other Govt ID</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="ver-last4" className="block text-[12px] font-semibold text-[#172033]">
                        Last 4 Digits
                      </label>
                      <input
                        id="ver-last4"
                        type="text"
                        maxLength={8}
                        required
                        value={idLastFour}
                        onChange={(e) => setIdLastFour(e.target.value)}
                        placeholder="e.g. 4321"
                        className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-mono text-[#172033] placeholder:text-[#64748B]/70 focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ver-doc" className="block text-[12px] font-semibold text-[#172033]">
                      Government ID Image (JPG/PNG/WebP) *
                    </label>
                    <input
                      id="ver-doc"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      required
                      onChange={(e) => setIdDocFile(e.target.files?.[0] || null)}
                      className="mt-1.5 block w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-[#F5F3FF] file:px-3 file:py-1 file:text-[12px] file:font-semibold file:text-[#5146E5]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ver-proof" className="block text-[12px] font-semibold text-[#172033]">
                      Optional Utility Bill / Ownership Proof Image
                    </label>
                    <input
                      id="ver-proof"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                      className="mt-1.5 block w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-[#F5F3FF] file:px-3 file:py-1 file:text-[12px] file:font-semibold file:text-[#5146E5]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ver-note" className="block text-[12px] font-semibold text-[#172033]">
                      Note for Moderator (Optional)
                    </label>
                    <textarea
                      id="ver-note"
                      rows={2}
                      value={verNote}
                      onChange={(e) => setVerNote(e.target.value)}
                      className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>

                  {verFeedback && (
                    <p className="rounded-[12px] border border-[#DCE7FA] bg-[#F0F6FF] p-3 text-[12px] text-[#172033]">
                      {verFeedback}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={verSubmitting}
                    className="btn-gradient-primary rounded-[12px] px-5 py-2.5 text-[13px] font-semibold disabled:opacity-60"
                  >
                    {verSubmitting ? 'Uploading & Submitting...' : 'Submit for Verification'}
                  </button>
                </form>
              )}
            </div>

            <div className="surface-architectural rounded-[18px] p-6 lg:col-span-5 space-y-4">
              <h3 className="font-display text-[16px] font-bold text-[#172033]">
                Account &amp; Verification History
              </h3>
              <div className="rounded-[14px] border border-[#E8EAF0] bg-[#F8FAFC] p-4 text-[12px] text-[#64748B] space-y-1.5">
                <p>
                  <span className="font-semibold text-[#172033]">Mobile:</span>{' '}
                  <span className="font-mono">{profile.mobile || 'Not set'}</span>
                </p>
                <p>
                  <span className="font-semibold text-[#172033]">Email:</span> {profile.email}
                </p>
                <p className="pt-1">
                  <Link to="/owner/login" className="font-semibold text-[#5146E5] hover:underline">
                    Update owner profile details →
                  </Link>
                </p>
              </div>
              {verifications.length > 0 && (
                <div className="border-t border-[#E8EAF0] pt-4 space-y-2.5">
                  {verifications.map((v) => (
                    <div
                      key={v.id}
                      className="rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] p-3 text-[12px]"
                    >
                      <p className="font-semibold text-[#172033]">
                        {v.idType} (<span className="font-mono">····{v.idLastFour}</span>) —{' '}
                        <span className="capitalize text-[#097B6E]">{v.status}</span>
                      </p>
                      {v.adminNote && <p className="mt-1 text-[#64748B]">Note: {v.adminNote}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mark Rented Modal */}
        {rentedModalProp && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/55 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
          >
            <form
              onSubmit={handleMarkRented}
              className="w-full max-w-md overflow-hidden rounded-[18px] border border-[#E8EAF0] bg-[#FFFFFF] text-[#172033] shadow-2xl"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A]" />
              <div className="p-6 space-y-4">
                <h3 className="font-display text-[17px] font-bold text-[#172033]">
                  Mark Property as Rented
                </h3>
                <p className="text-[12px] leading-relaxed text-[#64748B]">
                  "{rentedModalProp.title}" will immediately be removed from default available search
                  results. Previous enquiries and listing history remain preserved.
                </p>
                <div>
                  <label className="block text-[12px] font-semibold text-[#172033]">
                    Rental Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={rentalStartDate}
                    onChange={(e) => setRentalStartDate(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#172033]">
                    Expected End Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={expectedEndDate}
                    onChange={(e) => setExpectedEndDate(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setRentedModalProp(null)}
                    className="rounded-[12px] border border-[#E8EAF0] bg-[#FFFFFF] px-4 py-2 text-[13px] font-semibold text-[#172033] hover:bg-[#F8FAFC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="btn-gradient-primary rounded-[12px] px-4 py-2 text-[13px] font-semibold disabled:opacity-60"
                  >
                    {actionBusy ? 'Updating...' : 'Confirm Rented'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Reactivate Available Modal */}
        {reactivateProp && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/55 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
          >
            <form
              onSubmit={handleReactivate}
              className="w-full max-w-md overflow-hidden rounded-[18px] border border-[#E8EAF0] bg-[#FFFFFF] text-[#172033] shadow-2xl"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0DAB9A] to-[#5146E5]" />
              <div className="p-6 space-y-4">
                <h3 className="font-display text-[17px] font-bold text-[#172033]">
                  Mark Property Available Again
                </h3>
                <p className="text-[12px] leading-relaxed text-[#64748B]">
                  Republish "{reactivateProp.title}" for new rent seekers. You can update the monthly
                  rent before publishing.
                </p>
                <div>
                  <label className="block text-[12px] font-semibold text-[#172033]">
                    Monthly Rent (₹)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={reactivateRent}
                    onChange={(e) => setReactivateRent(e.target.value)}
                    className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] font-mono text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                  />
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setReactivateProp(null)}
                    className="rounded-[12px] border border-[#E8EAF0] bg-[#FFFFFF] px-4 py-2 text-[13px] font-semibold text-[#172033] hover:bg-[#F8FAFC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionBusy}
                    className="rounded-[12px] bg-[#0DAB9A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#097B6E] disabled:opacity-60 transition-colors"
                  >
                    {actionBusy ? 'Publishing...' : 'Mark Available'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Property History Modal */}
        {historyProp && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/55 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="max-h-[80vh] w-full max-w-lg overflow-hidden rounded-[18px] border border-[#E8EAF0] bg-[#FFFFFF] text-[#172033] shadow-2xl flex flex-col">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A] shrink-0" />
              <div className="overflow-y-auto p-6">
                <div className="flex items-center justify-between border-b border-[#E8EAF0] pb-3">
                  <h3 className="font-display text-[17px] font-bold text-[#172033]">
                    Listing History (<span className="font-mono text-[#5146E5]">{historyProp.propertyCode}</span>)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setHistoryProp(null)}
                    className="rounded-lg border border-[#E8EAF0] bg-[#FFFFFF] px-2.5 py-1 text-[12px] font-semibold text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-4 space-y-3">
                  {historyItems.length === 0 ? (
                    <p className="text-[12px] text-[#64748B]">No history entries recorded yet.</p>
                  ) : (
                    historyItems.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] p-3.5 text-[12px]"
                      >
                        <div className="flex justify-between gap-2 font-semibold text-[#172033]">
                          <span>{h.action}</span>
                          <span className="font-mono text-[11px] text-[#64748B]">
                            {formatTimestamp(h.createdAt)}
                          </span>
                        </div>
                        {h.newRent !== undefined && (
                          <p className="mt-1 font-mono text-[#097B6E] font-semibold">
                            Rent: {formatINR(h.newRent)}/mo
                          </p>
                        )}
                        {h.rentalStartDate && (
                          <p className="mt-0.5 text-[#64748B]">
                            Rental Start: {h.rentalStartDate}
                            {h.expectedEndDate ? ` · Expected End: ${h.expectedEndDate}` : ''}
                          </p>
                        )}
                        {h.note && <p className="mt-1 text-[#64748B]">{h.note}</p>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
