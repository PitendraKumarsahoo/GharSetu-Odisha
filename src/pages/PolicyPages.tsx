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
  <div className="banner-coastal-navy relative overflow-hidden border-b border-[#E8EAF0]">
    <div
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A]"
    />
    <div className="mx-auto max-w-4xl px-4 py-9 sm:px-6 lg:px-8">
      <p className="text-[12px] font-bold tracking-wide text-[#097B6E]">{eyebrow}</p>
      <h1 className="mt-1.5 font-display text-[26px] sm:text-[30px] font-extrabold tracking-tight text-[#172033]">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-2 max-w-2xl text-[13px] sm:text-[14px] text-[#64748B] leading-relaxed">
          {subtitle}
        </p>
      )}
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
    <div className="bg-[#FFFFFF] text-[#172033]">
      <PolicyBanner
        eyebrow="Statewide Rental Platform"
        title="About GharSetu Odisha"
        subtitle="A dedicated rental property discovery platform built specifically for Odisha’s cities, towns, subdivisions, blocks, and rural localities."
      />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="surface-architectural rounded-[16px] p-6">
            <h2 className="font-display text-[17px] font-bold text-[#172033]">
              Complete Odisha Administrative Hierarchy
            </h2>
            <p className="mt-2 text-[13px] sm:text-[14px] text-[#64748B] leading-relaxed">
              Renters can browse from Odisha down to all {ODISHA_GEOGRAPHY_METADATA.totalDistricts}{' '}
              districts, {ODISHA_GEOGRAPHY_METADATA.totalSubdivisions} subdivisions,{' '}
              {ODISHA_GEOGRAPHY_METADATA.totalBlocks} blocks, Urban Local Bodies, towns, localities,
              landmarks, and PIN codes.
            </p>
          </div>
          <div className="surface-soft-blue rounded-[16px] p-6">
            <h2 className="font-display text-[17px] font-bold text-[#172033]">
              Transparent Owner Availability
            </h2>
            <p className="mt-2 text-[13px] sm:text-[14px] text-[#64748B] leading-relaxed">
              Property seekers browse freely without mandatory sign-up. Property owners manage real
              occupancy cycles—marking occupied homes as Currently Rented and reactivating them when
              vacant.
            </p>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="font-display text-[20px] font-bold text-[#172033]">
            Frequently Asked Questions
          </h2>
          <div className="surface-architectural mt-4 divide-y divide-[#E8EAF0] rounded-[16px]">
            {MARKETPLACE_FAQS.map((faq) => (
              <div key={faq.question} className="p-5">
                <h3 className="text-[14px] font-semibold text-[#172033]">{faq.question}</h3>
                <p className="mt-1.5 text-[13px] text-[#64748B] leading-relaxed">{faq.answer}</p>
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
    <div className="bg-[#FFFFFF] text-[#172033]">
      <PolicyBanner
        eyebrow="Rent With Confidence"
        title="Rental Safety Guidelines"
        subtitle="Protect yourself when visiting properties, verifying ownership documents, and signing rental agreements."
      />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural rounded-[16px] p-6 sm:p-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#0DAB9A]/25 bg-[#E6FAF7] text-[#097B6E]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="font-display text-[17px] font-bold text-[#172033]">
              Essential Checklist Before Paying Any Deposit
            </h2>
          </div>
          <ul className="mt-5 space-y-3">
            {SAFETY_GUIDELINES.map((tip) => (
              <li key={tip} className="flex items-start gap-3 text-[13px] sm:text-[14px] text-[#172033]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0DAB9A]" />
                <span className="text-[#64748B]">{tip}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 rounded-[16px] border border-[#F58A35]/30 bg-[#FFF2E8] p-5 sm:p-6 text-[13px] sm:text-[14px] text-[#172033]">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#F58A35]" />
            <div>
              <p className="font-bold text-[#172033]">Independent Verification Notice</p>
              <p className="mt-1 leading-relaxed text-[#64748B]">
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
    <div className="bg-[#FFFFFF] text-[#172033]">
      <PolicyBanner eyebrow="Marketplace Terms" title="Terms of Service" />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural space-y-5 rounded-[16px] p-6 sm:p-8 text-[13px] sm:text-[14px] text-[#172033] leading-relaxed">
          <p className="text-[#64748B]">
            By accessing GharSetu Odisha, visitors and property owners agree to provide accurate
            information and comply with applicable Indian and Odisha state laws.
          </p>
          <p>
            <strong className="text-[#172033]">1. Marketplace Role:</strong>{' '}
            <span className="text-[#64748B]">
              GharSetu Odisha acts solely as a structured listing and discovery directory connecting
              owners and prospective tenants. We do not collect rent, hold deposits, or execute
              tenancy agreements on behalf of users.
            </span>
          </p>
          <p>
            <strong className="text-[#172033]">2. Accurate Listings:</strong>{' '}
            <span className="text-[#64748B]">
              Owners must upload genuine photographs of the offered property, state true monthly
              rent, deposit, and utility arrangements, and promptly mark properties as Currently
              Rented once occupied.
            </span>
          </p>
          <p>
            <strong className="text-[#172033]">3. Moderation:</strong>{' '}
            <span className="text-[#64748B]">
              Administrators may pause, reject, request edits on, or remove listings that violate
              accuracy, safety, duplicate, or anti-spam standards.
            </span>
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
    <div className="bg-[#FFFFFF] text-[#172033]">
      <PolicyBanner eyebrow="Data Protection" title="Privacy Policy" />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural space-y-5 rounded-[16px] p-6 sm:p-8 text-[13px] sm:text-[14px] text-[#172033] leading-relaxed">
          <p>
            <strong className="text-[#172033]">1. Renters &amp; Visitors:</strong>{' '}
            <span className="text-[#64748B]">
              Browsing rentals across Odisha requires no account. Saved properties and recent
              searches are stored locally in your browser. Enquiries you submit are delivered
              directly to the respective property owner.
            </span>
          </p>
          <p>
            <strong className="text-[#172033]">2. Owner Contact Controls:</strong>{' '}
            <span className="text-[#64748B]">
              Owners control whether their phone number or WhatsApp contact is displayed publicly.
              Full contact records are protected from bulk scraping and only exposed per owner
              preferences.
            </span>
          </p>
          <p>
            <strong className="text-[#172033]">3. Verification Documents:</strong>{' '}
            <span className="text-[#64748B]">
              Optional government ID and ownership proof images uploaded by owners are stored
              privately for moderation review and are never published on public listing pages.
            </span>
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
    <div className="bg-[#FFFFFF] text-[#172033]">
      <PolicyBanner eyebrow="Owner Standards" title="Owner Listing Policy" />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural space-y-4 rounded-[16px] p-6 sm:p-8 text-[13px] sm:text-[14px] text-[#172033] leading-relaxed">
          <p className="text-[#64748B]">
            Every property listed on GharSetu Odisha must correspond to a real, rentable space located
            within Odisha&rsquo;s 30 districts.
          </p>
          <ul className="list-disc space-y-2 pl-5 text-[#64748B]">
            <li>Only upload original photographs or short videos of the actual property.</li>
            <li>Select the accurate district, block or ULB, and locality—never mislead searchers.</li>
            <li>State monthly rent, security deposit, maintenance, and brokerage transparently.</li>
            <li>
              Mark occupied listings as <strong className="text-[#172033]">Currently Rented</strong>{' '}
              immediately so renters do not waste visits on unavailable properties.
            </li>
            <li>Avoid posting duplicate listings for the same unit across multiple blocks.</li>
          </ul>
          <div className="pt-2">
            <Link
              to="/owner/list-property"
              className="btn-cta-orange inline-flex rounded-xl px-5 py-2.5 text-[13px]"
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
    <div className="bg-[#FFFFFF] text-[#172033]">
      <PolicyBanner
        eyebrow="Helpdesk"
        title="Contact & Support"
        subtitle="Need assistance with an owner verification request, geography correction, or listing report?"
      />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="surface-architectural space-y-4 rounded-[16px] p-6 sm:p-8">
          {config?.supportEmail ? (
            <div className="flex items-center gap-3 text-[14px] font-medium text-[#172033]">
              <Mail className="h-4 w-4 text-[#5146E5]" />
              <span>Support Email: {config.supportEmail}</span>
            </div>
          ) : (
            <p className="text-[13px] sm:text-[14px] text-[#64748B]">
              Direct support email is managed by the site administrator through environment
              configuration.
            </p>
          )}

          {config?.supportPhone && (
            <div className="flex items-center gap-3 text-[14px] font-medium text-[#172033]">
              <Phone className="h-4 w-4 text-[#0DAB9A]" />
              <span>Helpline: {config.supportPhone}</span>
            </div>
          )}

          <div className="border-t border-[#E8EAF0] pt-4 text-[13px] sm:text-[14px] text-[#64748B] leading-relaxed">
            To flag an inaccurate or suspicious rental listing, open that property&rsquo;s page and
            use the <strong className="text-[#172033]">Report Listing</strong> control so moderators
            receive the exact Property Code and district metadata immediately.
          </div>
        </div>
      </div>
    </div>
  );
};
