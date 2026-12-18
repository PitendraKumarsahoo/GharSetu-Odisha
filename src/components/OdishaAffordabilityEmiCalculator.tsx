import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  Droplets,
  Flame,
  Info,
  Landmark,
  RotateCcw,
  TrendingUp,
  Users,
  Wifi,
  Zap,
} from 'lucide-react';
import { ODISHA_DISTRICTS } from '../data/odishaGeography';
import {
  computeOdishaUtilityBreakdown,
  estimateOdishaElectricityBill,
  getOdishaDistrictCostProfile,
  UTILITY_PROFILE_META,
  UtilityUsageProfile,
} from '../data/odishaUtilityPresets';
import { formatINR } from '../lib/marketplaceService';
import { PropertyListing } from '../types/marketplace';

interface OdishaAffordabilityEmiCalculatorProps {
  property?: PropertyListing;
  defaultDistrictSlug?: string;
}

type CalculatorTab = 'rent' | 'emi' | 'yield';

const LEASE_TERM_OPTIONS = [6, 11, 12, 24] as const;
const TENURE_OPTIONS = [10, 15, 20, 25, 30] as const;
const DOWN_PAYMENT_OPTIONS = [10, 15, 20, 25, 30] as const;

function inferUsageProfile(property?: PropertyListing): UtilityUsageProfile {
  if (!property) return 'family_standard';
  if (property.category === 'commercial') return 'commercial';
  if (property.propertyType === 'PG' || property.propertyType === 'Room') return 'single';
  const amenitiesJoined = (property.amenities || []).join(' ').toLowerCase();
  if (amenitiesJoined.includes('ac') || (property.bedrooms && property.bedrooms >= 3)) {
    return 'family_ac';
  }
  return 'family_standard';
}

function inferPropertyValue(property: PropertyListing | undefined, districtSlug: string): number {
  if (property) {
    const rent = Math.max(2000, property.monthlyRent || 10000);
    const targetYield = property.category === 'commercial' ? 0.06 : 0.036;
    const raw = (rent * 12) / targetYield;
    return Math.max(800000, Math.round(raw / 100000) * 100000);
  }
  const prof = getOdishaDistrictCostProfile(districtSlug);
  return Math.max(1500000, Math.round((prof.typicalSqFtPrice * 1050) / 100000) * 100000);
}

function formatCompactINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  if (Math.abs(amount) >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (Math.abs(amount) >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return formatINR(Math.round(amount));
}

interface AmortizationMilestone {
  year: number;
  principalPaid: number;
  interestPaid: number;
  closingBalance: number;
}

function computeLoanAmortization(
  principal: number,
  annualRatePct: number,
  tenureYears: number
): {
  emi: number;
  totalPayment: number;
  totalInterest: number;
  year1Principal: number;
  year1Interest: number;
  milestones: AmortizationMilestone[];
} {
  const P = Math.max(0, principal);
  const months = Math.max(12, Math.round(tenureYears * 12));
  const monthlyRate = Math.max(0, annualRatePct) / 12 / 100;

  if (P === 0) {
    return {
      emi: 0,
      totalPayment: 0,
      totalInterest: 0,
      year1Principal: 0,
      year1Interest: 0,
      milestones: [],
    };
  }

  let emi = 0;
  if (monthlyRate === 0) {
    emi = P / months;
  } else {
    const factor = Math.pow(1 + monthlyRate, months);
    emi = (P * monthlyRate * factor) / (factor - 1);
  }

  let balance = P;
  let cumPrincipal = 0;
  let cumInterest = 0;
  let year1Principal = 0;
  let year1Interest = 0;

  const targetYears = new Set<number>([1, 5, 10, 15, tenureYears].filter((y) => y >= 1 && y <= tenureYears));
  const milestones: AmortizationMilestone[] = [];

  for (let m = 1; m <= months; m++) {
    const interest = balance * monthlyRate;
    const principalComp = Math.min(balance, emi - interest);
    balance = Math.max(0, balance - principalComp);
    cumPrincipal += principalComp;
    cumInterest += interest;

    if (m <= 12) {
      year1Principal += principalComp;
      year1Interest += interest;
    }

    if (m % 12 === 0) {
      const yr = m / 12;
      if (targetYears.has(yr)) {
        milestones.push({
          year: yr,
          principalPaid: cumPrincipal,
          interestPaid: cumInterest,
          closingBalance: balance,
        });
      }
    }
  }

  return {
    emi,
    totalPayment: emi * months,
    totalInterest: Math.max(0, emi * months - P),
    year1Principal,
    year1Interest,
    milestones,
  };
}

export const OdishaAffordabilityEmiCalculator: React.FC<OdishaAffordabilityEmiCalculatorProps> = ({
  property,
  defaultDistrictSlug = 'khordha',
}) => {
  const initialDistrict = property?.districtSlug || defaultDistrictSlug;
  const initialProfile = useMemo(() => inferUsageProfile(property), [property]);
  const initialDistrictCost = useMemo(
    () => getOdishaDistrictCostProfile(initialDistrict),
    [initialDistrict]
  );

  const electricityIncluded = property?.electricityArrangement === 'Included';
  const waterIncluded = property?.waterCharge === 'Included';

  const initialRent = property ? Math.max(0, property.monthlyRent || 0) : initialDistrictCost.typical2BhkRent;
  const initialMaint = property ? Math.max(0, property.maintenanceCharge || 0) : 1000;
  const initialDeposit = property ? Math.max(0, property.securityDeposit || 0) : initialRent * 2;
  const initialBrokerage = property?.brokerageApplicable ? Math.max(0, property.brokerageAmount || 0) : 0;
  const initialLeaseMonths =
    property?.minRentalPeriodMonths && [6, 11, 12, 24].includes(property.minRentalPeriodMonths)
      ? property.minRentalPeriodMonths
      : 11;

  const initialPreset = useMemo(
    () =>
      computeOdishaUtilityBreakdown({
        districtSlug: initialDistrict,
        profile: initialProfile,
        electricityIncluded,
        waterIncluded,
      }),
    [initialDistrict, initialProfile, electricityIncluded, waterIncluded]
  );

  const initialIncome = useMemo(() => {
    const outflow = initialRent + initialMaint + initialPreset.total;
    return Math.max(25000, Math.round((outflow * 3.4) / 1000) * 1000);
  }, [initialRent, initialMaint, initialPreset.total]);

  const initialPropertyValue = useMemo(
    () => inferPropertyValue(property, initialDistrict),
    [property, initialDistrict]
  );

  // Shared & District Localization State
  const [activeTab, setActiveTab] = useState<CalculatorTab>('rent');
  const [districtSlug, setDistrictSlug] = useState<string>(initialDistrict);
  const [usageProfile, setUsageProfile] = useState<UtilityUsageProfile>(initialProfile);

  // Rent & Utility Inputs
  const [monthlyRentInput, setMonthlyRentInput] = useState<number>(initialRent);
  const [maintenanceInput, setMaintenanceInput] = useState<number>(initialMaint);
  const [depositInput, setDepositInput] = useState<number>(initialDeposit);
  const [electricityUnits, setElectricityUnits] = useState<number>(initialPreset.electricityUnits);
  const [electricityBill, setElectricityBill] = useState<number>(initialPreset.electricity);
  const [waterBill, setWaterBill] = useState<number>(initialPreset.water);
  const [gasBill, setGasBill] = useState<number>(initialPreset.cookingGas);
  const [broadbandBill, setBroadbandBill] = useState<number>(initialPreset.broadbandAndBackup);
  const [monthlyIncome, setMonthlyIncome] = useState<number>(initialIncome);
  const [splitCount, setSplitCount] = useState<number>(1);
  const [leaseMonths, setLeaseMonths] = useState<number>(initialLeaseMonths);

  // EMI Inputs
  const [purchasePrice, setPurchasePrice] = useState<number>(initialPropertyValue);
  const [downPaymentPct, setDownPaymentPct] = useState<number>(20);
  const [interestRatePct, setInterestRatePct] = useState<number>(8.65);
  const [tenureYears, setTenureYears] = useState<number>(20);
  const [womenCoApplicant, setWomenCoApplicant] = useState<boolean>(false);

  // Landlord Yield Inputs
  const [occupancyMonths, setOccupancyMonths] = useState<number>(11);
  const [annualTaxRepairs, setAnnualTaxRepairs] = useState<number>(() =>
    Math.max(3000, Math.round((initialRent * 0.6) / 500) * 500)
  );

  // Sync if property prop switches
  useEffect(() => {
    const nextDist = property?.districtSlug || defaultDistrictSlug;
    const nextProf = inferUsageProfile(property);
    const distInfo = getOdishaDistrictCostProfile(nextDist);
    const nextRent = property ? Math.max(0, property.monthlyRent || 0) : distInfo.typical2BhkRent;
    const nextMaint = property ? Math.max(0, property.maintenanceCharge || 0) : 1000;
    const nextDep = property ? Math.max(0, property.securityDeposit || 0) : nextRent * 2;
    const nextUtilities = computeOdishaUtilityBreakdown({
      districtSlug: nextDist,
      profile: nextProf,
      electricityIncluded: property?.electricityArrangement === 'Included',
      waterIncluded: property?.waterCharge === 'Included',
    });

    setDistrictSlug(nextDist);
    setUsageProfile(nextProf);
    setMonthlyRentInput(nextRent);
    setMaintenanceInput(nextMaint);
    setDepositInput(nextDep);
    setElectricityUnits(nextUtilities.electricityUnits);
    setElectricityBill(nextUtilities.electricity);
    setWaterBill(nextUtilities.water);
    setGasBill(nextUtilities.cookingGas);
    setBroadbandBill(nextUtilities.broadbandAndBackup);
    setMonthlyIncome(
      Math.max(25000, Math.round(((nextRent + nextMaint + nextUtilities.total) * 3.4) / 1000) * 1000)
    );
    setSplitCount(1);
    setPurchasePrice(inferPropertyValue(property, nextDist));
    setAnnualTaxRepairs(Math.max(3000, Math.round((nextRent * 0.6) / 500) * 500));
  }, [property?.id, defaultDistrictSlug]);

  const districtProfile = useMemo(() => getOdishaDistrictCostProfile(districtSlug), [districtSlug]);

  const applyRegionalUtilityPreset = (targetDistrict: string, targetProfile: UtilityUsageProfile) => {
    const next = computeOdishaUtilityBreakdown({
      districtSlug: targetDistrict,
      profile: targetProfile,
      electricityIncluded: Boolean(property && property.districtSlug === targetDistrict && electricityIncluded),
      waterIncluded: Boolean(property && property.districtSlug === targetDistrict && waterIncluded),
    });
    setElectricityUnits(next.electricityUnits);
    setElectricityBill(next.electricity);
    setWaterBill(next.water);
    setGasBill(next.cookingGas);
    setBroadbandBill(next.broadbandAndBackup);
  };

  const handleDistrictChange = (newSlug: string) => {
    setDistrictSlug(newSlug);
    applyRegionalUtilityPreset(newSlug, usageProfile);
    if (!property) {
      const distBench = getOdishaDistrictCostProfile(newSlug);
      setMonthlyRentInput(distBench.typical2BhkRent);
      setDepositInput(distBench.typical2BhkRent * 2);
      setPurchasePrice(inferPropertyValue(undefined, newSlug));
    }
  };

  const handleUsageProfileChange = (newProfile: UtilityUsageProfile) => {
    setUsageProfile(newProfile);
    applyRegionalUtilityPreset(districtSlug, newProfile);
  };

  const handleUnitsChange = (units: number) => {
    const clamped = Math.max(0, Math.min(2500, units));
    setElectricityUnits(clamped);
    setElectricityBill(estimateOdishaElectricityBill(clamped, usageProfile, districtProfile.discom.code));
  };

  const handleReset = () => {
    const baseDist = property?.districtSlug || defaultDistrictSlug;
    const baseProf = inferUsageProfile(property);
    setDistrictSlug(baseDist);
    setUsageProfile(baseProf);
    applyRegionalUtilityPreset(baseDist, baseProf);
    setMonthlyRentInput(initialRent);
    setMaintenanceInput(initialMaint);
    setDepositInput(initialDeposit);
    setMonthlyIncome(initialIncome);
    setSplitCount(1);
    setLeaseMonths(initialLeaseMonths);
    setPurchasePrice(initialPropertyValue);
    setDownPaymentPct(20);
    setInterestRatePct(8.65);
    setTenureYears(20);
    setWomenCoApplicant(false);
    setOccupancyMonths(11);
    setAnnualTaxRepairs(Math.max(3000, Math.round((initialRent * 0.6) / 500) * 500));
  };

  // Core Rent + Odisha Utility Metrics
  const rentMetrics = useMemo(() => {
    const safeSplit = Math.max(1, Math.min(8, splitCount));
    const safeIncome = Math.max(1, monthlyIncome);
    const totalRegionalUtilities =
      Math.max(0, electricityBill) +
      Math.max(0, waterBill) +
      Math.max(0, gasBill) +
      Math.max(0, broadbandBill);
    const totalMonthlyOutflow =
      Math.max(0, monthlyRentInput) + Math.max(0, maintenanceInput) + totalRegionalUtilities;

    const perPersonMonthly = totalMonthlyOutflow / safeSplit;
    const moveInUpfront =
      Math.max(0, monthlyRentInput) +
      Math.max(0, maintenanceInput) +
      Math.max(0, depositInput) +
      initialBrokerage;
    const moveInPerPerson = moveInUpfront / safeSplit;
    const ratioPct = (perPersonMonthly / safeIncome) * 100;
    const recommendedIncome = Math.ceil(perPersonMonthly / 0.3 / 500) * 500;
    const leaseNonRefundableTotal = totalMonthlyOutflow * leaseMonths + initialBrokerage;
    const rentPerSqFt =
      property?.areaSqFt && property.areaSqFt > 0 ? monthlyRentInput / property.areaSqFt : null;

    const rentPct = totalMonthlyOutflow > 0 ? (monthlyRentInput / totalMonthlyOutflow) * 100 : 100;
    const maintPct = totalMonthlyOutflow > 0 ? (maintenanceInput / totalMonthlyOutflow) * 100 : 0;
    const utilPct = totalMonthlyOutflow > 0 ? (totalRegionalUtilities / totalMonthlyOutflow) * 100 : 0;

    let status: 'comfortable' | 'manageable' | 'stretched' = 'comfortable';
    if (ratioPct > 40) status = 'stretched';
    else if (ratioPct > 30) status = 'manageable';

    return {
      safeSplit,
      totalRegionalUtilities,
      totalMonthlyOutflow,
      perPersonMonthly,
      moveInUpfront,
      moveInPerPerson,
      ratioPct,
      recommendedIncome,
      leaseNonRefundableTotal,
      rentPerSqFt,
      rentPct,
      maintPct,
      utilPct,
      status,
    };
  }, [
    splitCount,
    monthlyIncome,
    electricityBill,
    waterBill,
    gasBill,
    broadbandBill,
    monthlyRentInput,
    maintenanceInput,
    depositInput,
    initialBrokerage,
    leaseMonths,
    property?.areaSqFt,
  ]);

  // Home Loan EMI & Odisha Closing Cost Metrics
  const emiMetrics = useMemo(() => {
    const safePrice = Math.max(200000, purchasePrice);
    const downPaymentAmount = Math.round((safePrice * downPaymentPct) / 100);
    const loanAmount = Math.max(0, safePrice - downPaymentAmount);

    // Odisha stamp duty: 5% standard (4% women co-applicant concession) + 2% registration fee
    const stampDutyRate = womenCoApplicant ? 0.04 : 0.05;
    const registrationRate = 0.02;
    const odishaStampAndReg = Math.round(safePrice * (stampDutyRate + registrationRate));
    const totalUpfrontPurchaseCash = downPaymentAmount + odishaStampAndReg;

    const amort = computeLoanAmortization(loanAmount, interestRatePct, tenureYears);
    const totalOwnerMonthly =
      amort.emi + Math.max(0, maintenanceInput) + rentMetrics.totalRegionalUtilities;
    const monthlyEmiDeltaVsRent = totalOwnerMonthly - rentMetrics.totalMonthlyOutflow;
    const foirRatioPct = (totalOwnerMonthly / Math.max(1, monthlyIncome)) * 100;
    const interestSharePct =
      amort.totalPayment > 0 ? (amort.totalInterest / amort.totalPayment) * 100 : 0;

    return {
      safePrice,
      downPaymentAmount,
      loanAmount,
      stampDutyRate,
      odishaStampAndReg,
      totalUpfrontPurchaseCash,
      totalOwnerMonthly,
      monthlyEmiDeltaVsRent,
      foirRatioPct,
      interestSharePct,
      ...amort,
    };
  }, [
    purchasePrice,
    downPaymentPct,
    womenCoApplicant,
    interestRatePct,
    tenureYears,
    maintenanceInput,
    rentMetrics.totalRegionalUtilities,
    rentMetrics.totalMonthlyOutflow,
    monthlyIncome,
  ]);

  // Landlord Yield + EMI Debt Coverage
  const landlordMetrics = useMemo(() => {
    const safeValue = Math.max(200000, purchasePrice);
    const safeRent = Math.max(0, monthlyRentInput);
    const safeOcc = Math.max(1, Math.min(12, occupancyMonths));
    const grossAnnualRent = safeRent * 12;
    const effectiveAnnualRent = safeRent * safeOcc;
    const annualExpenses = Math.max(0, maintenanceInput) * 12 + Math.max(0, annualTaxRepairs);
    const netAnnualIncome = effectiveAnnualRent - annualExpenses;
    const netMonthlyRent = netAnnualIncome / 12;

    const grossYieldPct = (grossAnnualRent / safeValue) * 100;
    const netYieldPct = (netAnnualIncome / safeValue) * 100;
    const paybackYears = netAnnualIncome > 0 ? safeValue / netAnnualIncome : null;
    const emiCoveragePct = emiMetrics.emi > 0 ? (netMonthlyRent / emiMetrics.emi) * 100 : 100;

    return {
      grossAnnualRent,
      effectiveAnnualRent,
      annualExpenses,
      netAnnualIncome,
      netMonthlyRent,
      grossYieldPct,
      netYieldPct,
      paybackYears,
      emiCoveragePct,
    };
  }, [purchasePrice, monthlyRentInput, occupancyMonths, maintenanceInput, annualTaxRepairs, emiMetrics.emi]);

  const statusVisual =
    rentMetrics.status === 'comfortable'
      ? {
          label: 'Comfortable Budget Fit',
          detail: 'Housing + Odisha utilities stay under the 30% net income benchmark.',
          barClass: 'bg-[#16B8A6]',
          boxClass: 'border-[#16B8A6]/30 bg-[#16B8A6]/10 text-[#0F9687]',
          Icon: CheckCircle2,
        }
      : rentMetrics.status === 'manageable'
        ? {
            label: 'Manageable (30–40% of Income)',
            detail: 'Workable if summer AC usage stays moderate or rent is shared.',
            barClass: 'bg-[#F28A35]',
            boxClass: 'border-[#F28A35]/30 bg-[#F28A35]/10 text-[#C26216]',
            Icon: Info,
          }
        : {
            label: 'Budget Stretched (>40% of Income)',
            detail: 'Rent and regional utilities exceed 40% of income; consider splitting or negotiating.',
            barClass: 'bg-[#F28A35]',
            boxClass: 'border-rose-200 bg-rose-50 text-rose-800',
            Icon: AlertTriangle,
          };

  const StatusIcon = statusVisual.Icon;

  return (
    <section
      aria-labelledby="odisha-calc-heading"
      className="surface-architectural overflow-hidden rounded-[16px]"
    >
      {/* Header Strip */}
      <div className="flex flex-col gap-3 border-b border-[#17233D]/10 bg-[#F7F8FE] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4169F5] to-[#7955E8] text-white shadow-xs">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="odisha-calc-heading" className="font-display text-[17px] font-bold text-[#17233D]">
              Odisha Rent Affordability &amp; EMI Breakdown
            </h2>
            <p className="text-[12px] text-[#718096]">
              {districtProfile.districtName} ({districtProfile.discom.code} tariff zone) &middot;{' '}
              {districtProfile.waterSupplier} &middot; {districtProfile.gasSupplier}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div
            role="tablist"
            aria-label="Calculator mode"
            className="inline-flex rounded-xl bg-[#F1F2FC] border border-[#17233D]/10 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'rent'}
              onClick={() => setActiveTab('rent')}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'rent'
                  ? 'bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white shadow-xs'
                  : 'text-[#17233D] hover:text-[#4169F5]'
              }`}
            >
              Rent &amp; Utilities
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'emi'}
              onClick={() => setActiveTab('emi')}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'emi'
                  ? 'bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white shadow-xs'
                  : 'text-[#17233D] hover:text-[#4169F5]'
              }`}
            >
              Loan EMI
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'yield'}
              onClick={() => setActiveTab('yield')}
              className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'yield'
                  ? 'bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white shadow-xs'
                  : 'text-[#17233D] hover:text-[#4169F5]'
              }`}
            >
              Landlord Yield
            </button>
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset all inputs to regional defaults"
            aria-label="Reset calculator to defaults"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#17233D]/12 bg-white text-[#718096] hover:bg-[#F1F2FC] hover:text-[#17233D] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Regional Localization Selector Strip */}
      <div className="border-b border-[#17233D]/10 bg-white px-5 py-3.5 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="odisha-calc-district" className="text-[12px] font-semibold text-[#718096]">
                Odisha District
              </label>
              <select
                id="odisha-calc-district"
                value={districtSlug}
                onChange={(e) => handleDistrictChange(e.target.value)}
                className="rounded-lg border border-[#17233D]/15 bg-[#F7F8FE] px-2.5 py-1.5 text-[12px] font-semibold text-[#17233D] focus:border-[#4169F5] focus:outline-none"
              >
                {ODISHA_DISTRICTS.map((d) => (
                  <option key={d.slug} value={d.slug}>
                    {d.name} ({d.region})
                  </option>
                ))}
              </select>
            </div>
            <span className="hidden text-[#17233D]/25 sm:inline">|</span>
            <p className="text-[12px] text-[#718096]">
              Power Grid: <strong className="text-[#17233D]">{districtProfile.discom.code}</strong>{' '}
              ({districtProfile.discom.zoneLabel})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(UTILITY_PROFILE_META) as UtilityUsageProfile[]).map((key) => {
              const meta = UTILITY_PROFILE_META[key];
              const active = usageProfile === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleUsageProfileChange(key)}
                  className={`rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#16B8A6] text-white'
                      : 'border border-[#17233D]/10 bg-[#F7F8FE] text-[#17233D] hover:bg-white hover:border-[#4169F5]'
                  }`}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Calculator Body */}
      <div className="p-5 sm:p-6">
        {activeTab === 'rent' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Inputs & Itemized Regional Utilities */}
            <div className="space-y-4 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="calc-net-income" className="text-[12px] font-semibold text-[#17233D]">
                    Monthly Net Household Income (₹)
                  </label>
                  <span className="font-mono text-[12px] font-bold text-[#4169F5] tabular-nums">
                    {formatINR(monthlyIncome)}
                  </span>
                </div>
                <input
                  id="calc-net-income"
                  type="number"
                  min={5000}
                  step={1000}
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(Math.max(1000, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
                <input
                  type="range"
                  aria-label="Adjust monthly household net income"
                  min={12000}
                  max={250000}
                  step={2000}
                  value={Math.min(250000, Math.max(12000, monthlyIncome))}
                  onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                  className="mt-2 w-full accent-[#4169F5]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="calc-base-rent" className="block text-[12px] font-semibold text-[#17233D]">
                    Monthly Rent (₹)
                  </label>
                  <input
                    id="calc-base-rent"
                    type="number"
                    min={0}
                    step={500}
                    value={monthlyRentInput}
                    onChange={(e) => setMonthlyRentInput(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="calc-maint" className="block text-[12px] font-semibold text-[#17233D]">
                    Society / Maint. (₹)
                  </label>
                  <input
                    id="calc-maint"
                    type="number"
                    min={0}
                    step={100}
                    value={maintenanceInput}
                    onChange={(e) => setMaintenanceInput(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="calc-deposit" className="block text-[12px] font-semibold text-[#17233D]">
                    Security Deposit (₹)
                  </label>
                  <input
                    id="calc-deposit"
                    type="number"
                    min={0}
                    step={1000}
                    value={depositInput}
                    onChange={(e) => setDepositInput(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Odisha Regional Utility Estimates */}
              <div className="rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[12px] font-bold text-[#17233D]">
                      Odisha Regional Utility Estimates ({districtProfile.districtName})
                    </p>
                    <p className="text-[11px] text-[#718096]">
                      {UTILITY_PROFILE_META[usageProfile].notes}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyRegionalUtilityPreset(districtSlug, usageProfile)}
                    className="text-[11px] font-semibold text-[#4169F5] hover:text-[#F28A35] hover:underline"
                  >
                    Apply {districtProfile.discom.code} Preset
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-[12px] text-[#17233D]">
                      <label htmlFor="calc-elec-units" className="inline-flex items-center gap-1 font-medium">
                        <Zap className="h-3.5 w-3.5 text-[#F28A35]" aria-hidden="true" />
                        {districtProfile.discom.code} Units (kWh)
                      </label>
                      <span className="font-mono font-semibold text-[#17233D] tabular-nums">
                        {formatINR(electricityBill)}/mo
                      </span>
                    </div>
                    <input
                      id="calc-elec-units"
                      type="number"
                      min={0}
                      max={2500}
                      step={25}
                      value={electricityUnits}
                      onChange={(e) => handleUnitsChange(Number(e.target.value) || 0)}
                      className="mt-1 w-full rounded-lg border border-[#17233D]/12 bg-white px-2.5 py-1.5 text-[12px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="calc-water-bill"
                      className="flex items-center gap-1 text-[12px] font-medium text-[#17233D]"
                    >
                      <Droplets className="h-3.5 w-3.5 text-[#4169F5]" aria-hidden="true" />
                      {districtProfile.waterSupplier.split('/')[0].trim()} Water (₹)
                    </label>
                    <input
                      id="calc-water-bill"
                      type="number"
                      min={0}
                      step={50}
                      value={waterBill}
                      onChange={(e) => setWaterBill(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-lg border border-[#17233D]/12 bg-white px-2.5 py-1.5 text-[12px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="calc-gas-bill"
                      className="flex items-center gap-1 text-[12px] font-medium text-[#17233D]"
                    >
                      <Flame className="h-3.5 w-3.5 text-[#F28A35]" aria-hidden="true" />
                      {districtProfile.gasSupplier} (₹)
                    </label>
                    <input
                      id="calc-gas-bill"
                      type="number"
                      min={0}
                      step={50}
                      value={gasBill}
                      onChange={(e) => setGasBill(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-lg border border-[#17233D]/12 bg-white px-2.5 py-1.5 text-[12px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="calc-wifi-bill"
                      className="flex items-center gap-1 text-[12px] font-medium text-[#17233D]"
                    >
                      <Wifi className="h-3.5 w-3.5 text-[#16B8A6]" aria-hidden="true" />
                      Fiber Broadband &amp; Backup (₹)
                    </label>
                    <input
                      id="calc-wifi-bill"
                      type="number"
                      min={0}
                      step={50}
                      value={broadbandBill}
                      onChange={(e) => setBroadbandBill(Math.max(0, Number(e.target.value) || 0))}
                      className="mt-1 w-full rounded-lg border border-[#17233D]/12 bg-white px-2.5 py-1.5 text-[12px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="calc-split-earners" className="block text-[12px] font-semibold text-[#17233D]">
                    Split With (Earners / Roommates)
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease split count"
                      onClick={() => setSplitCount((s) => Math.max(1, s - 1))}
                      className="h-9 w-9 rounded-lg border border-[#17233D]/12 bg-[#F7F8FE] text-[14px] font-bold text-[#17233D] hover:bg-white"
                    >
                      −
                    </button>
                    <div
                      id="calc-split-earners"
                      className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#17233D]/10 bg-white px-3 text-[13px] font-semibold text-[#17233D] tabular-nums"
                    >
                      <Users className="h-3.5 w-3.5 text-[#718096]" aria-hidden="true" />
                      <span>{splitCount}</span>
                    </div>
                    <button
                      type="button"
                      aria-label="Increase split count"
                      onClick={() => setSplitCount((s) => Math.min(8, s + 1))}
                      className="h-9 w-9 rounded-lg border border-[#17233D]/12 bg-[#F7F8FE] text-[14px] font-bold text-[#17233D] hover:bg-white"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] font-semibold text-[#17233D]">
                    Planned Lease Term
                  </span>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {LEASE_TERM_OPTIONS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setLeaseMonths(m)}
                        className={`rounded-lg border py-2 text-[12px] font-semibold transition-colors tabular-nums ${
                          leaseMonths === m
                            ? 'border-transparent bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white'
                            : 'border-[#17233D]/12 bg-[#F7F8FE] text-[#17233D] hover:bg-white'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Affordability Output + Cost Composition */}
            <div className="flex flex-col justify-between rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4 sm:p-5 lg:col-span-6">
              <div>
                <div className={`flex items-start gap-2.5 rounded-[12px] border p-3.5 ${statusVisual.boxClass}`}>
                  <StatusIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[12px] font-bold">{statusVisual.label}</span>
                      <span className="font-mono text-[12px] font-bold tabular-nums">
                        ({rentMetrics.ratioPct.toFixed(1)}% of income)
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed opacity-90">
                      {statusVisual.detail}
                    </p>
                  </div>
                </div>

                {/* Income Share Bar */}
                <div className="mt-3.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#17233D]/10">
                    <div
                      className={`h-full transition-all duration-200 ${statusVisual.barClass}`}
                      style={{ width: `${Math.min(100, Math.max(4, rentMetrics.ratioPct))}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-[#718096] tabular-nums">
                    <span>0%</span>
                    <span>30% ideal cap</span>
                    <span>50%+</span>
                  </div>
                </div>

                {/* Monthly Outflow Composition Stack */}
                <div className="mt-4 border-t border-[#17233D]/10 pt-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#17233D]">Monthly Outflow Composition</span>
                    <span className="font-mono font-bold text-[#17233D] tabular-nums">
                      {formatINR(rentMetrics.totalMonthlyOutflow)}/mo
                    </span>
                  </div>
                  <div className="mt-2 flex h-3 w-full overflow-hidden rounded-lg bg-[#17233D]/10">
                    <div
                      className="bg-[#4169F5]"
                      style={{ width: `${rentMetrics.rentPct}%` }}
                      title={`Base Rent: ${formatINR(monthlyRentInput)}`}
                    />
                    <div
                      className="bg-[#7955E8]"
                      style={{ width: `${rentMetrics.maintPct}%` }}
                      title={`Maintenance: ${formatINR(maintenanceInput)}`}
                    />
                    <div
                      className="bg-[#16B8A6]"
                      style={{ width: `${rentMetrics.utilPct}%` }}
                      title={`Odisha Utilities: ${formatINR(rentMetrics.totalRegionalUtilities)}`}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#718096] tabular-nums">
                    <span>
                      <strong className="text-[#4169F5]">■</strong> Rent {formatINR(monthlyRentInput)}
                    </span>
                    <span>
                      <strong className="text-[#7955E8]">■</strong> Maint. {formatINR(maintenanceInput)}
                    </span>
                    <span>
                      <strong className="text-[#16B8A6]">■</strong> Utilities{' '}
                      {formatINR(rentMetrics.totalRegionalUtilities)}
                    </span>
                  </div>
                </div>

                {/* Key Output Numbers */}
                <dl className="mt-4 grid grid-cols-2 gap-3.5 border-t border-[#17233D]/10 pt-4">
                  <div>
                    <dt className="text-[11px] text-[#718096]">
                      {rentMetrics.safeSplit > 1 ? 'Your Monthly Share' : 'All-In Monthly Cost'}
                    </dt>
                    <dd className="mt-0.5 font-mono text-[20px] font-extrabold text-[#4169F5] tabular-nums">
                      {formatINR(Math.round(rentMetrics.perPersonMonthly))}
                    </dd>
                    {rentMetrics.safeSplit > 1 && (
                      <p className="text-[11px] text-[#718096] tabular-nums">
                        Unit total: {formatINR(rentMetrics.totalMonthlyOutflow)}/mo
                      </p>
                    )}
                  </div>

                  <div>
                    <dt className="text-[11px] text-[#718096]">
                      {rentMetrics.safeSplit > 1 ? 'Your Move-In Cash' : 'Move-In Cash Needed'}
                    </dt>
                    <dd className="mt-0.5 font-mono text-[20px] font-extrabold text-[#17233D] tabular-nums">
                      {formatINR(Math.round(rentMetrics.moveInPerPerson))}
                    </dd>
                    <p className="text-[11px] text-[#718096] tabular-nums">
                      Includes {formatINR(depositInput)} deposit
                    </p>
                  </div>

                  <div>
                    <dt className="text-[11px] text-[#718096]">{leaseMonths}-Month Total Outflow</dt>
                    <dd className="mt-0.5 font-mono text-[14px] font-bold text-[#17233D] tabular-nums">
                      {formatINR(rentMetrics.leaseNonRefundableTotal)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11px] text-[#718096]">Recommended Income (30%)</dt>
                    <dd className="mt-0.5 font-mono text-[14px] font-bold text-[#17233D] tabular-nums">
                      {formatINR(rentMetrics.recommendedIncome)}/mo
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#17233D]/10 pt-3 text-[12px] text-[#718096] tabular-nums">
                <span>
                  {districtProfile.districtName} 2 BHK avg benchmark:{' '}
                  <strong className="font-mono text-[#17233D]">
                    {formatINR(districtProfile.typical2BhkRent)}/mo
                  </strong>
                </span>
                {rentMetrics.rentPerSqFt !== null && (
                  <span className="font-mono font-semibold text-[#4169F5]">
                    ₹{rentMetrics.rentPerSqFt.toFixed(1)} / {property?.areaUnit || 'sq ft'}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'emi' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Home Loan & Odisha Purchase Controls */}
            <div className="space-y-4 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="emi-prop-price" className="text-[12px] font-semibold text-[#17233D]">
                    Property Value / Purchase Price (₹)
                  </label>
                  <span className="font-mono text-[12px] font-bold text-[#4169F5] tabular-nums">
                    {formatCompactINR(purchasePrice)}
                  </span>
                </div>
                <input
                  id="emi-prop-price"
                  type="number"
                  min={300000}
                  step={100000}
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(Math.max(200000, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
                <input
                  type="range"
                  aria-label="Adjust property purchase price"
                  min={1000000}
                  max={30000000}
                  step={100000}
                  value={Math.min(30000000, Math.max(1000000, purchasePrice))}
                  onChange={(e) => setPurchasePrice(Number(e.target.value))}
                  className="mt-2 w-full accent-[#4169F5]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#17233D]">
                    Down Payment ({downPaymentPct}% · {formatCompactINR(emiMetrics.downPaymentAmount)})
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-[#718096] tabular-nums">
                    Loan: {formatCompactINR(emiMetrics.loanAmount)}
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                  {DOWN_PAYMENT_OPTIONS.map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setDownPaymentPct(pct)}
                      className={`rounded-lg border py-2 text-[12px] font-semibold transition-colors tabular-nums ${
                        downPaymentPct === pct
                          ? 'border-transparent bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white'
                          : 'border-[#17233D]/12 bg-[#F7F8FE] text-[#17233D] hover:bg-white'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="emi-rate" className="text-[12px] font-semibold text-[#17233D]">
                      Interest Rate (% p.a.)
                    </label>
                    <span className="font-mono text-[12px] font-bold text-[#4169F5] tabular-nums">
                      {interestRatePct.toFixed(2)}%
                    </span>
                  </div>
                  <input
                    id="emi-rate"
                    type="number"
                    min={5}
                    max={18}
                    step={0.05}
                    value={interestRatePct}
                    onChange={(e) =>
                      setInterestRatePct(Math.min(18, Math.max(1, Number(e.target.value) || 8.5)))
                    }
                    className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {[
                      { label: '8.40%', val: 8.4 },
                      { label: '8.65%', val: 8.65 },
                      { label: '9.15%', val: 9.15 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setInterestRatePct(preset.val)}
                        className="rounded border border-[#17233D]/12 bg-white px-2 py-0.5 text-[11px] font-mono text-[#718096] hover:border-[#4169F5] hover:text-[#4169F5]"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] font-semibold text-[#17233D]">
                    Loan Tenure (Years)
                  </span>
                  <div className="mt-1.5 grid grid-cols-5 gap-1">
                    {TENURE_OPTIONS.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setTenureYears(yr)}
                        className={`rounded-lg border py-2 text-[12px] font-semibold transition-colors tabular-nums ${
                          tenureYears === yr
                            ? 'border-transparent bg-gradient-to-r from-[#4169F5] to-[#7955E8] text-white'
                            : 'border-[#17233D]/12 bg-[#F7F8FE] text-[#17233D] hover:bg-white'
                        }`}
                      >
                        {yr}y
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Odisha Stamp Duty & Ownership Upfront Cash */}
              <div className="rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Landmark className="h-4 w-4 text-[#4169F5]" aria-hidden="true" />
                    <span className="text-[12px] font-bold text-[#17233D]">
                      Odisha Stamp Duty &amp; Registration Reference
                    </span>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-[#17233D]">
                    <input
                      type="checkbox"
                      checked={womenCoApplicant}
                      onChange={(e) => setWomenCoApplicant(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[#17233D]/25 accent-[#4169F5]"
                    />
                    Woman buyer (4% stamp duty)
                  </label>
                </div>

                <dl className="mt-3 grid grid-cols-3 gap-2 text-[12px] tabular-nums">
                  <div>
                    <dt className="text-[#718096]">
                      Stamp + Reg ({Math.round((emiMetrics.stampDutyRate + 0.02) * 100)}%)
                    </dt>
                    <dd className="mt-0.5 font-mono font-bold text-[#17233D]">
                      {formatCompactINR(emiMetrics.odishaStampAndReg)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#718096]">Down Payment</dt>
                    <dd className="mt-0.5 font-mono font-bold text-[#17233D]">
                      {formatCompactINR(emiMetrics.downPaymentAmount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#718096]">Total Buy Cash</dt>
                    <dd className="mt-0.5 font-mono font-bold text-[#4169F5]">
                      {formatCompactINR(emiMetrics.totalUpfrontPurchaseCash)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Right: EMI Breakdown, Rent Comparison & Amortization Table */}
            <div className="flex flex-col justify-between rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4 sm:p-5 lg:col-span-6">
              <div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[12px] border border-[#17233D]/10 bg-white p-3.5">
                    <p className="text-[11px] text-[#718096]">Monthly Loan EMI</p>
                    <p className="mt-1 font-mono text-[20px] font-extrabold text-[#17233D] tabular-nums">
                      {formatINR(Math.round(emiMetrics.emi))}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#718096] tabular-nums">
                      For {tenureYears} yrs at {interestRatePct}%
                    </p>
                  </div>

                  <div className="rounded-[12px] border border-[#16B8A6]/30 bg-white p-3.5">
                    <p className="text-[11px] text-[#718096]">EMI + Odisha Utilities</p>
                    <p className="mt-1 font-mono text-[20px] font-extrabold text-[#0F9687] tabular-nums">
                      {formatINR(Math.round(emiMetrics.totalOwnerMonthly))}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#718096] tabular-nums">
                      FOIR share: {emiMetrics.foirRatioPct.toFixed(1)}% of income
                    </p>
                  </div>
                </div>

                {/* Principal vs Interest Share Bar */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[12px] tabular-nums">
                    <span className="font-semibold text-[#17233D]">
                      Principal vs. Total Interest ({tenureYears} yrs)
                    </span>
                    <span className="font-mono font-semibold text-[#17233D]">
                      Total: {formatCompactINR(emiMetrics.totalPayment)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex h-3 w-full overflow-hidden rounded-lg bg-[#17233D]/10">
                    <div
                      className="bg-[#4169F5]"
                      style={{ width: `${Math.max(5, 100 - emiMetrics.interestSharePct)}%` }}
                    />
                    <div
                      className="bg-[#F28A35]"
                      style={{ width: `${Math.max(5, emiMetrics.interestSharePct)}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] text-[#718096] tabular-nums">
                    <span>
                      <strong className="text-[#4169F5]">■</strong> Principal{' '}
                      {formatCompactINR(emiMetrics.loanAmount)}
                    </span>
                    <span>
                      <strong className="text-[#F28A35]">■</strong> Total Interest{' '}
                      {formatCompactINR(emiMetrics.totalInterest)} ({emiMetrics.interestSharePct.toFixed(0)}%)
                    </span>
                  </div>
                </div>

                {/* Rent vs EMI Monthly Cashflow Comparison */}
                <div className="mt-4 rounded-[12px] border border-[#17233D]/10 bg-white p-3.5 text-[12px]">
                  <div className="flex items-center justify-between font-semibold text-[#17233D]">
                    <span>Rent vs. Buy Monthly Comparison ({districtProfile.districtName})</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        emiMetrics.monthlyEmiDeltaVsRent > 0 ? 'text-[#F28A35]' : 'text-[#0F9687]'
                      }`}
                    >
                      {emiMetrics.monthlyEmiDeltaVsRent >= 0
                        ? `EMI +${formatINR(Math.round(emiMetrics.monthlyEmiDeltaVsRent))}/mo`
                        : `EMI saves ${formatINR(Math.abs(Math.round(emiMetrics.monthlyEmiDeltaVsRent)))}/mo`}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#718096] tabular-nums">
                    Renting all-in costs{' '}
                    <strong className="text-[#17233D]">
                      {formatINR(Math.round(rentMetrics.totalMonthlyOutflow))}/mo
                    </strong>{' '}
                    vs. owning on EMI + same Odisha utilities at{' '}
                    <strong className="text-[#17233D]">
                      {formatINR(Math.round(emiMetrics.totalOwnerMonthly))}/mo
                    </strong>
                    .
                  </p>
                </div>

                {/* Amortization Milestone Table */}
                {emiMetrics.milestones.length > 0 && (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-[12px] tabular-nums">
                      <thead>
                        <tr className="border-b border-[#17233D]/10 text-[11px] text-[#718096]">
                          <th className="py-1.5 pr-3">Milestone</th>
                          <th className="py-1.5 pr-3">Principal Paid</th>
                          <th className="py-1.5 pr-3">Interest Paid</th>
                          <th className="py-1.5 text-right">Loan Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#17233D]/8 font-mono text-[11px]">
                        {emiMetrics.milestones.map((m) => (
                          <tr key={m.year}>
                            <td className="py-1.5 pr-3 font-sans font-semibold text-[#17233D]">
                              Year {m.year}
                            </td>
                            <td className="py-1.5 pr-3 text-[#4169F5]">
                              {formatCompactINR(m.principalPaid)}
                            </td>
                            <td className="py-1.5 pr-3 text-[#C26216]">
                              {formatCompactINR(m.interestPaid)}
                            </td>
                            <td className="py-1.5 text-right font-semibold text-[#17233D]">
                              {formatCompactINR(m.closingBalance)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'yield' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Landlord Controls */}
            <div className="space-y-4 lg:col-span-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="yield-prop-val" className="text-[12px] font-semibold text-[#17233D]">
                    Property Market Value (₹)
                  </label>
                  <span className="font-mono text-[12px] font-bold text-[#4169F5] tabular-nums">
                    {formatCompactINR(purchasePrice)}
                  </span>
                </div>
                <input
                  id="yield-prop-val"
                  type="number"
                  min={200000}
                  step={100000}
                  value={purchasePrice}
                  onChange={(e) => setPurchasePrice(Math.max(200000, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                />
                <input
                  type="range"
                  aria-label="Adjust property market value"
                  min={1000000}
                  max={30000000}
                  step={100000}
                  value={Math.min(30000000, Math.max(1000000, purchasePrice))}
                  onChange={(e) => setPurchasePrice(Number(e.target.value))}
                  className="mt-2 w-full accent-[#4169F5]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="yield-rent" className="block text-[12px] font-semibold text-[#17233D]">
                    Expected Monthly Rent (₹)
                  </label>
                  <input
                    id="yield-rent"
                    type="number"
                    min={500}
                    step={500}
                    value={monthlyRentInput}
                    onChange={(e) => setMonthlyRentInput(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="yield-occ" className="block text-[12px] font-semibold text-[#17233D]">
                    Occupancy (Months / Year)
                  </label>
                  <select
                    id="yield-occ"
                    value={occupancyMonths}
                    onChange={(e) => setOccupancyMonths(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  >
                    {[9, 10, 11, 12].map((m) => (
                      <option key={m} value={m}>
                        {m} months ({Math.round((m / 12) * 100)}%)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="yield-maint" className="block text-[12px] font-semibold text-[#17233D]">
                    Owner Society / Maint. (₹/mo)
                  </label>
                  <input
                    id="yield-maint"
                    type="number"
                    min={0}
                    step={200}
                    value={maintenanceInput}
                    onChange={(e) => setMaintenanceInput(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="yield-tax" className="block text-[12px] font-semibold text-[#17233D]">
                    Annual ULB Tax &amp; Repairs (₹/yr)
                  </label>
                  <input
                    id="yield-tax"
                    type="number"
                    min={0}
                    step={1000}
                    value={annualTaxRepairs}
                    onChange={(e) => setAnnualTaxRepairs(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1.5 w-full rounded-[10px] border border-[#17233D]/12 bg-[#F7F8FE] px-3 py-2 text-[13px] font-mono text-[#17233D] tabular-nums focus:border-[#4169F5] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4 text-[12px] text-[#718096]">
                <div className="flex items-center gap-1.5 font-bold text-[#17233D]">
                  <Building2 className="h-4 w-4 text-[#4169F5]" aria-hidden="true" />
                  <span>{districtProfile.districtName} Market Reference</span>
                </div>
                <p className="mt-1.5 leading-relaxed">
                  Indicative residential value benchmark in {districtProfile.districtName} is around{' '}
                  <strong className="font-mono text-[#17233D]">
                    {formatINR(districtProfile.typicalSqFtPrice)}/sq ft
                  </strong>
                  , with typical 2 BHK monthly rent around{' '}
                  <strong className="font-mono text-[#17233D]">
                    {formatINR(districtProfile.typical2BhkRent)}/mo
                  </strong>
                  .
                </p>
              </div>
            </div>

            {/* Right: Landlord Yield & EMI Coverage Summary */}
            <div className="flex flex-col justify-between rounded-[14px] border border-[#17233D]/10 bg-[#F7F8FE] p-4 sm:p-5 lg:col-span-6">
              <div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[12px] border border-[#17233D]/10 bg-white p-3.5">
                    <p className="text-[11px] text-[#718096]">Gross Rental Yield</p>
                    <p className="mt-1 font-mono text-[20px] font-extrabold text-[#4169F5] tabular-nums">
                      {landlordMetrics.grossYieldPct.toFixed(2)}%
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#718096]">Before vacancy &amp; expenses</p>
                  </div>

                  <div className="rounded-[12px] border border-[#16B8A6]/30 bg-white p-3.5">
                    <p className="text-[11px] text-[#718096]">Net Annual Yield</p>
                    <p className="mt-1 font-mono text-[20px] font-extrabold text-[#0F9687] tabular-nums">
                      {landlordMetrics.netYieldPct.toFixed(2)}%
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#718096]">
                      After {occupancyMonths}mo occupancy
                    </p>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3.5 border-t border-[#17233D]/10 pt-4">
                  <div>
                    <dt className="text-[11px] text-[#718096]">Effective Annual Rent</dt>
                    <dd className="mt-0.5 font-mono text-[14px] font-bold text-[#17233D] tabular-nums">
                      {formatINR(landlordMetrics.effectiveAnnualRent)}/yr
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11px] text-[#718096]">Annual Operating Expenses</dt>
                    <dd className="mt-0.5 font-mono text-[14px] font-bold text-[#17233D] tabular-nums">
                      {formatINR(landlordMetrics.annualExpenses)}/yr
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11px] text-[#718096]">Net Annual Cash Flow</dt>
                    <dd
                      className={`mt-0.5 font-mono text-[15px] font-extrabold tabular-nums ${
                        landlordMetrics.netAnnualIncome >= 0 ? 'text-[#4169F5]' : 'text-rose-700'
                      }`}
                    >
                      {formatINR(landlordMetrics.netAnnualIncome)}/yr
                    </dd>
                  </div>

                  <div>
                    <dt className="text-[11px] text-[#718096]">Rent-to-EMI Coverage</dt>
                    <dd className="mt-0.5 font-mono text-[15px] font-extrabold text-[#17233D] tabular-nums">
                      {landlordMetrics.emiCoveragePct.toFixed(0)}% of EMI
                    </dd>
                    <p className="text-[11px] text-[#718096] tabular-nums">
                      vs {formatINR(Math.round(emiMetrics.emi))}/mo EMI
                    </p>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-start gap-2 border-t border-[#17233D]/10 pt-3 text-[12px] text-[#718096]">
                <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#16B8A6]" aria-hidden="true" />
                <span>
                  {property?.category === 'commercial' || usageProfile === 'commercial'
                    ? `Commercial units across ${districtProfile.districtName} and Odisha hubs typically deliver 5%–8% gross annual yields.`
                    : `Payback horizon is ~${
                        landlordMetrics.paybackYears
                          ? `${landlordMetrics.paybackYears.toFixed(1)} yrs`
                          : 'N/A'
                      }; residential rentals in ${districtProfile.districtName} pair 2.8%–4.5% yields with steady capital appreciation.`}
                </span>
              </div>
            </div>
          </div>
        )}

        <p className="mt-5 border-t border-[#17233D]/10 pt-3 text-[11px] text-[#718096] leading-relaxed">
          Regional electricity estimates reflect OERC slab guidance for {districtProfile.discom.code} (
          {districtProfile.discom.name}); water &amp; gas figures reflect typical{' '}
          {districtProfile.districtName} municipal/ULB &amp; LPG/PNG averages. Always confirm final
          meter readings, maintenance, bank sanction rates, and stamp duty before transacting.
        </p>
      </div>
    </section>
  );
};
