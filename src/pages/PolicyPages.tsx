import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, Phone, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ODISHA_GEOGRAPHY_METADATA } from '../data/odishaGeography';
import { MARKETPLACE_FAQS, SAFETY_GUIDELINES } from '../data/propertyCatalog';
import { fetchPublicRuntimeConfig, PublicRuntimeConfig } from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';

const PolicyBanner: React.FC<{ eyebrow: string; title: string; subtitle?: string }> = ({
  eyebrow,
  title,
  subtitle,
}) => (
  <div className="banner-coastal-navy relative overflow-hidden border-b border-[#143B64] text-white">
    <div
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#0D9488] via-[#C89B54] to-[#EA580C]"
    />
    <div className="mx-auto max-w-4xl px-4 py-9 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-wider text-[#D4A85F]">{eyebrow}</p>
      <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
        {title}
      </h1>
      {subtitle && <p className="mt-2 max-w-2xl text-sm text-slate-200 leading-relaxed">{subtitle}</p>}
    </div>
  </div>
);

export const AboutPage: React.FC = () => {
  useEffect(() => {
    updateSeoMeta({
      title: 'About GharSetu Odisha — Statewide Rental Property Discovery',
      description:
        'Learn how GharSetu Odisha structures rental discovery across all 30 districts and 314 blocks of Odisha.',
      canonicalPath: '/about',
    });
  }, []);

  return (
    <div>
      <PolicyBanner
        eyebrow="Statewide Rental Platform"
        title="About GharSetu Odisha"
        subtitle="A dedicated rental property discovery platform built specifically for Odisha’s cities, towns, subdivisions, blocks, and rural localities."
      />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="surface-architectural rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#071E36]">
              Complete Odisha Administrative Hierarchy
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Renters can browse from Odisha down to all {ODISHA_GEOGRAPHY_METADATA.totalDistricts}{' '}
              districts, {ODISHA_GEOGRAPHY_METADATA.totalSubdivisions} subdivisions,{' '}
              {ODISHA_GEOGRAPHY_METADATA.totalBlocks} blocks, Urban Local Bodies, towns, localities,
              landmarks, and PIN codes.
            </p>
          </div>
          <div className="surface-architectural rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#071E36]">
              Transparent Owner Availability
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Property seekers browse freely without mandatory sign-up. Property owners manage real
              occupancy cycles—marking occupied homes as Currently Rented and reactivating them when
              vacant.
            </p>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="font-display text-xl font-extrabold text-[#071E36]">
            Frequently Asked Questions
          </h2>
          <div className="surface-architectural mt-4 divide-y divide-[#EFEAE0] rounded-2xl">
            {MARKETPLACE_FAQS.map((faq) => (
              <div key={faq.question} className="p-5">
                <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export const SafetyPage: React.FC = () => {
  useEffect(() => {
    updateSeoMeta({
      title: 'Safety Guidelines — GharSetu Odisha',
      description:
        'Essential rental verification and fraud prevention checklist for renters and property owners in Odisha.',
      canonicalPath: '/safety',
    });
  }, []);

  return (
    <div>
      <PolicyBanner
        eyebrow="Rent With Confidence"
        title="Rental Safety Guidelines"
        subtitle="Protect yourself when visiting properties, verifying ownership documents, and signing rental agreements."
      />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural rounded-2xl p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488]/12 text-[#0F766E]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="font-display text-base font-extrabold text-[#071E36]">
              Essential Checklist Before Paying Any Deposit
            </h2>
          </div>
          <ul className="mt-5 space-y-3">
            {SAFETY_GUIDELINES.map((tip) => (
              <li key={tip} className="flex items-start gap-3 text-sm text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 rounded-2xl border border-[#E5C99B] bg-[#FCF7EC] p-5 sm:p-6 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]" />
            <div>
              <p className="font-bold text-[#071E36]">Independent Verification Notice</p>
              <p className="mt-1 leading-relaxed text-slate-700">
                GharSetu Odisha connects property owners and property seekers. The platform does not
                automatically guarantee ownership, property condition, legal title, or transaction
                safety unless explicitly verified. Always inspect the property and documents
                independently before making any payment.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => {
  useEffect(() => {
    updateSeoMeta({
      title: 'Terms of Service — GharSetu Odisha',
      description: 'Terms governing use of GharSetu Odisha rental marketplace by visitors and owners.',
      canonicalPath: '/terms',
    });
  }, []);

  return (
    <div>
      <PolicyBanner eyebrow="Marketplace Terms" title="Terms of Service" />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural space-y-5 rounded-2xl p-6 sm:p-8 text-sm text-slate-700 leading-relaxed">
          <p>
            By accessing GharSetu Odisha, visitors and property owners agree to provide accurate
            information and comply with applicable Indian and Odisha state laws.
          </p>
          <p>
            <strong>1. Marketplace Role:</strong> GharSetu Odisha acts solely as a structured listing
            and discovery directory connecting owners and prospective tenants. We do not collect rent,
            hold deposits, or execute tenancy agreements on behalf of users.
          </p>
          <p>
            <strong>2. Accurate Listings:</strong> Owners must upload genuine photographs of the
            offered property, state true monthly rent, deposit, and utility arrangements, and promptly
            mark properties as Currently Rented once occupied.
          </p>
          <p>
            <strong>3. Moderation:</strong> Administrators may pause, reject, request edits on, or
            remove listings that violate accuracy, safety, duplicate, or anti-spam standards.
          </p>
        </div>
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC = () => {
  useEffect(() => {
    updateSeoMeta({
      title: 'Privacy Policy — GharSetu Odisha',
      description: 'How GharSetu Odisha handles owner verification records, enquiries, and local favorites.',
      canonicalPath: '/privacy',
    });
  }, []);

  return (
    <div>
      <PolicyBanner eyebrow="Data Protection" title="Privacy Policy" />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural space-y-5 rounded-2xl p-6 sm:p-8 text-sm text-slate-700 leading-relaxed">
          <p>
            <strong>1. Renters &amp; Visitors:</strong> Browsing rentals across Odisha requires no
            account. Saved properties and recent searches are stored locally in your browser.
            Enquiries you submit are delivered directly to the respective property owner.
          </p>
          <p>
            <strong>2. Owner Contact Controls:</strong> Owners control whether their phone number or
            WhatsApp contact is displayed publicly. Full contact records are protected from bulk
            scraping and only exposed per owner preferences.
          </p>
          <p>
            <strong>3. Verification Documents:</strong> Optional government ID and ownership proof
            images uploaded by owners are stored privately for moderation review and are never
            published on public listing pages.
          </p>
        </div>
      </div>
    </div>
  );
};

export const OwnerPolicyPage: React.FC = () => {
  useEffect(() => {
    updateSeoMeta({
      title: 'Owner Listing Policy — GharSetu Odisha',
      description: 'Standards for listing residential and commercial properties across Odisha.',
      canonicalPath: '/owner-policy',
    });
  }, []);

  return (
    <div>
      <PolicyBanner eyebrow="Owner Standards" title="Owner Listing Policy" />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural space-y-4 rounded-2xl p-6 sm:p-8 text-sm text-slate-700 leading-relaxed">
          <p>
            Every property listed on GharSetu Odisha must correspond to a real, rentable space located
            within Odisha&rsquo;s 30 districts.
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Only upload original photographs or short videos of the actual property.</li>
            <li>Select the accurate district, block or ULB, and locality—never mislead searchers.</li>
            <li>State monthly rent, security deposit, maintenance, and brokerage transparently.</li>
            <li>
              Mark occupied listings as <strong>Currently Rented</strong> immediately so renters do
              not waste visits on unavailable properties.
            </li>
            <li>Avoid posting duplicate listings for the same unit across multiple blocks.</li>
          </ul>
          <div className="pt-2">
            <Link
              to="/owner/list-property"
              className="inline-flex rounded-xl bg-[#EA580C] px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#C2410C]"
            >
              Create a Property Listing
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [config, setConfig] = useState<PublicRuntimeConfig | null>(null);

  useEffect(() => {
    updateSeoMeta({
      title: 'Contact & Support — GharSetu Odisha',
      description: 'Support and listing feedback channels for GharSetu Odisha.',
      canonicalPath: '/contact',
    });
    fetchPublicRuntimeConfig().then(setConfig);
  }, []);

  return (
    <div>
      <PolicyBanner
        eyebrow="Helpdesk"
        title="Contact & Support"
        subtitle="Need assistance with an owner verification request, geography correction, or listing report?"
      />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural rounded-2xl p-6 sm:p-8 space-y-4">
          {config?.supportEmail ? (
            <div className="flex items-center gap-3 text-sm font-medium text-slate-800">
              <Mail className="h-4 w-4 text-[#0F3D6E]" />
              <span>Support Email: {config.supportEmail}</span>
            </div>
          ) : (
            <p className="text-sm text-slate-600">
              Direct support email is managed by the site administrator through environment
              configuration.
            </p>
          )}

          {config?.supportPhone && (
            <div className="flex items-center gap-3 text-sm font-medium text-slate-800">
              <Phone className="h-4 w-4 text-[#0F3D6E]" />
              <span>Helpline: {config.supportPhone}</span>
            </div>
          )}

          <div className="border-t border-[#EFEAE0] pt-4 text-sm text-slate-600 leading-relaxed">
            To flag an inaccurate or suspicious rental listing, open that property&rsquo;s page and
            use the <strong>Report Listing</strong> control so moderators receive the exact Property
            Code and district metadata immediately.
          </div>
        </div>
      </div>
    </div>
  );
};
