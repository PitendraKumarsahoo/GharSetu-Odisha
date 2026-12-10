import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Info,
  RotateCcw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { formatINR } from '../lib/marketplaceService';
import { PropertyListing } from '../types/marketplace';

interface RentalCalculatorWidgetProps {
  property: PropertyListing;
}

type CalculatorMode = 'tenant' | 'landlord';

const LEASE_TERM_OPTIONS = [6, 11, 12, 24] as const;

function getDefaultUtilities(property: PropertyListing): number {
  const elecIncluded = property.electricityArrangement === 'Included';
  const waterIncluded = property.waterCharge === 'Included';
  if (elecIncluded && waterIncluded) return 0;
  if (property.category === 'commercial') return 2500;
  if (property.propertyType === 'PG' || property.propertyType === 'Room') return 800;
  return 1800;
}

function getDefaultPropertyValue(property: PropertyListing): number {
  const rent = Math.max(1000, property.monthlyRent || 10000);
  // Typical Odisha residential yield ~3.5%, commercial ~6%
  const targetYield = property.category === 'commercial' ? 0.06 : 0.035;
  const raw = (rent * 12) / targetYield;
  const roundedLakhs = Math.round(raw / 100000) * 100000;
  return Math.max(500000, roundedLakhs);
}

function formatCompactINR(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return formatINR(amount);
}

