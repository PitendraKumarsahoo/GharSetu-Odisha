import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Calculator, Droplets, Flame, Zap } from 'lucide-react';
import { OdishaAffordabilityEmiCalculator } from '../components/OdishaAffordabilityEmiCalculator';
import { ODISHA_DISCOMS } from '../data/odishaUtilityPresets';
import { updateSeoMeta } from '../lib/seo';

export const CalculatorPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialDistrict = searchParams.get('district') || 'khordha';

  useEffect(() => {
    updateSeoMeta({
      title: 'Odisha Rent Affordability & EMI Calculator — GharSetu Odisha',
      description:
        'Plan your monthly Odisha rental budget with TPCODL, TPNODL, TPWODL, and TPSODL utility estimates or compare Home Loan EMI and stamp duty across all 30 Odisha districts.',
      canonicalPath: '/calculator',
    });
  }, []);

  return (
    <div className="bg-[#F1F2FC]">
      {/* Deep Navy Calculator Banner */}
      <div className="banner-coastal-navy relative overflow-hidden border-b border-white/10 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]"
        />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-[12px] font-semibold tracking-wide text-[#16B8A6]">
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                Odisha Housing Budget &amp; Utility Planner
              </p>
              <h1 className="mt-1.5 font-display text-[26px] sm:text-[30px] font-bold tracking-tight text-white">
                Odisha Rent Affordability &amp; EMI Calculator
              </h1>
              <p className="mt-2 max-w-3xl text-[13px] sm:text-[14px] text-slate-200 leading-relaxed">
                Estimate all-in monthly rental housing costs with district-specific DISCOM electricity
                slabs, municipal water, LPG/PNG gas, and compare them against home loan EMI and
                Odisha registration charges.
              </p>
            </div>

            <Link
              to="/odisha-rentals"
              className="btn-cta-orange inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] font-semibold whitespace-nowrap shrink-0"
            >
              <span>Browse Live Rentals</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
        <OdishaAffordabilityEmiCalculator defaultDistrictSlug={initialDistrict} />

        {/* Odisha DISCOM & Regional Utility Reference Guide */}
        <section className="space-y-4">
          <div>
            <p className="text-[12px] font-semibold tracking-wide text-[#4169F5]">
              Regional Cost Reference
            </p>
            <h2 className="mt-1 font-display text-[20px] sm:text-[23px] font-bold text-[#17233D]">
              Odisha DISCOM &amp; Utility Zones Covered
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(ODISHA_DISCOMS).map((d) => (
              <div key={d.code} className="surface-architectural rounded-[16px] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[14px] font-bold text-[#4169F5]">{d.code}</span>
                  <Zap className="h-4 w-4 text-[#F28A35]" aria-hidden="true" />
                </div>
                <p className="mt-1.5 font-display text-[15px] font-semibold text-[#17233D]">{d.name}</p>
                <p className="mt-1 text-[12px] font-semibold text-[#16B8A6]">{d.zoneLabel}</p>
                <p className="mt-2.5 border-t border-[#F1F2FC] pt-2.5 text-[12px] text-[#718096] leading-relaxed">
                  {d.tariffNote}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="surface-architectural flex items-start gap-3 rounded-[16px] p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F1F2FC] text-[#4169F5]">
                <Droplets className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-[15px] font-semibold text-[#17233D]">
                  WATCO &amp; Municipal Water Estimates
                </h3>
                <p className="mt-1 text-[13px] text-[#718096] leading-relaxed">
                  Major municipal hubs including Bhubaneswar, Cuttack, Puri, and Berhampur use
                  WATCO / ULB metered or flat domestic water billing, while smaller NACs typically
                  rely on ULB taps or shared society borewell pumping charges.
                </p>
              </div>
            </div>
            <div className="surface-architectural flex items-start gap-3 rounded-[16px] p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F28A35]/12 text-[#F28A35]">
                <Flame className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-[15px] font-semibold text-[#17233D]">
                  GAIL City Gas PNG &amp; Domestic LPG
                </h3>
                <p className="mt-1 text-[13px] text-[#718096] leading-relaxed">
                  Piped natural gas (PNG) networks cover key pockets of Khordha, Cuttack,
                  Sundargarh, Angul, and Sambalpur, reducing monthly kitchen fuel overhead compared
                  to standalone domestic LPG refills across rural and semi-urban blocks.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
