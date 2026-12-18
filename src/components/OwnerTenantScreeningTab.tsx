import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileSignature,
  FileText,
  Printer,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { ODISHA_DISTRICTS } from '../data/odishaGeography';
import {
  deleteOwnerRentalAgreement,
  deleteOwnerTenantScreening,
  formatINR,
  formatPublishError,
  formatTimestamp,
  saveOwnerRentalAgreement,
  saveOwnerTenantScreening,
} from '../lib/marketplaceService';
import {
  EnquiryItem,
  PropertyListing,
  RentalAgreementItem,
  RentalAgreementType,
  ScreeningCheckState,
  ScreeningIdType,
  TenantScreeningItem,
  TenantScreeningStatus,
  UserProfile,
} from '../types/marketplace';

interface OwnerTenantScreeningTabProps {
  ownerUid: string;
  profile: UserProfile;
  properties: PropertyListing[];
  enquiries: EnquiryItem[];
  screenings: TenantScreeningItem[];
  agreements: RentalAgreementItem[];
  preselectedEnquiry?: EnquiryItem | null;
  onClearPreselectedEnquiry?: () => void;
  onRefresh: () => Promise<void>;
}

type SubView = 'screening' | 'agreement' | 'records';

type CheckKey =
  | 'govIdChecked'
  | 'incomeProofChecked'
  | 'employmentChecked'
  | 'addressRefChecked'
  | 'policeIntimationChecked'
  | 'occupantsVerified'
  | 'depositAgreed'
  | 'moveInChecklistReady';

const CHECKLIST_ITEMS: Array<{
  key: CheckKey;
  title: string;
  hint: string;
}> = [
  {
    key: 'govIdChecked',
    title: 'Government Photo ID Verified',
    hint: 'Match face & masked Aadhaar / Passport / Voter ID / Driving License.',
  },
  {
    key: 'incomeProofChecked',
    title: 'Income & Rent Affordability Reviewed',
    hint: 'Verify salary slip, bank statement, or sponsor details against monthly rent.',
  },
  {
    key: 'employmentChecked',
    title: 'Employer / College / Business Confirmed',
    hint: 'Cross-check workplace ID, IT park offer letter, or university enrollment.',
  },
  {
    key: 'addressRefChecked',
    title: 'Permanent Address & Past Reference Checked',
    hint: 'Confirm home-town address and speak with prior landlord if applicable.',
  },
  {
    key: 'policeIntimationChecked',
    title: 'Odisha Police Tenant Intimation Ready',
    hint: 'Prepared for Citizen Portal / local police station tenant verification submission.',
  },
  {
    key: 'occupantsVerified',
    title: 'All Adult Occupants & Count Confirmed',
    hint: 'Ensure names and IDs of all co-occupants match the lease disclosure.',
  },
  {
    key: 'depositAgreed',
    title: 'Deposit, Maintenance & DISCOM Terms Agreed',
    hint: 'Confirm refundable deposit, TPCODL/TPNODL/TPSODL/TPWODL meter billing & dues.',
  },
  {
    key: 'moveInChecklistReady',
    title: 'Key Handover & Fixture Inventory Ready',
    hint: 'Document fans, geysers, locks, and existing wall/plumbing condition.',
  },
];

const AGREEMENT_TYPES: RentalAgreementType[] = [
  '11-Month Residential Leave & License',
  'Fixed-Term Family Tenancy',
  'PG / Shared Room Agreement',
  'Commercial Shop / Office Lease',
];

const ID_TYPES: ScreeningIdType[] = [
  'Aadhaar (Masked)',
  'PAN',
  'Passport',
  'Voter ID',
  'Driving License',
  'Employee / Student ID',
];

