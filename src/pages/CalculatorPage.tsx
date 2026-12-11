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
    <div>
      {/* Coastal Navy Calculator Banner */}
      <div className="banner-coastal-navy relative overflow-hidden border-b border-[#143B64] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#0D9488] via-[#C89B54] to-[#EA580C]"
        />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D4A85F]">
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                Odisha Housing Budget &amp; Utility Planner
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Odisha Rent Affordability &amp; EMI Calculator
              </h1>
              <p className="mt-2 max-w-3xl text-sm text-slate-200 leading-relaxed">
                Estimate all-in monthly rental housing costs with district-specific DISCOM electricity
                slabs, municipal water, LPG/PNG gas, and compare them against home loan EMI and
                Odisha registration charges.
              </p>
            </div>

            <Link
              to="/odisha-rentals"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#F06418] to-[#EA580C] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:from-[#EA580C] hover:to-[#C2410C] whitespace-nowrap shrink-0"
            >
              <span>Browse Live Rentals</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
        <OdishaAffordabilityEmiCalculator defaultDistrictSlug={initialDistrict} />

        {/* Odisha DISCOM & Regional Utility Reference Guide */}
        <section className="space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
              Regional Cost Reference
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-[#071E36] sm:text-2xl">
              Odisha DISCOM &amp; Utility Zones Covered
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(ODISHA_DISCOMS).map((d) => (
              <div key={d.code} className="surface-architectural rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-extrabold text-[#0F3D6E]">{d.code}</span>
                  <Zap className="h-4 w-4 text-amber-600" aria-hidden="true" />
                </div>
                <p className="mt-1.5 font-display text-sm font-bold text-[#071E36]">{d.name}</p>
                <p className="mt-1 text-xs font-medium text-[#0F766E]">{d.zoneLabel}</p>
                <p className="mt-2.5 border-t border-[#EFEAE0] pt-2.5 text-xs text-slate-600 leading-relaxed">
                  {d.tariffNote}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="surface-architectural flex items-start gap-3 rounded-2xl p-5">
              <Droplets className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" aria-hidden="true" />
              <div>
                <h3 className="font-display text-sm font-bold text-[#071E36]">
                  WATCO &amp; Municipal Water Estimates
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Major municipal hubs including Bhubaneswar, Cuttack, Puri, and Berhampur use
                  WATCO / ULB metered or flat domestic water billing, while smaller NACs typically
                  rely on ULB taps or shared society borewell pumping charges.
                </p>
              </div>
            </div>
            <div className="surface-architectural flex items-start gap-3 rounded-2xl p-5">
              <Flame className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-sm font-bold text-[#071E36]">
                  GAIL City Gas PNG &amp; Domestic LPG
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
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
