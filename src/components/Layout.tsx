import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bookmark, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchPublicRuntimeConfig, PublicRuntimeConfig } from '../lib/marketplaceService';
import { OfflineIndicator, PWAInstallButton } from './PWAComponents';
import { RentalSafetyModal } from './RentalSafetyModal';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, isAdmin } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [runtimeConfig, setRuntimeConfig] = useState<PublicRuntimeConfig | null>(null);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    fetchPublicRuntimeConfig().then(setRuntimeConfig);
  }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-[13px] lg:text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
      isActive
        ? 'text-white font-semibold after:absolute after:inset-x-0 after:-bottom-[19px] after:h-[2.5px] after:rounded-full after:bg-gradient-to-r after:from-[#4169F5] after:to-[#7955E8]'
        : 'text-slate-300 hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F1F2FC] text-[#17233D]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#101B35]/95 backdrop-blur-md shadow-[0_6px_24px_-8px_rgba(16,27,53,0.45)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-[17px] font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4169F5]"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <defs>
                <linearGradient id="gharsetuLogoGrad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#4169F5" />
                  <stop offset="100%" stopColor="#7955E8" />
                </linearGradient>
              </defs>
              <rect width="28" height="28" rx="8" fill="url(#gharsetuLogoGrad)" />
              <path
                d="M7 14.2L14 8.2L21 14.2V21H16.3V16H11.7V21H7V14.2Z"
                fill="#FFFFFF"
              />
              <path d="M14 5.5L23 13.2" stroke="#F28A35" strokeWidth="2.1" strokeLinecap="round" />
              <path d="M14 5.5L5 13.2" stroke="#16B8A6" strokeWidth="2.1" strokeLinecap="round" />
            </svg>
            <span>GharSetu Odisha</span>
          </Link>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-8">
            <NavLink to="/odisha-rentals" className={navLinkClass}>
              Rent
            </NavLink>
            <NavLink to="/districts" className={navLinkClass}>
              Districts
            </NavLink>
            <NavLink to="/saved" className={navLinkClass}>
              Saved
            </NavLink>
            <NavLink to="/safety" className={navLinkClass}>
              Safety
            </NavLink>
            <NavLink
              to={firebaseUser ? '/owner/dashboard' : '/owner/login'}
              className={navLinkClass}
            >
              {firebaseUser ? 'Dashboard' : 'Owner Login'}
            </NavLink>
          </nav>

          {/* Zone 3: Single Primary Action (+ compact mobile icons & menu toggle) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/odisha-rentals"
              aria-label="Search rentals"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#172747] text-slate-200 hover:border-[#4169F5] hover:text-white lg:hidden transition-colors"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/saved"
              aria-label="Saved properties"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#172747] text-slate-200 hover:border-[#4169F5] hover:text-white lg:hidden transition-colors"
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/owner/list-property"
              className="btn-cta-orange hidden sm:inline-flex items-center justify-center rounded-xl px-4 py-2 text-[13px] font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F28A35]"
            >
              List Your Property
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#172747] text-slate-200 hover:bg-[#1E325B] lg:hidden transition-colors"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[#172747] px-4 py-4 shadow-xl lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              <Link
                to="/odisha-rentals"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-slate-100 hover:bg-white/10"
              >
                Browse Rentals
              </Link>
              <Link
                to="/districts"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-slate-100 hover:bg-white/10"
              >
                All 30 Districts
              </Link>
              <Link
                to="/saved"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-slate-100 hover:bg-white/10"
              >
                Saved &amp; Recent Searches
              </Link>
              <Link
                to="/calculator"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-slate-100 hover:bg-white/10"
              >
                Rent &amp; EMI Calculator
              </Link>
              <Link
                to="/safety"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-slate-100 hover:bg-white/10"
              >
                Safety Guidelines
              </Link>
              <Link
                to={firebaseUser ? '/owner/dashboard' : '/owner/login'}
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-slate-100 hover:bg-white/10"
              >
                {firebaseUser ? 'Owner Dashboard' : 'Owner Login'}
              </Link>
              <Link
                to="/owner/list-property"
                className="btn-cta-orange mt-2 inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-[13px] font-semibold"
              >
                List Your Property
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="mt-1 rounded-xl px-3.5 py-2 text-[12px] font-medium text-slate-300 hover:bg-white/10"
                >
                  Moderation Console
                </Link>
              )}
              <div className="mt-3 border-t border-white/10 pt-3">
                <PWAInstallButton variant="banner" />
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="relative overflow-hidden border-t border-white/10 bg-[#101B35] text-slate-200">
        {/* Blue-to-Violet-to-Teal Signature Trim */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]"
        />

        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <Link to="/" className="font-display text-[19px] font-bold tracking-tight text-white">
                GharSetu Odisha
              </Link>
              <p className="mt-1.5 text-[13px] font-semibold text-[#16B8A6]">
                Find Your Place. Make It Home.
              </p>
              <p className="mt-3 max-w-sm text-[13px] text-slate-300 leading-relaxed">
                Odisha&rsquo;s structured rental discovery marketplace connecting property owners
                directly with tenants across all 30 districts, 314 blocks, and urban local bodies.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#172747] px-3.5 py-2 text-[12px] text-slate-200">
                <ShieldCheck className="h-4 w-4 text-[#16B8A6] shrink-0" aria-hidden="true" />
                <span>Direct owner contact &middot; No renter login required</span>
              </div>
              <div className="mt-5">
                <PWAInstallButton variant="header" />
              </div>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-[12px] font-semibold tracking-wide text-[#9EB4FF]">Explore</h3>
              <ul className="mt-4 space-y-2.5 text-[13px] text-slate-300">
                <li>
                  <Link to="/odisha-rentals" className="hover:text-white transition-colors">
                    Browse Rentals
                  </Link>
                </li>
                <li>
                  <Link to="/districts" className="hover:text-white transition-colors">
                    All 30 Districts
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/khordha" className="hover:text-white transition-colors">
                    Bhubaneswar / Khordha
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/cuttack" className="hover:text-white transition-colors">
                    Cuttack
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/puri" className="hover:text-white transition-colors">
                    Puri
                  </Link>
                </li>
                <li>
                  <Link to="/saved" className="hover:text-white transition-colors">
                    Saved Properties
                  </Link>
                </li>
                <li>
                  <Link to="/calculator" className="hover:text-white transition-colors">
                    Rent &amp; EMI Calculator
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-[12px] font-semibold tracking-wide text-[#9EB4FF]">
                For Property Owners
              </h3>
              <ul className="mt-4 space-y-2.5 text-[13px] text-slate-300">
                <li>
                  <Link to="/owner/list-property" className="hover:text-white transition-colors">
                    List Your Property
                  </Link>
                </li>
                <li>
                  <Link to="/owner/login" className="hover:text-white transition-colors">
                    Owner Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/owner/dashboard" className="hover:text-white transition-colors">
                    Owner Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/owner-policy" className="hover:text-white transition-colors">
                    Owner Listing Policy
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-[12px] font-semibold tracking-wide text-[#9EB4FF]">
                Trust &amp; Safety
              </h3>
              <ul className="mt-4 space-y-2.5 text-[13px] text-slate-300">
                <li>
                  <Link to="/safety" className="hover:text-white transition-colors">
                    Rental Safety Guidelines
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-white transition-colors">
                    About GharSetu Odisha
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-white transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-white transition-colors">
                    Contact &amp; Support
                  </Link>
                </li>
              </ul>
              {(runtimeConfig?.supportEmail || runtimeConfig?.supportPhone) && (
                <div className="mt-4 border-t border-white/10 pt-3 text-[12px] text-slate-300 space-y-1">
                  {runtimeConfig.supportEmail && <p>Support: {runtimeConfig.supportEmail}</p>}
                  {runtimeConfig.supportPhone && <p>Helpline: {runtimeConfig.supportPhone}</p>}
                </div>
              )}
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-[12px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-3xl leading-relaxed">
              Disclaimer: GharSetu Odisha connects property owners and property seekers. The platform
              does not automatically guarantee ownership, property condition, legal title, or
              transaction safety unless explicitly verified. Always inspect the property and
              documents independently before making any payment.
            </p>
            <p className="whitespace-nowrap shrink-0 font-medium text-slate-300">
              &copy; {new Date().getFullYear()} GharSetu Odisha
            </p>
          </div>
        </div>
      </footer>

      <OfflineIndicator />
      <RentalSafetyModal />
    </div>
  );
};
