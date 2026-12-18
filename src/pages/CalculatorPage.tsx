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
    <div className="bg-[#FFFFFF] text-[#172033]">
      {/* Light Lavender & Soft Blue Calculator Banner */}
      <div className="banner-coastal-navy relative overflow-hidden border-b border-[#E8EAF0]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A]"
        />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-[12px] font-bold tracking-wide text-[#097B6E]">
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                Odisha Housing Budget &amp; Utility Planner
              </p>
              <h1 className="mt-1.5 font-display text-[26px] sm:text-[30px] font-extrabold tracking-tight text-[#172033]">
                Odisha Rent Affordability &amp; EMI Calculator
              </h1>
              <p className="mt-2 max-w-3xl text-[13px] sm:text-[14px] text-[#64748B] leading-relaxed">
                Estimate all-in monthly rental housing costs with district-specific DISCOM electricity
                slabs, municipal water, LPG/PNG gas, and compare them against home loan EMI and
                Odisha registration charges.
              </p>
            </div>

            <Link
              to="/odisha-rentals"
              className="btn-cta-orange inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-[13px] whitespace-nowrap shrink-0"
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
            <p className="text-[12px] font-bold tracking-wide text-[#5146E5]">
              Regional Cost Reference
            </p>
            <h2 className="mt-1 font-display text-[20px] sm:text-[23px] font-bold text-[#172033]">
              Odisha DISCOM &amp; Utility Zones Covered
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(ODISHA_DISCOMS).map((d) => (
              <div key={d.code} className="surface-architectural rounded-[16px] p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[14px] font-bold text-[#5146E5]">{d.code}</span>
                  <Zap className="h-4 w-4 text-[#F58A35]" aria-hidden="true" />
                </div>
                <p className="mt-1.5 font-display text-[15px] font-semibold text-[#172033]">{d.name}</p>
                <p className="mt-1 text-[12px] font-semibold text-[#097B6E]">{d.zoneLabel}</p>
                <p className="mt-2.5 border-t border-[#E8EAF0] pt-2.5 text-[12px] text-[#64748B] leading-relaxed">
                  {d.tariffNote}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="surface-soft-blue flex items-start gap-3 rounded-[16px] p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE7FA] bg-[#FFFFFF] text-[#5146E5]">
                <Droplets className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-[15px] font-semibold text-[#172033]">
                  WATCO &amp; Municipal Water Estimates
                </h3>
                <p className="mt-1 text-[13px] text-[#64748B] leading-relaxed">
                  Major municipal hubs including Bhubaneswar, Cuttack, Puri, and Berhampur use
                  WATCO / ULB metered or flat domestic water billing, while smaller NACs typically
                  rely on ULB taps or shared society borewell pumping charges.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-[16px] border border-[#F58A35]/25 bg-[#FFF2E8] p-5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F58A35]/30 bg-[#FFFFFF] text-[#F58A35]">
                <Flame className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-[15px] font-semibold text-[#172033]">
                  GAIL City Gas PNG &amp; Domestic LPG
                </h3>
                <p className="mt-1 text-[13px] text-[#64748B] leading-relaxed">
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