export const RentalCalculatorWidget: React.FC<RentalCalculatorWidgetProps> = ({ property }) => {
  const baseRent = Math.max(0, property.monthlyRent || 0);
  const baseMaintenance = Math.max(0, property.maintenanceCharge || 0);
  const baseDeposit = Math.max(0, property.securityDeposit || 0);
  const baseBrokerage = property.brokerageApplicable
    ? Math.max(0, property.brokerageAmount || 0)
    : 0;

  const initialLeaseMonths = useMemo(() => {
    const minM = property.minRentalPeriodMonths;
    if (minM && [6, 11, 12, 24].includes(minM)) return minM;
    return 11;
  }, [property.minRentalPeriodMonths]);

  const initialUtilities = useMemo(() => getDefaultUtilities(property), [property]);
  const initialIncome = useMemo(() => {
    const baseMonthly = baseRent + baseMaintenance + initialUtilities;
    return Math.max(20000, Math.round((baseMonthly * 3.4) / 1000) * 1000);
  }, [baseRent, baseMaintenance, initialUtilities]);

  const initialPropertyValue = useMemo(() => getDefaultPropertyValue(property), [property]);
  const initialAnnualTaxRepairs = useMemo(
    () => Math.max(2000, Math.round((baseRent * 0.6) / 500) * 500),
    [baseRent]
  );

  const [mode, setMode] = useState<CalculatorMode>('tenant');

  // Tenant inputs
  const [monthlyIncome, setMonthlyIncome] = useState<number>(initialIncome);
  const [estimatedUtilities, setEstimatedUtilities] = useState<number>(initialUtilities);
  const [leaseMonths, setLeaseMonths] = useState<number>(initialLeaseMonths);
  const [splitCount, setSplitCount] = useState<number>(1);

  // Landlord inputs
  const [propertyValue, setPropertyValue] = useState<number>(initialPropertyValue);
  const [landlordRent, setLandlordRent] = useState<number>(baseRent);
  const [occupancyMonths, setOccupancyMonths] = useState<number>(11);
  const [annualTaxRepairs, setAnnualTaxRepairs] = useState<number>(initialAnnualTaxRepairs);
  const [ownerMonthlyMaint, setOwnerMonthlyMaint] = useState<number>(baseMaintenance);

  // Re-sync defaults if navigated to a different property
  useEffect(() => {
    setMonthlyIncome(initialIncome);
    setEstimatedUtilities(initialUtilities);
    setLeaseMonths(initialLeaseMonths);
    setSplitCount(1);
    setPropertyValue(initialPropertyValue);
    setLandlordRent(baseRent);
    setOccupancyMonths(11);
    setAnnualTaxRepairs(initialAnnualTaxRepairs);
    setOwnerMonthlyMaint(baseMaintenance);
  }, [
    property.id,
    initialIncome,
    initialUtilities,
    initialLeaseMonths,
    initialPropertyValue,
    baseRent,
    initialAnnualTaxRepairs,
    baseMaintenance,
  ]);

  const handleReset = () => {
    if (mode === 'tenant') {
      setMonthlyIncome(initialIncome);
      setEstimatedUtilities(initialUtilities);
      setLeaseMonths(initialLeaseMonths);
      setSplitCount(1);
    } else {
      setPropertyValue(initialPropertyValue);
      setLandlordRent(baseRent);
      setOccupancyMonths(11);
      setAnnualTaxRepairs(initialAnnualTaxRepairs);
      setOwnerMonthlyMaint(baseMaintenance);
    }
  };

  // Tenant calculations
  const tenantMetrics = useMemo(() => {
    const safeSplit = Math.max(1, Math.min(8, splitCount));
    const safeIncome = Math.max(1, monthlyIncome);
    const totalMonthlyOutflow = baseRent + baseMaintenance + Math.max(0, estimatedUtilities);
    const perPersonMonthly = totalMonthlyOutflow / safeSplit;
    const perPersonRent = baseRent / safeSplit;
    const moveInUpfront = baseRent + baseMaintenance + baseDeposit + baseBrokerage;
    const moveInPerPerson = moveInUpfront / safeSplit;
    const ratioPct = (perPersonMonthly / safeIncome) * 100;
    const recommendedIncome = Math.ceil((perPersonMonthly / 0.3) / 500) * 500;
    const leaseNonRefundableTotal = totalMonthlyOutflow * leaseMonths + baseBrokerage;
    const rentPerSqFt =
      property.areaSqFt && property.areaSqFt > 0 ? baseRent / property.areaSqFt : null;

    let status: 'comfortable' | 'manageable' | 'stretched' = 'comfortable';
    if (ratioPct > 40) status = 'stretched';
    else if (ratioPct > 30) status = 'manageable';

    return {
      safeSplit,
      totalMonthlyOutflow,
      perPersonMonthly,
      perPersonRent,
      moveInUpfront,
      moveInPerPerson,
      ratioPct,
      recommendedIncome,
      leaseNonRefundableTotal,
      rentPerSqFt,
      status,
    };
  }, [
    splitCount,
    monthlyIncome,
    baseRent,
    baseMaintenance,
    estimatedUtilities,
    baseDeposit,
    baseBrokerage,
    leaseMonths,
    property.areaSqFt,
  ]);

  // Landlord calculations
  const landlordMetrics = useMemo(() => {
    const safeValue = Math.max(100000, propertyValue);
    const safeRent = Math.max(0, landlordRent);
    const safeOcc = Math.max(1, Math.min(12, occupancyMonths));
    const grossAnnualRent = safeRent * 12;
    const effectiveAnnualRent = safeRent * safeOcc;
    const annualExpenses = Math.max(0, ownerMonthlyMaint) * 12 + Math.max(0, annualTaxRepairs);
    const netAnnualIncome = effectiveAnnualRent - annualExpenses;
    const netMonthlyCashFlow = netAnnualIncome / 12;

    const grossYieldPct = (grossAnnualRent / safeValue) * 100;
    const netYieldPct = (netAnnualIncome / safeValue) * 100;
    const paybackYears = netAnnualIncome > 0 ? safeValue / netAnnualIncome : null;

    return {
      grossAnnualRent,
      effectiveAnnualRent,
      annualExpenses,
      netAnnualIncome,
      netMonthlyCashFlow,
      grossYieldPct,
      netYieldPct,
      paybackYears,
    };
  }, [propertyValue, landlordRent, occupancyMonths, ownerMonthlyMaint, annualTaxRepairs]);

  const tenantStatusConfig =
    tenantMetrics.status === 'comfortable'
      ? {
          label: 'Comfortable Budget Fit',
          detail: 'Within the 30% housing guideline, leaving room for savings and daily expenses.',
          barClass: 'bg-[#0D9488]',
          badgeClass: 'text-[#0F766E] bg-[#0D9488]/10 border-[#0D9488]/25',
          Icon: CheckCircle2,
        }
      : tenantMetrics.status === 'manageable'
        ? {
            label: 'Manageable (30–40% of Income)',
            detail: 'Workable if electricity and commuting costs stay low, or consider sharing.',
            barClass: 'bg-amber-500',
            badgeClass: 'text-amber-800 bg-amber-50 border-amber-200',
            Icon: Info,
          }
        : {
            label: 'Budget Stretched (>40% of Income)',
            detail: 'Monthly housing cost takes a high share of income. Consider splitting or negotiating.',
            barClass: 'bg-[#EA580C]',
            badgeClass: 'text-[#C2410C] bg-orange-50 border-orange-200',
            Icon: AlertTriangle,
          };

  const StatusIcon = tenantStatusConfig.Icon;

  return (
    <section
      aria-labelledby="rental-calc-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
    >
      {/* Header + Segmented Mode Switch */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F3D6E]/10 text-[#0F3D6E]">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="rental-calc-heading" className="font-display text-lg font-semibold text-slate-900">
              Affordability &amp; Rental Yield Calculator
            </h2>
            <p className="text-xs text-slate-500">
              Estimate move-in costs, monthly budget share, or annual owner yield using this listing&rsquo;s figures.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div
            role="tablist"
            aria-label="Calculator perspective"
            className="inline-flex rounded-xl bg-[#F3EFE7] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'tenant'}
              onClick={() => setMode('tenant')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'tenant'
                  ? 'bg-[#0F3D6E] text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              For Tenants
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'landlord'}
              onClick={() => setMode('landlord')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                mode === 'landlord'
                  ? 'bg-[#0F3D6E] text-white shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              For Landlords
            </button>
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset to listing defaults"
            aria-label="Reset calculator to listing defaults"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {mode === 'tenant' ? (
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Tenant Controls */}
          <div className="space-y-4 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="calc-income" className="text-xs font-semibold text-slate-700">
                  Your Monthly Net Income (₹)
                </label>
                <span className="font-mono text-xs font-semibold text-[#0F3D6E] tabular-nums">
                  {formatINR(monthlyIncome)}
                </span>
              </div>
              <input
                id="calc-income"
                type="number"
                min={5000}
                step={1000}
                value={monthlyIncome}
                onChange={(e) => setMonthlyIncome(Math.max(1000, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAF8F5] px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-[#0F3D6E] focus:bg-white focus:outline-none"
              />
              <input
                type="range"
                aria-label="Adjust monthly income"
                min={10000}
                max={250000}
                step={2000}
                value={Math.min(250000, Math.max(10000, monthlyIncome))}
                onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                className="mt-2 w-full accent-[#0F3D6E]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="calc-utilities" className="block text-xs font-semibold text-slate-700">
                  Est. Monthly Utilities (₹)
                </label>
                <input
                  id="calc-utilities"
                  type="number"
                  min={0}
                  step={100}
                  value={estimatedUtilities}
                  onChange={(e) => setEstimatedUtilities(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAF8F5] px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-[#0F3D6E] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="calc-split" className="block text-xs font-semibold text-slate-700">
                  Split With (Earners / Roommates)
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease split count"
                    onClick={() => setSplitCount((s) => Math.max(1, s - 1))}
                    className="h-9 w-9 rounded-lg border border-slate-300 bg-[#FAF8F5] text-sm font-bold text-slate-700 hover:bg-white"
                  >
                    −
                  </button>
                  <div
                    id="calc-split"
                    className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 tabular-nums"
                  >
                    <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>{splitCount}</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Increase split count"
                    onClick={() => setSplitCount((s) => Math.min(8, s + 1))}
                    className="h-9 w-9 rounded-lg border border-slate-300 bg-[#FAF8F5] text-sm font-bold text-slate-700 hover:bg-white"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Planned Stay / Lease Term
              </span>
              <div className="mt-1.5 grid grid-cols-4 gap-2">
                {LEASE_TERM_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLeaseMonths(m)}
                    className={`rounded-lg border py-2 text-xs font-semibold transition-colors tabular-nums ${
                      leaseMonths === m
                        ? 'border-[#0F3D6E] bg-[#0F3D6E] text-white'
                        : 'border-slate-200 bg-[#FAF8F5] text-slate-700 hover:bg-white'
                    }`}
                  >
                    {m} mo
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Tenant Breakdown Output */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#FAF8F5] p-4 sm:p-5 lg:col-span-6">
            <div>
              {/* Affordability Status + Ratio Meter */}
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3 ${tenantStatusConfig.badgeClass}`}
              >
                <StatusIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold">{tenantStatusConfig.label}</span>
                    <span className="font-mono text-xs font-bold tabular-nums">
                      ({tenantMetrics.ratioPct.toFixed(1)}% of income)
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed opacity-90">
                    {tenantStatusConfig.detail}
                  </p>
                </div>
              </div>

              {/* Visual Progress Bar */}
              <div className="mt-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full transition-all duration-200 ${tenantStatusConfig.barClass}`}
                    style={{ width: `${Math.min(100, Math.max(4, tenantMetrics.ratioPct))}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>0%</span>
                  <span>30% ideal cap</span>
                  <span>50%+</span>
                </div>
              </div>

              {/* Key Output Figures */}
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200/80 pt-4">
                <div>
                  <dt className="text-xs text-slate-500">
                    {tenantMetrics.safeSplit > 1 ? 'Your Monthly Share' : 'Total Monthly Outflow'}
                  </dt>
                  <dd className="mt-0.5 font-mono text-lg font-bold text-[#0F3D6E] tabular-nums">
                    {formatINR(Math.round(tenantMetrics.perPersonMonthly))}
                  </dd>
                  {tenantMetrics.safeSplit > 1 && (
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Total unit: {formatINR(tenantMetrics.totalMonthlyOutflow)}/mo
                    </p>
                  )}
                </div>

                <div>
                  <dt className="text-xs text-slate-500">
                    {tenantMetrics.safeSplit > 1 ? 'Your Move-In Cash' : 'Move-In Cash Needed'}
                  </dt>
                  <dd className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatINR(Math.round(tenantMetrics.moveInPerPerson))}
                  </dd>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Includes {formatINR(baseDeposit)} deposit
                  </p>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">
                    {leaseMonths}-Month Total Rent &amp; Fees
                  </dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatINR(tenantMetrics.leaseNonRefundableTotal)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">Recommended Income (30% rule)</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatINR(tenantMetrics.recommendedIncome)}/mo
                  </dd>
                </div>
              </dl>
            </div>

            {tenantMetrics.rentPerSqFt !== null && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs text-slate-600 tabular-nums">
                <span>
                  Area efficiency ({property.areaSqFt} {property.areaUnit || 'sq ft'})
                </span>
                <span className="font-mono font-semibold text-slate-900">
                  ₹{tenantMetrics.rentPerSqFt.toFixed(1)} / {property.areaUnit || 'sq ft'}
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Landlord Controls */}
          <div className="space-y-4 lg:col-span-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="calc-prop-val" className="text-xs font-semibold text-slate-700">
                  Estimated Property Value (₹)
                </label>
                <span className="font-mono text-xs font-semibold text-[#0F3D6E] tabular-nums">
                  {formatCompactINR(propertyValue)}
                </span>
              </div>
              <input
                id="calc-prop-val"
                type="number"
                min={200000}
                step={100000}
                value={propertyValue}
                onChange={(e) => setPropertyValue(Math.max(100000, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAF8F5] px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-[#0F3D6E] focus:bg-white focus:outline-none"
              />
              <input
                type="range"
                aria-label="Adjust estimated property market value"
                min={500000}
                max={30000000}
                step={100000}
                value={Math.min(30000000, Math.max(500000, propertyValue))}
                onChange={(e) => setPropertyValue(Number(e.target.value))}
                className="mt-2 w-full accent-[#0F3D6E]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="calc-ll-rent" className="block text-xs font-semibold text-slate-700">
                  Expected Monthly Rent (₹)
                </label>
                <input
                  id="calc-ll-rent"
                  type="number"
                  min={500}
                  step={500}
                  value={landlordRent}
                  onChange={(e) => setLandlordRent(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAF8F5] px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-[#0F3D6E] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="calc-occ" className="block text-xs font-semibold text-slate-700">
                  Occupancy (Months / Year)
                </label>
                <select
                  id="calc-occ"
                  value={occupancyMonths}
                  onChange={(e) => setOccupancyMonths(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAF8F5] px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-[#0F3D6E] focus:bg-white focus:outline-none"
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
                <label htmlFor="calc-owner-maint" className="block text-xs font-semibold text-slate-700">
                  Owner Society / Maint. (₹/mo)
                </label>
                <input
                  id="calc-owner-maint"
                  type="number"
                  min={0}
                  step={200}
                  value={ownerMonthlyMaint}
                  onChange={(e) => setOwnerMonthlyMaint(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAF8F5] px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-[#0F3D6E] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="calc-tax-rep" className="block text-xs font-semibold text-slate-700">
                  Annual Tax &amp; Repairs (₹/yr)
                </label>
                <input
                  id="calc-tax-rep"
                  type="number"
                  min={0}
                  step={1000}
                  value={annualTaxRepairs}
                  onChange={(e) => setAnnualTaxRepairs(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#FAF8F5] px-3 py-2 text-sm font-mono text-slate-900 tabular-nums focus:border-[#0F3D6E] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Right: Landlord Yield Summary */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#FAF8F5] p-4 sm:p-5 lg:col-span-6">
            <div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <p className="text-xs text-slate-500">Gross Rental Yield</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#0F3D6E] tabular-nums">
                    {landlordMetrics.grossYieldPct.toFixed(2)}%
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Before vacancy &amp; expenses</p>
                </div>

                <div className="rounded-xl border border-[#0D9488]/30 bg-white p-3.5">
                  <p className="text-xs text-slate-500">Net Annual Yield</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#0D9488] tabular-nums">
                    {landlordMetrics.netYieldPct.toFixed(2)}%
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">After {occupancyMonths}mo occupancy</p>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200/80 pt-4">
                <div>
                  <dt className="text-xs text-slate-500">Effective Annual Rent</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatINR(landlordMetrics.effectiveAnnualRent)}/yr
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">Annual Operating Expenses</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatINR(landlordMetrics.annualExpenses)}/yr
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">Net Annual Cash Flow</dt>
                  <dd
                    className={`mt-0.5 font-mono text-base font-bold tabular-nums ${
                      landlordMetrics.netAnnualIncome >= 0 ? 'text-[#0F3D6E]' : 'text-red-700'
                    }`}
                  >
                    {formatINR(landlordMetrics.netAnnualIncome)}/yr
                  </dd>
                </div>

                <div>
                  <dt className="text-xs text-slate-500">Est. Payback Horizon</dt>
                  <dd className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums">
                    {landlordMetrics.paybackYears
                      ? `${landlordMetrics.paybackYears.toFixed(1)} yrs`
                      : 'N/A'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-4 flex items-start gap-2 border-t border-slate-200/80 pt-3 text-xs text-slate-600">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" aria-hidden="true" />
              <span>
                {property.category === 'commercial'
                  ? `Commercial spaces across ${property.districtName} and major Odisha hubs commonly target 5%–8% gross annual yields.`
                  : `Residential rentals in ${property.districtName} and Odisha urban centers typically see 2.5%–4.5% gross annual yields plus long-term capital appreciation.`}
              </span>
            </div>
          </div>
        </div>
      )}

      <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        Illustrative estimates based on this listing&rsquo;s published rent, deposit, and your inputs. Confirm final utility charges, taxes, and agreement terms directly before transacting.
      </p>
    </section>
  );
};