function addMonthsIso(startDateStr: string, months: number): string {
  const base = startDateStr ? new Date(`${startDateStr}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return '';
  const end = new Date(base);
  end.setMonth(end.getMonth() + Math.max(1, months));
  end.setDate(end.getDate() - 1);
  return end.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatReadableDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const OwnerTenantScreeningTab: React.FC<OwnerTenantScreeningTabProps> = ({
  ownerUid,
  profile,
  properties,
  enquiries,
  screenings,
  agreements,
  preselectedEnquiry,
  onClearPreselectedEnquiry,
  onRefresh,
}) => {
  const [subView, setSubView] = useState<SubView>('screening');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const defaultProp = properties[0] || null;

  // --- Tenant Screening State ---
  const [editingScreeningId, setEditingScreeningId] = useState<string | undefined>(undefined);
  const [scrPropertyId, setScrPropertyId] = useState<string>(defaultProp?.id || '');
  const [scrEnquiryId, setScrEnquiryId] = useState<string>('');
  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [tenantType, setTenantType] = useState('Family');
  const [occupantsCount, setOccupantsCount] = useState(2);
  const [moveInDate, setMoveInDate] = useState(new Date().toISOString().slice(0, 10));
  const [monthlyIncome, setMonthlyIncome] = useState(45000);
  const [idType, setIdType] = useState<ScreeningIdType>('Aadhaar (Masked)');
  const [idLastFour, setIdLastFour] = useState('');
  const [employerOrInstitute, setEmployerOrInstitute] = useState('');
  const [checks, setChecks] = useState<Record<CheckKey, ScreeningCheckState>>({
    govIdChecked: 'pending',
    incomeProofChecked: 'pending',
    employmentChecked: 'pending',
    addressRefChecked: 'pending',
    policeIntimationChecked: 'pending',
    occupantsVerified: 'pending',
    depositAgreed: 'pending',
    moveInChecklistReady: 'pending',
  });
  const [scrStatus, setScrStatus] = useState<TenantScreeningStatus>('in_progress');
  const [scrNotes, setScrNotes] = useState('');

  // --- Digital Agreement State ---
  const [editingAgreementId, setEditingAgreementId] = useState<string | undefined>(undefined);
  const [agrPropertyId, setAgrPropertyId] = useState<string>(defaultProp?.id || '');
  const [agrScreeningId, setAgrScreeningId] = useState<string>('');
  const [agreementType, setAgreementType] = useState<RentalAgreementType>(
    '11-Month Residential Leave & License'
  );
  const [ownerName, setOwnerName] = useState(profile.fullName || '');
  const [ownerAddress, setOwnerAddress] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [tenantPhone, setTenantPhone] = useState('');
  const [tenantIdRef, setTenantIdRef] = useState('');
  const [tenantPermanentAddress, setTenantPermanentAddress] = useState('');
  const [propertyAddress, setPropertyAddress] = useState(
    defaultProp
      ? [defaultProp.address || defaultProp.locality, defaultProp.blockName, defaultProp.districtName]
          .filter(Boolean)
          .join(', ')
      : ''
  );
  const [districtName, setDistrictName] = useState(defaultProp?.districtName || 'Khordha');
  const [blockOrUlb, setBlockOrUlb] = useState(
    defaultProp?.ulbName || defaultProp?.blockName || ''
  );
  const [monthlyRent, setMonthlyRent] = useState(defaultProp?.monthlyRent || 12000);
  const [securityDeposit, setSecurityDeposit] = useState(defaultProp?.securityDeposit || 24000);
  const [maintenanceCharge, setMaintenanceCharge] = useState(
    defaultProp?.maintenanceCharge || 0
  );
  const [leaseMonths, setLeaseMonths] = useState(11);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [noticePeriodDays, setNoticePeriodDays] = useState(
    defaultProp?.rules?.noticePeriodDays || 30
  );
  const [escalationPct, setEscalationPct] = useState(5);
  const [lateFeePerDay, setLateFeePerDay] = useState(200);
  const [meterReadingElec, setMeterReadingElec] = useState('');
  const [jurisdictionDistrict, setJurisdictionDistrict] = useState(
    defaultProp?.districtName || 'Khordha'
  );
  const [customClauses, setCustomClauses] = useState('');

  useEffect(() => {
    if (!scrPropertyId && properties[0]) {
      setScrPropertyId(properties[0].id);
    }
    if (!agrPropertyId && properties[0]) {
      const p = properties[0];
      setAgrPropertyId(p.id);
      setPropertyAddress(
        [p.address || p.locality, p.ulbName || p.blockName, p.districtName]
          .filter(Boolean)
          .join(', ')
      );
      setDistrictName(p.districtName || 'Khordha');
      setBlockOrUlb(p.ulbName || p.blockName || '');
      setMonthlyRent(p.monthlyRent || 0);
      setSecurityDeposit(p.securityDeposit || 0);
      setMaintenanceCharge(p.maintenanceCharge || 0);
      setJurisdictionDistrict(p.districtName || 'Khordha');
    }
  }, [properties, scrPropertyId, agrPropertyId]);

  const applyPropertyToAgreement = (propId: string) => {
    setAgrPropertyId(propId);
    const p = properties.find((item) => item.id === propId);
    if (!p) return;
    setPropertyAddress(
      [p.address || p.locality, p.ulbName || p.blockName, p.districtName]
        .filter(Boolean)
        .join(', ')
    );
    setDistrictName(p.districtName || 'Khordha');
    setBlockOrUlb(p.ulbName || p.blockName || '');
    setMonthlyRent(p.monthlyRent || 0);
    setSecurityDeposit(p.securityDeposit || 0);
    setMaintenanceCharge(p.maintenanceCharge || 0);
    setNoticePeriodDays(p.rules?.noticePeriodDays ?? 30);
    setJurisdictionDistrict(p.districtName || 'Khordha');
    if (p.category === 'commercial') {
      setAgreementType('Commercial Shop / Office Lease');
    } else if (p.propertyType === 'PG' || p.propertyType === 'Hostel / Accommodation') {
      setAgreementType('PG / Shared Room Agreement');
    }
  };

  const applyEnquiryToScreening = (enq: EnquiryItem) => {
    setEditingScreeningId(undefined);
    setScrEnquiryId(enq.id);
    setScrPropertyId(enq.propertyId || properties[0]?.id || '');
    setApplicantName(enq.visitorName || '');
    setApplicantPhone(enq.visitorPhone || '');
    setTenantType(enq.tenantType || 'Family');
    setOccupantsCount(enq.occupantsCount || 1);
    if (enq.moveInDate) setMoveInDate(enq.moveInDate);
    setFeedback({
      type: 'success',
      text: `Loaded applicant "${enq.visitorName}" from enquiry (${enq.propertyCode}).`,
    });
  };

  useEffect(() => {
    if (preselectedEnquiry) {
      applyEnquiryToScreening(preselectedEnquiry);
      setSubView('screening');
      if (onClearPreselectedEnquiry) onClearPreselectedEnquiry();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedEnquiry]);

  const scrProperty = useMemo(
    () => properties.find((p) => p.id === scrPropertyId) || properties[0] || null,
    [properties, scrPropertyId]
  );

  const agrProperty = useMemo(
    () => properties.find((p) => p.id === agrPropertyId) || properties[0] || null,
    [properties, agrPropertyId]
  );

  const checklistStats = useMemo(() => {
    const values = Object.values(checks);
    const verified = values.filter((v) => v === 'verified').length;
    const flagged = values.filter((v) => v === 'flagged').length;
    const pct = Math.round((verified / CHECKLIST_ITEMS.length) * 100);
    return { verified, flagged, total: CHECKLIST_ITEMS.length, pct };
  }, [checks]);

  const rentToIncomeRatio = useMemo(() => {
    const rent = scrProperty?.monthlyRent || 0;
    if (!monthlyIncome || monthlyIncome <= 0 || !rent) return null;
    return Math.round((rent / monthlyIncome) * 100);
  }, [scrProperty, monthlyIncome]);

  const leaseEndDateLabel = useMemo(
    () => addMonthsIso(startDate, leaseMonths),
    [startDate, leaseMonths]
  );

  const handleSaveScreening = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrProperty) {
      setFeedback({
        type: 'error',
        text: 'Please add at least one property listing before creating a tenant screening record.',
      });
      return;
    }
    if (applicantName.trim().length < 2 || applicantPhone.trim().length < 8) {
      setFeedback({
        type: 'error',
        text: 'Enter valid applicant full name and contact phone number.',
      });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const savedId = await saveOwnerTenantScreening({
        screeningId: editingScreeningId,
        ownerUid,
        propertyId: scrProperty.id,
        propertyTitle: scrProperty.title,
        propertyCode: scrProperty.propertyCode,
        enquiryId: scrEnquiryId || undefined,
        applicantName,
        applicantPhone,
        applicantEmail: applicantEmail || undefined,
        tenantType,
        occupantsCount,
        moveInDate,
        monthlyIncome,
        idType,
        idLastFour: idLastFour || undefined,
        employerOrInstitute: employerOrInstitute || undefined,
        ...checks,
        status: scrStatus,
        notes: scrNotes || undefined,
      });
      setEditingScreeningId(savedId);
      await onRefresh();
      setFeedback({
        type: 'success',
        text: `Tenant screening record for ${applicantName} saved securely.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatPublishError(err, 'saving tenant screening').message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handoffScreeningToAgreement = (scr?: TenantScreeningItem) => {
    if (scr) {
      setAgrPropertyId(scr.propertyId);
      applyPropertyToAgreement(scr.propertyId);
      setAgrScreeningId(scr.id);
      setTenantName(scr.applicantName);
      setTenantPhone(scr.applicantPhone);
      setTenantIdRef(scr.idLastFour ? `${scr.idType} ••••${scr.idLastFour}` : scr.idType);
      if (scr.moveInDate) setStartDate(scr.moveInDate);
    } else {
      if (scrProperty) applyPropertyToAgreement(scrProperty.id);
      setAgrScreeningId(editingScreeningId || '');
      setTenantName(applicantName);
      setTenantPhone(applicantPhone);
      setTenantIdRef(idLastFour ? `${idType} ••••${idLastFour}` : idType);
      if (moveInDate) setStartDate(moveInDate);
    }
    setEditingAgreementId(undefined);
    setSubView('agreement');
    setFeedback({
      type: 'success',
      text: 'Tenant verification details transferred into the Digital Rental Agreement.',
    });
  };

  const handleSaveAgreement = async (status: 'draft' | 'finalized') => {
    if (!agrProperty) {
      setFeedback({
        type: 'error',
        text: 'Select one of your properties to generate a rental agreement.',
      });
      return;
    }
    if (
      ownerName.trim().length < 2 ||
      tenantName.trim().length < 2 ||
      tenantPhone.trim().length < 8 ||
      propertyAddress.trim().length < 4
    ) {
      setFeedback({
        type: 'error',
        text: 'Fill in Owner Name, Tenant Name, Tenant Phone, and Property Address.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const savedId = await saveOwnerRentalAgreement({
        agreementId: editingAgreementId,
        ownerUid,
        propertyId: agrProperty.id,
        propertyCode: agrProperty.propertyCode,
        propertyTitle: agrProperty.title,
        screeningId: agrScreeningId || undefined,
        agreementType,
        ownerName,
        ownerAddress: ownerAddress || undefined,
        tenantName,
        tenantPhone,
        tenantIdRef: tenantIdRef || undefined,
        tenantPermanentAddress: tenantPermanentAddress || undefined,
        propertyAddress,
        districtName,
        blockOrUlb: blockOrUlb || undefined,
        monthlyRent,
        securityDeposit,
        maintenanceCharge,
        leaseMonths,
        startDate,
        noticePeriodDays,
        escalationPct,
        lateFeePerDay,
        meterReadingElec: meterReadingElec || undefined,
        jurisdictionDistrict,
        customClauses: customClauses || undefined,
        status,
      });
      setEditingAgreementId(savedId);
      await onRefresh();
      setFeedback({
        type: 'success',
        text:
          status === 'finalized'
            ? `Digital agreement finalized and saved for ${tenantName}.`
            : `Agreement draft saved for ${tenantName}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatPublishError(err, 'saving rental agreement').message,
      });
    } finally {
      setSaving(false);
    }
  };

  const buildPlainAgreementText = () => {
    const lines = [
      `${agreementType.toUpperCase()}`,
      `Executed at ${districtName}, Odisha | Property Ref: ${agrProperty?.propertyCode || 'N/A'}`,
      ``,
      `This Agreement is made on ${formatReadableDate(startDate)} BETWEEN:`,
      `1. LICENSOR / LANDLORD: ${ownerName || '[Owner Name]'}${
        ownerAddress ? `, residing at ${ownerAddress}` : ''
      }`,
      `2. LICENSEE / TENANT: ${tenantName || '[Tenant Name]'}, Phone: ${
        tenantPhone || '[Phone]'
      }${tenantIdRef ? `, ID: ${tenantIdRef}` : ''}${
        tenantPermanentAddress ? `, Permanent Address: ${tenantPermanentAddress}` : ''
      }`,
      ``,
      `SCHEDULE OF PREMISES: ${propertyAddress || '[Property Address]'}, ${
        blockOrUlb ? `${blockOrUlb}, ` : ''
      }${districtName} District, Odisha.`,
      ``,
      `KEY TERMS & COVENANTS:`,
      `1. Tenure: ${leaseMonths} months commencing from ${formatReadableDate(
        startDate
      )} up to ${leaseEndDateLabel || 'completion of term'}.`,
      `2. Monthly Rent: ${formatINR(monthlyRent)} per month${
        maintenanceCharge > 0 ? ` plus ${formatINR(maintenanceCharge)}/mo maintenance` : ''
      }, payable on or before the 5th of each calendar month. Late fee after 7 days: ${formatINR(
        lateFeePerDay
      )}/day.`,
      `3. Security Deposit: Interest-free refundable deposit of ${formatINR(
        securityDeposit
      )}, refundable upon peaceful handover after adjusting unpaid utility bills or damages beyond normal wear.`,
      `4. Electricity & Water: Billed per Odisha DISCOM (TPCODL/TPNODL/TPSODL/TPWODL) meter reading${
        meterReadingElec ? ` (Opening Reading: ${meterReadingElec} kWh)` : ''
      }.`,
      `5. Renewal & Escalation: Upon mutual renewal after ${leaseMonths} months, rent may escalate by ${escalationPct}%.`,
      `6. Notice Period: Either party may terminate by serving ${noticePeriodDays} days prior written notice.`,
      `7. Odisha Police Tenant Verification: Tenant agrees to furnish valid photo ID and details for Odisha Police Citizen Portal tenant intimation.`,
      `8. Jurisdiction: Subject strictly to the courts of ${jurisdictionDistrict || districtName}, Odisha.`,
    ];
    if (customClauses.trim()) {
      lines.push(`9. Additional Clauses: ${customClauses.trim()}`);
    }
    lines.push(
      ``,
      `IN WITNESS WHEREOF the parties have signed below:`,
      `Owner Signature: ____________________    Tenant Signature: ____________________`
    );
    return lines.join('\n');
  };

  const handleCopyAgreement = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainAgreementText());
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      setFeedback({ type: 'error', text: 'Clipboard copy not permitted by browser.' });
    }
  };

  const handleDownloadHtmlAgreement = () => {
    const safeTenant = (tenantName || 'tenant').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const htmlContent = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(agreementType)} — ${escapeHtml(tenantName || 'Agreement')}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; max-width: 780px; margin: 36px auto; padding: 28px; color: #172033; line-height: 1.65; }
  h1 { text-align: center; font-size: 20px; text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 2px solid #5146E5; padding-bottom: 10px; }
  .meta { text-align: center; font-size: 13px; color: #64748B; margin-bottom: 24px; }
  .box { background: #F8FAFC; border: 1px solid #E8EAF0; padding: 14px 16px; margin-bottom: 18px; border-radius: 6px; }
  ol { padding-left: 20px; }
  li { margin-bottom: 10px; }
  .sigs { display: flex; justify-content: space-between; margin-top: 48px; gap: 24px; }
  .sig { width: 45%; border-top: 1px solid #334155; padding-top: 8px; font-size: 13px; }
</style>
</head>
<body>
  <h1>${escapeHtml(agreementType)}</h1>
  <p class="meta">State of Odisha &middot; District: ${escapeHtml(districtName)} &middot; Property Code: ${escapeHtml(agrProperty?.propertyCode || 'N/A')}</p>
  <div class="box">
    <p><strong>Landlord / Licensor:</strong> ${escapeHtml(ownerName || 'Owner')}${ownerAddress ? ` (${escapeHtml(ownerAddress)})` : ''}</p>
    <p><strong>Tenant / Licensee:</strong> ${escapeHtml(tenantName || 'Tenant')} &middot; Phone: ${escapeHtml(tenantPhone || '')}${tenantIdRef ? ` &middot; ID: ${escapeHtml(tenantIdRef)}` : ''}</p>
    <p><strong>Rented Premises:</strong> ${escapeHtml(propertyAddress)}${blockOrUlb ? `, ${escapeHtml(blockOrUlb)}` : ''}, ${escapeHtml(districtName)}, Odisha</p>
  </div>
  <ol>
    <li><strong>Tenure:</strong> ${leaseMonths} months from ${escapeHtml(formatReadableDate(startDate))} to ${escapeHtml(leaseEndDateLabel)}.</li>
    <li><strong>Monthly Rent &amp; Maintenance:</strong> ${escapeHtml(formatINR(monthlyRent))} per month${maintenanceCharge > 0 ? ` + ${escapeHtml(formatINR(maintenanceCharge))}/mo maintenance` : ''}, due by the 5th of each month (late fee ${escapeHtml(formatINR(lateFeePerDay))}/day after 7-day grace).</li>
    <li><strong>Security Deposit:</strong> ${escapeHtml(formatINR(securityDeposit))} interest-free refundable deposit upon peaceful handover.</li>
    <li><strong>Utilities &amp; Meter:</strong> Separate Odisha DISCOM electricity &amp; water charges as per actual usage${meterReadingElec ? ` (Opening meter: ${escapeHtml(meterReadingElec)} kWh)` : ''}.</li>
    <li><strong>Notice &amp; Escalation:</strong> ${noticePeriodDays} days written notice by either party; ${escalationPct}% escalation on mutual renewal.</li>
    <li><strong>Police Verification:</strong> Tenant shall cooperate with Odisha Police Citizen Portal tenant verification intimation.</li>
    <li><strong>Jurisdiction:</strong> Courts of ${escapeHtml(jurisdictionDistrict || districtName)}, Odisha.</li>
    ${customClauses.trim() ? `<li><strong>Additional Clauses:</strong> ${escapeHtml(customClauses.trim())}</li>` : ''}
  </ol>
  <div class="sigs">
    <div class="sig"><strong>Owner / Licensor</strong><br/>${escapeHtml(ownerName || '')}</div>
    <div class="sig"><strong>Tenant / Licensee</strong><br/>${escapeHtml(tenantName || '')}</div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `odisha-rental-agreement-${safeTenant}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const loadScreeningForEdit = (s: TenantScreeningItem) => {
    setEditingScreeningId(s.id);
    setScrPropertyId(s.propertyId);
    setScrEnquiryId(s.enquiryId || '');
    setApplicantName(s.applicantName);
    setApplicantPhone(s.applicantPhone);
    setApplicantEmail(s.applicantEmail || '');
    setTenantType(s.tenantType);
    setOccupantsCount(s.occupantsCount);
    setMoveInDate(s.moveInDate || '');
    setMonthlyIncome(s.monthlyIncome);
    setIdType(s.idType);
    setIdLastFour(s.idLastFour || '');
    setEmployerOrInstitute(s.employerOrInstitute || '');
    setChecks({
      govIdChecked: s.govIdChecked,
      incomeProofChecked: s.incomeProofChecked,
      employmentChecked: s.employmentChecked,
      addressRefChecked: s.addressRefChecked,
      policeIntimationChecked: s.policeIntimationChecked,
      occupantsVerified: s.occupantsVerified,
      depositAgreed: s.depositAgreed,
      moveInChecklistReady: s.moveInChecklistReady,
    });
    setScrStatus(s.status);
    setScrNotes(s.notes || '');
    setSubView('screening');
  };

  const loadAgreementForEdit = (a: RentalAgreementItem) => {
    setEditingAgreementId(a.id);
    setAgrPropertyId(a.propertyId);
    setAgrScreeningId(a.screeningId || '');
    setAgreementType(a.agreementType);
    setOwnerName(a.ownerName);
    setOwnerAddress(a.ownerAddress || '');
    setTenantName(a.tenantName);
    setTenantPhone(a.tenantPhone);
    setTenantIdRef(a.tenantIdRef || '');
    setTenantPermanentAddress(a.tenantPermanentAddress || '');
    setPropertyAddress(a.propertyAddress);
    setDistrictName(a.districtName);
    setBlockOrUlb(a.blockOrUlb || '');
    setMonthlyRent(a.monthlyRent);
    setSecurityDeposit(a.securityDeposit);
    setMaintenanceCharge(a.maintenanceCharge);
    setLeaseMonths(a.leaseMonths);
    setStartDate(a.startDate);
    setNoticePeriodDays(a.noticePeriodDays);
    setEscalationPct(a.escalationPct);
    setLateFeePerDay(a.lateFeePerDay);
    setMeterReadingElec(a.meterReadingElec || '');
    setJurisdictionDistrict(a.jurisdictionDistrict);
    setCustomClauses(a.customClauses || '');
    setSubView('agreement');
  };

  const lightInputClass =
    'mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[13px] text-[#172033] placeholder:text-[#64748B]/70 focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#5146E5]/15';

  return (
    <div className="mt-6 space-y-6">
      {/* Sub-view switcher */}
      <div className="surface-architectural flex flex-col gap-4 rounded-[18px] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubView('screening')}
            className={`inline-flex items-center gap-2 rounded-[12px] px-3.5 py-2 text-[12px] font-semibold transition-all whitespace-nowrap shrink-0 ${
              subView === 'screening'
                ? 'btn-gradient-primary shadow-sm'
                : 'border border-[#E8EAF0] bg-[#FFFFFF] text-[#172033] hover:bg-[#F5F3FF]'
            }`}
          >
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            <span>Tenant Screening Checklist</span>
          </button>

          <button
            type="button"
            onClick={() => setSubView('agreement')}
            className={`inline-flex items-center gap-2 rounded-[12px] px-3.5 py-2 text-[12px] font-semibold transition-all whitespace-nowrap shrink-0 ${
              subView === 'agreement'
                ? 'btn-gradient-primary shadow-sm'
                : 'border border-[#E8EAF0] bg-[#FFFFFF] text-[#172033] hover:bg-[#F5F3FF]'
            }`}
          >
            <FileSignature className="h-4 w-4" aria-hidden="true" />
            <span>Digital Rent Agreement</span>
          </button>

          <button
            type="button"
            onClick={() => setSubView('records')}
            className={`inline-flex items-center gap-2 rounded-[12px] px-3.5 py-2 text-[12px] font-semibold transition-all whitespace-nowrap shrink-0 ${
              subView === 'records'
                ? 'btn-gradient-primary shadow-sm'
                : 'border border-[#E8EAF0] bg-[#FFFFFF] text-[#172033] hover:bg-[#F5F3FF]'
            }`}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>
              Saved Records (<span className="font-mono tabular-nums">{screenings.length + agreements.length}</span>)
            </span>
          </button>
        </div>

        <p className="text-[12px] text-[#64748B]">
          Odisha Police verification checklist &amp; ready-to-print Leave &amp; License drafts
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-[12px] font-medium ${
            feedback.type === 'success'
              ? 'border-[#0DAB9A]/30 bg-[#E6FAF7] text-[#097B6E]'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[12px] font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. TENANT SCREENING VERIFICATION CHECKLIST */}
      {subView === 'screening' && (
        <form onSubmit={handleSaveScreening} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Applicant Profile & Pre-fill */}
          <div className="surface-architectural rounded-[18px] p-5 sm:p-6 lg:col-span-5 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-[#E8EAF0] pb-3.5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#097B6E]">
                  Step 1 · Applicant Dossier
                </p>
                <h2 className="mt-0.5 font-display text-[17px] font-bold text-[#172033]">
                  Prospective Tenant Details
                </h2>
              </div>
              {editingScreeningId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingScreeningId(undefined);
                    setApplicantName('');
                    setApplicantPhone('');
                    setApplicantEmail('');
                    setIdLastFour('');
                    setEmployerOrInstitute('');
                    setScrNotes('');
                  }}
                  className="text-[12px] font-semibold text-[#5146E5] hover:underline whitespace-nowrap"
                >
                  + New Screening
                </button>
              )}
            </div>

            {enquiries.length > 0 && (
              <div className="rounded-[14px] border border-[#5146E5]/25 bg-[#F5F3FF] p-3.5">
                <label
                  htmlFor="scr-enq-import"
                  className="block text-[11px] font-bold uppercase tracking-wide text-[#5146E5]"
                >
                  Quick Import from Enquiry
                </label>
                <select
                  id="scr-enq-import"
                  value={scrEnquiryId}
                  onChange={(e) => {
                    const enq = enquiries.find((item) => item.id === e.target.value);
                    if (enq) applyEnquiryToScreening(enq);
                  }}
                  className="mt-1.5 w-full rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3 py-2 text-[12px] text-[#172033] focus:border-[#5146E5] focus:outline-none"
                >
                  <option value="">Select an enquiry to pre-fill...</option>
                  {enquiries.map((enq) => (
                    <option key={enq.id} value={enq.id}>
                      {enq.visitorName} ({enq.visitorPhone}) · {enq.propertyCode}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="scr-prop" className="block text-[12px] font-semibold text-[#172033]">
                Target Property *
              </label>
              <select
                id="scr-prop"
                required
                value={scrPropertyId}
                onChange={(e) => setScrPropertyId(e.target.value)}
                className={lightInputClass}
              >
                {properties.length === 0 && (
                  <option value="">No properties available</option>
                )}
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.propertyCode} — {p.title} ({formatINR(p.monthlyRent)}/mo)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="scr-name" className="block text-[12px] font-semibold text-[#172033]">
                  Applicant Full Name *
                </label>
                <input
                  id="scr-name"
                  type="text"
                  required
                  maxLength={100}
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="e.g. Subham Mohanty"
                  className={lightInputClass}
                />
              </div>
              <div>
                <label htmlFor="scr-phone" className="block text-[12px] font-semibold text-[#172033]">
                  Mobile Number *
                </label>
                <input
                  id="scr-phone"
                  type="tel"
                  required
                  maxLength={20}
                  value={applicantPhone}
                  onChange={(e) => setApplicantPhone(e.target.value)}
                  placeholder="e.g. 9437012345"
                  className={`${lightInputClass} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="scr-type" className="block text-[12px] font-semibold text-[#172033]">
                  Tenant Category
                </label>
                <select
                  id="scr-type"
                  value={tenantType}
                  onChange={(e) => setTenantType(e.target.value)}
                  className={lightInputClass}
                >
                  <option value="Family">Family</option>
                  <option value="Working Professional">Working Professional</option>
                  <option value="Student">Student</option>
                  <option value="Company Lease">Company Lease</option>
                  <option value="Commercial Business">Commercial Business</option>
                </select>
              </div>
              <div>
                <label htmlFor="scr-occ" className="block text-[12px] font-semibold text-[#172033]">
                  Total Occupants
                </label>
                <input
                  id="scr-occ"
                  type="number"
                  min={1}
                  max={50}
                  value={occupantsCount}
                  onChange={(e) => setOccupantsCount(Number(e.target.value) || 1)}
                  className={`${lightInputClass} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="scr-income" className="block text-[12px] font-semibold text-[#172033]">
                  Monthly Net Income (₹)
                </label>
                <input
                  id="scr-income"
                  type="number"
                  min={0}
                  max={10000000}
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(Number(e.target.value) || 0)}
                  className={`${lightInputClass} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="scr-movein" className="block text-[12px] font-semibold text-[#172033]">
                  Proposed Move-In Date
                </label>
                <input
                  id="scr-movein"
                  type="date"
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className={lightInputClass}
                />
              </div>
            </div>

            {rentToIncomeRatio !== null && (
              <div
                className={`rounded-[12px] border px-3.5 py-2.5 text-[12px] ${
                  rentToIncomeRatio <= 35
                    ? 'border-[#0DAB9A]/30 bg-[#E6FAF7] text-[#097B6E]'
                    : rentToIncomeRatio <= 50
                      ? 'border-[#F58A35]/35 bg-[#FFF2E8] text-[#C05408]'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}
              >
                <span className="font-semibold">Affordability Benchmark:</span> Property rent (
                <span className="font-mono tabular-nums">{formatINR(scrProperty?.monthlyRent || 0)}</span>) is{' '}
                <strong className="font-mono tabular-nums">{rentToIncomeRatio}%</strong> of declared monthly income.
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="scr-idtype" className="block text-[12px] font-semibold text-[#172033]">
                  ID Document Type
                </label>
                <select
                  id="scr-idtype"
                  value={idType}
                  onChange={(e) => setIdType(e.target.value as ScreeningIdType)}
                  className={lightInputClass}
                >
                  {ID_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="scr-id4" className="block text-[12px] font-semibold text-[#172033]">
                  Masked ID Last 4 Digits
                </label>
                <input
                  id="scr-id4"
                  type="text"
                  maxLength={12}
                  value={idLastFour}
                  onChange={(e) => setIdLastFour(e.target.value)}
                  placeholder="e.g. 4921"
                  className={`${lightInputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="scr-emp" className="block text-[12px] font-semibold text-[#172033]">
                Employer / Institution / Business Name
              </label>
              <input
                id="scr-emp"
                type="text"
                maxLength={140}
                value={employerOrInstitute}
                onChange={(e) => setEmployerOrInstitute(e.target.value)}
                placeholder="e.g. Infocity Bhubaneswar / KIIT / State Govt"
                className={lightInputClass}
              />
            </div>

            <div>
              <label htmlFor="scr-email" className="block text-[12px] font-semibold text-[#172033]">
                Applicant Email (Optional)
              </label>
              <input
                id="scr-email"
                type="email"
                maxLength={200}
                value={applicantEmail}
                onChange={(e) => setApplicantEmail(e.target.value)}
                placeholder="applicant@example.com"
                className={lightInputClass}
              />
            </div>
          </div>

          {/* Right Column: 8-Point Verification Checklist & Verdict */}
          <div className="surface-architectural flex flex-col justify-between rounded-[18px] p-5 sm:p-6 lg:col-span-7 space-y-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAF0] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#097B6E]">
                    Step 2 · 8-Point Screening Gate
                  </p>
                  <h3 className="mt-0.5 font-display text-[17px] font-bold text-[#172033]">
                    Tenant Verification Checklist
                  </h3>
                </div>

                <div className="text-right">
                  <p className="font-mono text-[17px] font-extrabold text-[#097B6E] tabular-nums">
                    {checklistStats.verified}/{checklistStats.total} Verified
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {checklistStats.pct}% complete
                    {checklistStats.flagged > 0 ? ` · ${checklistStats.flagged} flagged` : ''}
                  </p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E8EAF0]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A] transition-all duration-300"
                  style={{ width: `${checklistStats.pct}%` }}
                />
              </div>

              <div className="mt-4 divide-y divide-[#E8EAF0]">
                {CHECKLIST_ITEMS.map((item) => {
                  const state = checks[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="pr-2">
                        <p className="text-[13px] font-bold text-[#172033]">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">{item.hint}</p>
                      </div>

                      <div
                        role="group"
                        aria-label={item.title}
                        className="inline-flex shrink-0 items-center rounded-[10px] border border-[#E8EAF0] bg-[#F8FAFC] p-0.5"
                      >
                        {(
                          [
                            { value: 'pending', label: 'Pending' },
                            { value: 'verified', label: 'Verified' },
                            { value: 'flagged', label: 'Flagged' },
                          ] as Array<{ value: ScreeningCheckState; label: string }>
                        ).map((opt) => {
                          const active = state === opt.value;
                          let activeCls = 'text-[#64748B] hover:text-[#172033]';
                          if (active && opt.value === 'verified') {
                            activeCls = 'bg-[#0DAB9A] text-white font-bold shadow-xs';
                          } else if (active && opt.value === 'flagged') {
                            activeCls = 'bg-rose-600 text-white shadow-xs';
                          } else if (active) {
                            activeCls = 'bg-[#FFFFFF] text-[#172033] border border-[#E8EAF0] shadow-xs';
                          }
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                setChecks((prev) => ({ ...prev, [item.key]: opt.value }))
                              }
                              className={`rounded-[8px] px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${activeCls}`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E8EAF0] pt-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="scr-verdict" className="block text-[12px] font-semibold text-[#172033]">
                    Overall Screening Verdict
                  </label>
                  <select
                    id="scr-verdict"
                    value={scrStatus}
                    onChange={(e) => setScrStatus(e.target.value as TenantScreeningStatus)}
                    className={`${lightInputClass} font-semibold`}
                  >
                    <option value="in_progress">In Progress</option>
                    <option value="approved">Approved for Lease</option>
                    <option value="hold">On Hold / Needs More Docs</option>
                    <option value="rejected">Declined / Rejected</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="scr-notes" className="block text-[12px] font-semibold text-[#172033]">
                    Owner Notes / Reference Remarks
                  </label>
                  <input
                    id="scr-notes"
                    type="text"
                    maxLength={1000}
                    value={scrNotes}
                    onChange={(e) => setScrNotes(e.target.value)}
                    placeholder="e.g. Verified HR email & previous landlord feedback"
                    className={lightInputClass}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EAF0] pt-4">
              <button
                type="submit"
                disabled={saving || properties.length === 0}
                className="btn-gradient-primary inline-flex items-center gap-2 rounded-[12px] px-5 py-2.5 text-[13px] font-semibold disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{saving ? 'Saving...' : editingScreeningId ? 'Update Screening' : 'Save Screening Record'}</span>
              </button>

              <button
                type="button"
                onClick={() => handoffScreeningToAgreement()}
                className="btn-cta-orange inline-flex items-center gap-2 rounded-[12px] px-5 py-2.5 text-[13px] font-semibold"
              >
                <span>Generate Agreement</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 2. DIGITAL RENTAL AGREEMENT GENERATOR */}
      {subView === 'agreement' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Form Editor */}
          <div className="surface-architectural rounded-[18px] p-5 sm:p-6 lg:col-span-5 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-[#E8EAF0] pb-3.5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#097B6E]">
                  Odisha Rent Draft Builder
                </p>
                <h2 className="mt-0.5 font-display text-[17px] font-bold text-[#172033]">
                  Agreement Terms &amp; Parties
                </h2>
              </div>
              {editingAgreementId && (
                <button
                  type="button"
                  onClick={() => setEditingAgreementId(undefined)}
                  className="text-[12px] font-semibold text-[#5146E5] hover:underline whitespace-nowrap"
                >
                  + New Draft
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="agr-prop" className="block text-[12px] font-semibold text-[#172033]">
                  Property *
                </label>
                <select
                  id="agr-prop"
                  value={agrPropertyId}
                  onChange={(e) => applyPropertyToAgreement(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                >
                  {properties.length === 0 && <option value="">No properties</option>}
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.propertyCode} — {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="agr-type" className="block text-[12px] font-semibold text-[#172033]">
                  Agreement Format
                </label>
                <select
                  id="agr-type"
                  value={agreementType}
                  onChange={(e) => setAgreementType(e.target.value as RentalAgreementType)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                >
                  {AGREEMENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="agr-owner" className="block text-[12px] font-semibold text-[#172033]">
                  Landlord / Licensor Name *
                </label>
                <input
                  id="agr-owner"
                  type="text"
                  maxLength={120}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className={lightInputClass}
                />
              </div>
              <div>
                <label htmlFor="agr-owner-addr" className="block text-[12px] font-semibold text-[#172033]">
                  Landlord Address (Optional)
                </label>
                <input
                  id="agr-owner-addr"
                  type="text"
                  maxLength={300}
                  value={ownerAddress}
                  onChange={(e) => setOwnerAddress(e.target.value)}
                  placeholder="House/Plot & City"
                  className={lightInputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="agr-tenant" className="block text-[12px] font-semibold text-[#172033]">
                  Tenant / Licensee Name *
                </label>
                <input
                  id="agr-tenant"
                  type="text"
                  maxLength={100}
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  placeholder="Full legal name"
                  className={lightInputClass}
                />
              </div>
              <div>
                <label htmlFor="agr-tphone" className="block text-[12px] font-semibold text-[#172033]">
                  Tenant Phone *
                </label>
                <input
                  id="agr-tphone"
                  type="tel"
                  maxLength={20}
                  value={tenantPhone}
                  onChange={(e) => setTenantPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className={`${lightInputClass} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="agr-tid" className="block text-[12px] font-semibold text-[#172033]">
                  Tenant Masked ID Ref
                </label>
                <input
                  id="agr-tid"
                  type="text"
                  maxLength={80}
                  value={tenantIdRef}
                  onChange={(e) => setTenantIdRef(e.target.value)}
                  placeholder="e.g. Aadhaar ••••4921"
                  className={`${lightInputClass} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="agr-tperm" className="block text-[12px] font-semibold text-[#172033]">
                  Tenant Permanent Address
                </label>
                <input
                  id="agr-tperm"
                  type="text"
                  maxLength={300}
                  value={tenantPermanentAddress}
                  onChange={(e) => setTenantPermanentAddress(e.target.value)}
                  placeholder="Home district / PIN"
                  className={lightInputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="agr-paddr" className="block text-[12px] font-semibold text-[#172033]">
                Rented Property Full Address *
              </label>
              <input
                id="agr-paddr"
                type="text"
                maxLength={300}
                value={propertyAddress}
                onChange={(e) => setPropertyAddress(e.target.value)}
                className={lightInputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="agr-dist" className="block text-[12px] font-semibold text-[#172033]">
                  District (Odisha)
                </label>
                <select
                  id="agr-dist"
                  value={districtName}
                  onChange={(e) => {
                    setDistrictName(e.target.value);
                    setJurisdictionDistrict(e.target.value);
                  }}
                  className={lightInputClass}
                >
                  {ODISHA_DISTRICTS.map((d) => (
                    <option key={d.slug} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="agr-block" className="block text-[12px] font-semibold text-[#172033]">
                  Block / ULB
                </label>
                <input
                  id="agr-block"
                  type="text"
                  maxLength={100}
                  value={blockOrUlb}
                  onChange={(e) => setBlockOrUlb(e.target.value)}
                  placeholder="e.g. Bhubaneswar MC"
                  className={lightInputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="agr-rent" className="block text-[12px] font-semibold text-[#172033]">
                  Rent (₹/mo)
                </label>
                <input
                  id="agr-rent"
                  type="number"
                  min={0}
                  value={monthlyRent}
                  onChange={(e) => setMonthlyRent(Number(e.target.value) || 0)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] font-mono text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="agr-dep" className="block text-[12px] font-semibold text-[#172033]">
                  Deposit (₹)
                </label>
                <input
                  id="agr-dep"
                  type="number"
                  min={0}
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(Number(e.target.value) || 0)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] font-mono text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="agr-maint" className="block text-[12px] font-semibold text-[#172033]">
                  Maint. (₹)
                </label>
                <input
                  id="agr-maint"
                  type="number"
                  min={0}
                  value={maintenanceCharge}
                  onChange={(e) => setMaintenanceCharge(Number(e.target.value) || 0)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] font-mono text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="agr-months" className="block text-[12px] font-semibold text-[#172033]">
                  Months
                </label>
                <input
                  id="agr-months"
                  type="number"
                  min={1}
                  max={120}
                  value={leaseMonths}
                  onChange={(e) => setLeaseMonths(Number(e.target.value) || 11)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] font-mono text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="agr-start" className="block text-[12px] font-semibold text-[#172033]">
                  Start Date
                </label>
                <input
                  id="agr-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2 py-2 text-[12px] text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="agr-notice" className="block text-[12px] font-semibold text-[#172033]">
                  Notice (Days)
                </label>
                <input
                  id="agr-notice"
                  type="number"
                  min={0}
                  max={180}
                  value={noticePeriodDays}
                  onChange={(e) => setNoticePeriodDays(Number(e.target.value) || 0)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] font-mono text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="agr-esc" className="block text-[12px] font-semibold text-[#172033]">
                  Escalation %
                </label>
                <input
                  id="agr-esc"
                  type="number"
                  min={0}
                  max={50}
                  value={escalationPct}
                  onChange={(e) => setEscalationPct(Number(e.target.value) || 0)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] font-mono text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="agr-late" className="block text-[12px] font-semibold text-[#172033]">
                  Late Fee (₹/day)
                </label>
                <input
                  id="agr-late"
                  type="number"
                  min={0}
                  value={lateFeePerDay}
                  onChange={(e) => setLateFeePerDay(Number(e.target.value) || 0)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] font-mono text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="agr-meter" className="block text-[12px] font-semibold text-[#172033]">
                  Elec. Meter Reading
                </label>
                <input
                  id="agr-meter"
                  type="text"
                  maxLength={40}
                  value={meterReadingElec}
                  onChange={(e) => setMeterReadingElec(e.target.value)}
                  placeholder="e.g. 14280 kWh"
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] font-mono text-[#172033] placeholder:text-[#64748B]/70 focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="agr-court" className="block text-[12px] font-semibold text-[#172033]">
                  Court Jurisdiction
                </label>
                <input
                  id="agr-court"
                  type="text"
                  maxLength={60}
                  value={jurisdictionDistrict}
                  onChange={(e) => setJurisdictionDistrict(e.target.value)}
                  className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-2.5 py-2 text-[13px] text-[#172033] focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="agr-custom" className="block text-[12px] font-semibold text-[#172033]">
                Custom Clauses (Parking, Pets, Sub-letting, Painting)
              </label>
              <textarea
                id="agr-custom"
                rows={2}
                maxLength={1500}
                value={customClauses}
                onChange={(e) => setCustomClauses(e.target.value)}
                placeholder="e.g. 1 covered two-wheeler parking allotted; no structural alterations without written consent."
                className="mt-1.5 w-full rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#172033] placeholder:text-[#64748B]/70 focus:border-[#5146E5] focus:bg-[#FFFFFF] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2.5 border-t border-[#E8EAF0] pt-4">
              <button
                type="button"
                disabled={saving || properties.length === 0}
                onClick={() => handleSaveAgreement('draft')}
                className="rounded-[12px] border border-[#E8EAF0] bg-[#FFFFFF] px-4 py-2 text-[12px] font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-60"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={saving || properties.length === 0}
                onClick={() => handleSaveAgreement('finalized')}
                className="btn-gradient-primary rounded-[12px] px-4 py-2 text-[12px] font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save & Finalize Agreement'}
              </button>
            </div>
          </div>

          {/* Live Formatted Legal Document Preview inside Soft Blue Frame */}
          <div className="lg:col-span-7 space-y-3">
            <div className="surface-architectural flex flex-wrap items-center justify-between gap-2 rounded-[16px] px-4 py-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#097B6E]">
                Live Printable Document Preview
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyAgreement}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3 py-1.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F5F3FF]"
                >
                  {copiedText ? (
                    <Check className="h-3.5 w-3.5 text-[#097B6E]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#64748B]" />
                  )}
                  <span>{copiedText ? 'Copied' : 'Copy Text'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadHtmlAgreement}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-3 py-1.5 text-[12px] font-semibold text-[#172033] hover:bg-[#F5F3FF]"
                >
                  <Download className="h-3.5 w-3.5 text-[#64748B]" />
                  <span>Download (.html)</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-cta-orange inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-1.5 text-[12px] font-semibold"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save PDF</span>
                </button>
              </div>
            </div>

            <div className="rounded-[20px] border border-[#DCE7FA] bg-[#F0F6FF] p-3 sm:p-4">
              <article
                id="printable-rental-agreement"
                className="rounded-[14px] border border-[#E8EAF0] bg-[#FFFFFF] p-6 sm:p-8 text-[13px] leading-relaxed text-[#172033] shadow-sm"
              >
                <div className="border-b-2 border-[#5146E5] pb-4 text-center">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#097B6E]">
                    State of Odisha · Digital Rental Draft
                  </p>
                  <h3 className="mt-1 font-display text-[17px] font-extrabold uppercase tracking-wide text-[#172033]">
                    {agreementType}
                  </h3>
                  <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                    Executed Date: {formatReadableDate(startDate)} · District: {districtName} · Ref:{' '}
                    {agrProperty?.propertyCode || 'OD-RNT'}
                  </p>
                </div>

                <div className="mt-5 rounded-[12px] border border-[#E8EAF0] bg-[#F8FAFC] p-4 space-y-1.5 text-[12px]">
                  <p>
                    <strong className="text-[#172033]">LICENSOR / LANDLORD:</strong>{' '}
                    {ownerName || '____________________'}
                    {ownerAddress ? `, residing at ${ownerAddress}` : ''}
                  </p>
                  <p>
                    <strong className="text-[#172033]">LICENSEE / TENANT:</strong>{' '}
                    {tenantName || '____________________'} · Phone:{' '}
                    <span className="font-mono">{tenantPhone || '__________'}</span>
                    {tenantIdRef ? ` · ID Ref: ${tenantIdRef}` : ''}
                  </p>
                  {tenantPermanentAddress && (
                    <p>
                      <strong className="text-[#172033]">PERMANENT ADDRESS:</strong>{' '}
                      {tenantPermanentAddress}
                    </p>
                  )}
                  <p>
                    <strong className="text-[#172033]">RENTED PREMISES:</strong>{' '}
                    {propertyAddress || '____________________'}
                    {blockOrUlb ? `, ${blockOrUlb}` : ''}, {districtName} District, Odisha
                  </p>
                </div>

                <ol className="mt-5 list-decimal space-y-2.5 pl-5">
                  <li>
                    <strong>Tenure &amp; Occupancy:</strong> The tenancy/license shall run for{' '}
                    <strong className="font-mono">{leaseMonths} months</strong> commencing on{' '}
                    <strong>{formatReadableDate(startDate)}</strong> and ending on{' '}
                    <strong>{leaseEndDateLabel || 'term completion'}</strong>, strictly for{' '}
                    {agreementType === 'Commercial Shop / Office Lease'
                      ? 'lawful commercial/office use'
                      : 'residential use only'}
                    .
                  </li>
                  <li>
                    <strong>Monthly Rent &amp; Maintenance:</strong> The Tenant shall pay a monthly
                    rent of <strong className="font-mono">{formatINR(monthlyRent)}</strong>
                    {maintenanceCharge > 0 ? (
                      <>
                        {' '}
                        plus <strong className="font-mono">{formatINR(maintenanceCharge)}</strong>{' '}
                        monthly maintenance
                      </>
                    ) : null}{' '}
                    on or before the 5th day of every calendar month. Delay beyond 7 days attracts a
                    late fee of <strong className="font-mono">{formatINR(lateFeePerDay)}</strong> per
                    day.
                  </li>
                  <li>
                    <strong>Security Deposit:</strong> The Tenant has agreed to place an
                    interest-free refundable security deposit of{' '}
                    <strong className="font-mono">{formatINR(securityDeposit)}</strong>, refundable at
                    handover of keys after adjusting any unpaid utility bills or damages beyond normal
                    wear and tear.
                  </li>
                  <li>
                    <strong>Odisha DISCOM Electricity &amp; Water:</strong> Electricity (TPCODL /
                    TPNODL / TPSODL / TPWODL) and water charges shall be settled on actuals per meter
                    reading
                    {meterReadingElec ? (
                      <>
                        {' '}
                        (opening meter reading recorded at{' '}
                        <strong className="font-mono">{meterReadingElec}</strong>)
                      </>
                    ) : null}
                    .
                  </li>
                  <li>
                    <strong>Notice Period &amp; Renewal:</strong> Either party may terminate this
                    agreement by providing{' '}
                    <strong className="font-mono">{noticePeriodDays} days</strong> prior written
                    notice. Mutual extension beyond {leaseMonths} months shall carry an annual
                    escalation of <strong className="font-mono">{escalationPct}%</strong>.
                  </li>
                  <li>
                    <strong>Odisha Police Tenant Intimation:</strong> Both parties agree to complete
                    identity verification on the Odisha Police Citizen Portal / local police station
                    prior to key handover.
                  </li>
                  <li>
                    <strong>Jurisdiction:</strong> All disputes arising from this agreement shall fall
                    within the exclusive jurisdiction of the civil courts of{' '}
                    <strong>{jurisdictionDistrict || districtName}</strong>, Odisha.
                  </li>
                  {customClauses.trim() && (
                    <li>
                      <strong>Special Clauses:</strong> {customClauses.trim()}
                    </li>
                  )}
                </ol>

                <div className="mt-10 grid grid-cols-2 gap-8 border-t border-[#E8EAF0] pt-6 text-[12px]">
                  <div>
                    <div className="h-10 border-b border-dashed border-slate-400" />
                    <p className="mt-2 font-bold text-[#172033]">Signature of Landlord / Licensor</p>
                    <p className="text-[#64748B]">{ownerName || 'Property Owner'}</p>
                  </div>
                  <div>
                    <div className="h-10 border-b border-dashed border-slate-400" />
                    <p className="mt-2 font-bold text-[#172033]">Signature of Tenant / Licensee</p>
                    <p className="text-[#64748B]">{tenantName || 'Incoming Tenant'}</p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      )}

      {/* 3. SAVED SCREENINGS & AGREEMENTS */}
      {subView === 'records' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Saved Tenant Screenings */}
          <div className="surface-architectural rounded-[18px] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E8EAF0] pb-3.5">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-[#0DAB9A]" />
                <h3 className="font-display text-[16px] font-bold text-[#172033]">
                  Tenant Screening Records (<span className="font-mono tabular-nums">{screenings.length}</span>)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSubView('screening')}
                className="text-[12px] font-semibold text-[#5146E5] hover:underline"
              >
                + New Screening
              </button>
            </div>

            {screenings.length === 0 ? (
              <p className="mt-6 text-center text-[12px] text-[#64748B]">
                No screening checklists saved yet. Verify an applicant and save it here.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {screenings.map((s) => {
                  const verifiedCount = [
                    s.govIdChecked,
                    s.incomeProofChecked,
                    s.employmentChecked,
                    s.addressRefChecked,
                    s.policeIntimationChecked,
                    s.occupantsVerified,
                    s.depositAgreed,
                    s.moveInChecklistReady,
                  ].filter((v) => v === 'verified').length;
                  return (
                    <div
                      key={s.id}
                      className="rounded-[14px] border border-[#E8EAF0] bg-[#F8FAFC] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-[14px] font-bold text-[#172033]">{s.applicantName}</p>
                          <p className="font-mono text-[11px] text-[#64748B]">
                            {s.applicantPhone} · {s.propertyCode}
                          </p>
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                            s.status === 'approved'
                              ? 'bg-[#E6FAF7] text-[#097B6E]'
                              : s.status === 'rejected'
                                ? 'bg-rose-50 text-rose-700'
                                : s.status === 'hold'
                                  ? 'bg-[#FFF2E8] text-[#C05408]'
                                  : 'bg-[#F5F3FF] text-[#5146E5]'
                          }`}
                        >
                          {s.status.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#64748B]">
                        <span>
                          {verifiedCount}/8 checks verified · {s.tenantType} ({s.occupantsCount})
                        </span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {formatTimestamp(s.updatedAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => loadScreeningForEdit(s)}
                          className="rounded-[10px] border border-[#E8EAF0] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-semibold text-[#172033] hover:bg-[#F5F3FF]"
                        >
                          Edit Checklist
                        </button>
                        <button
                          type="button"
                          onClick={() => handoffScreeningToAgreement(s)}
                          className="btn-gradient-primary inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1 text-[11px] font-semibold"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Create Agreement</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteOwnerTenantScreening(s.id);
                            await onRefresh();
                          }}
                          className="inline-flex items-center gap-1 rounded-[10px] border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Saved Rental Agreements */}
          <div className="surface-architectural rounded-[18px] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#E8EAF0] pb-3.5">
              <div className="flex items-center gap-2">
                <FileSignature className="h-4 w-4 text-[#F58A35]" />
                <h3 className="font-display text-[16px] font-bold text-[#172033]">
                  Digital Rental Agreements (<span className="font-mono tabular-nums">{agreements.length}</span>)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSubView('agreement')}
                className="text-[12px] font-semibold text-[#5146E5] hover:underline"
              >
                + New Agreement
              </button>
            </div>

            {agreements.length === 0 ? (
              <p className="mt-6 text-center text-[12px] text-[#64748B]">
                No digital rental agreements saved yet. Generate a customized Odisha agreement draft.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {agreements.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-[14px] border border-[#E8EAF0] bg-[#F8FAFC] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[14px] font-bold text-[#172033]">
                          {a.tenantName} · <span className="font-mono tabular-nums text-[#097B6E]">{formatINR(a.monthlyRent)}/mo</span>
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {a.agreementType} · {a.districtName} ({a.propertyCode})
                        </p>
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                          a.status === 'finalized'
                            ? 'bg-[#E6FAF7] text-[#097B6E]'
                            : 'bg-[#FFF2E8] text-[#C05408]'
                        }`}
                      >
                        {a.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#64748B]">
                      <span>
                        {a.leaseMonths} months from {formatReadableDate(a.startDate)} · Deposit{' '}
                        <span className="font-mono tabular-nums">{formatINR(a.securityDeposit)}</span>
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {formatTimestamp(a.updatedAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => loadAgreementForEdit(a)}
                        className="btn-gradient-primary inline-flex items-center gap-1 rounded-[10px] px-2.5 py-1 text-[11px] font-semibold"
                      >
                        <Printer className="h-3 w-3" aria-hidden="true" />
                        <span>Open / Print</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteOwnerRentalAgreement(a.id);
                          await onRefresh();
                        }}
                        className="inline-flex items-center gap-1 rounded-[10px] border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
