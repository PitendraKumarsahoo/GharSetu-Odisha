import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Mail, Phone, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ODISHA_GEOGRAPHY_METADATA } from '../data/odishaGeography';
import { MARKETPLACE_FAQS, SAFETY_GUIDELINES } from '../data/propertyCatalog';
import { fetchPublicRuntimeConfig, PublicRuntimeConfig } from '../lib/marketplaceService';
import { updateSeoMeta } from '../lib/seo';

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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-slate-900">About GharSetu Odisha</h1>
      <p className="mt-3 text-base text-slate-600 leading-relaxed">
        GharSetu Odisha (&ldquo;Find Your Place. Make It Home.&rdquo;) is a dedicated rental property
        discovery platform built specifically for Odisha&rsquo;s cities, towns, subdivisions,
        blocks, and rural localities.
      </p>

      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Complete Odisha Administrative Hierarchy
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Renters can browse from Odisha down to all {ODISHA_GEOGRAPHY_METADATA.totalDistricts}{' '}
            districts, {ODISHA_GEOGRAPHY_METADATA.totalSubdivisions} subdivisions,{' '}
            {ODISHA_GEOGRAPHY_METADATA.totalBlocks} blocks, Urban Local Bodies, towns, localities,
            landmarks, and PIN codes.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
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
        <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
        <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-xs">
          {MARKETPLACE_FAQS.map((faq) => (
            <div key={faq.question} className="p-5">
              <h3 className="text-sm font-semibold text-slate-900">{faq.question}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Safety Guidelines</h1>
          <p className="text-sm text-slate-600">
            Protect yourself when visiting properties, verifying documents, and signing agreements.
          </p>
        </div>
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-semibold text-slate-900">
          Essential Checklist Before Paying Any Deposit
        </h2>
        <ul className="mt-4 space-y-3">
          {SAFETY_GUIDELINES.map((tip) => (
            <li key={tip} className="flex items-start gap-3 text-sm text-slate-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Independent Verification Notice</p>
            <p className="mt-1 leading-relaxed">
              GharSetu Odisha connects property owners and property seekers. The platform does not
              automatically guarantee ownership, property condition, legal title, or transaction
              safety unless explicitly verified. Always inspect the property and documents
              independently before making any payment.
            </p>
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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-slate-900">Terms of Service</h1>
      <div className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700 leading-relaxed shadow-xs">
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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-slate-900">Privacy Policy</h1>
      <div className="mt-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700 leading-relaxed shadow-xs">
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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-slate-900">Owner Listing Policy</h1>
      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700 leading-relaxed shadow-xs">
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
            className="inline-flex rounded-xl bg-[#EA580C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#C2410C]"
          >
            Create a Property Listing
          </Link>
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
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold text-slate-900">Contact &amp; Support</h1>
      <p className="mt-2 text-sm text-slate-600">
        Need assistance with an owner verification request, geography correction, or listing report?
      </p>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs">
        {config?.supportEmail ? (
          <div className="flex items-center gap-3 text-sm text-slate-800">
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
          <div className="flex items-center gap-3 text-sm text-slate-800">
            <Phone className="h-4 w-4 text-[#0F3D6E]" />
            <span>Helpline: {config.supportPhone}</span>
          </div>
        )}

        <div className="border-t border-slate-100 pt-4 text-sm text-slate-600">
          To flag an inaccurate or suspicious rental listing, open that property&rsquo;s page and
          use the <strong>Report Listing</strong> control so moderators receive the exact Property
          Code and district metadata immediately.
        </div>
      </div>
    </div>
  );
};
