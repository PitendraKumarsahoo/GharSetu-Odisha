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
    `relative py-1 text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 ${
      isActive
        ? 'text-[#0F3D6E] after:absolute after:inset-x-0 after:-bottom-[19px] after:h-[2.5px] after:bg-[#EA580C]'
        : 'text-slate-600 hover:text-[#0F3D6E]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F3EC] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-[#E5DFD3] bg-[#FDFCF9]/95 backdrop-blur-md shadow-[0_2px_14px_-6px_rgba(7,30,54,0.12)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-[#071E36] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F3D6E]"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="28" height="28" rx="7" fill="#0F3D6E" />
              <path
                d="M6.5 14.5L14 8L21.5 14.5V21H16.5V16H11.5V21H6.5V14.5Z"
                fill="#F6F3EC"
              />
              <path d="M14 5.5L23.5 13.5" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M14 5.5L4.5 13.5" stroke="#5EEAD4" strokeWidth="2.2" strokeLinecap="round" />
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DFD3] bg-white text-slate-700 hover:border-[#0F3D6E] hover:text-[#0F3D6E] lg:hidden"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/saved"
              aria-label="Saved properties"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DFD3] bg-white text-slate-700 hover:border-[#0F3D6E] hover:text-[#0F3D6E] lg:hidden"
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/owner/list-property"
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-gradient-to-b from-[#F06418] to-[#EA580C] px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_-6px_rgba(234,88,12,0.65)] hover:from-[#EA580C] hover:to-[#C2410C] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              List Your Property
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5DFD3] bg-white text-slate-700 hover:bg-[#F6F3EC] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E5DFD3] bg-[#FDFCF9] px-4 py-4 shadow-lg lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              <Link
                to="/odisha-rentals"
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-[#EFEAE0]/70"
              >
                Browse Rentals
              </Link>
              <Link
                to="/districts"
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-[#EFEAE0]/70"
              >
                All 30 Districts
              </Link>
              <Link
                to="/saved"
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-[#EFEAE0]/70"
              >
                Saved &amp; Recent Searches
              </Link>
              <Link
                to="/safety"
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-[#EFEAE0]/70"
              >
                Safety Guidelines
              </Link>
              <Link
                to={firebaseUser ? '/owner/dashboard' : '/owner/login'}
                className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-[#EFEAE0]/70"
              >
                {firebaseUser ? 'Owner Dashboard' : 'Owner Login'}
              </Link>
              <Link
                to="/owner/list-property"
                className="mt-2 inline-flex items-center justify-center rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white"
              >
                List Your Property
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="mt-1 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-[#EFEAE0]/70"
                >
                  Moderation Console
                </Link>
              )}
              <div className="mt-3 pt-3 border-t border-[#E5DFD3]">
                <PWAInstallButton variant="banner" />
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="relative overflow-hidden border-t border-[#143B64] bg-gradient-to-b from-[#081F37] to-[#051526] text-slate-200">
        {/* Warm Sandstone Gold Top Accent */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#0D9488] via-[#C89B54] to-[#EA580C]"
        />

        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <Link to="/" className="font-display text-xl font-extrabold tracking-tight text-white">
                GharSetu Odisha
              </Link>
              <p className="mt-2 text-sm font-semibold text-[#5EEAD4]">
                Find Your Place. Make It Home.
              </p>
              <p className="mt-3 max-w-sm text-sm text-slate-300/90 leading-relaxed">
                Odisha&rsquo;s structured rental discovery marketplace connecting property owners
                directly with tenants across all 30 districts, 314 blocks, and urban local bodies.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200">
                <ShieldCheck className="h-4 w-4 text-[#5EEAD4] shrink-0" aria-hidden="true" />
                <span>Zero brokerage claim &middot; No renter login required</span>
              </div>
              <div className="mt-5">
                <PWAInstallButton variant="header" />
              </div>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#D4A85F]">Explore</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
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
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#D4A85F]">
                For Property Owners
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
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
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#D4A85F]">
                Trust &amp; Safety
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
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
                <div className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-300 space-y-1">
                  {runtimeConfig.supportEmail && <p>Support: {runtimeConfig.supportEmail}</p>}
                  {runtimeConfig.supportPhone && <p>Helpline: {runtimeConfig.supportPhone}</p>}
                </div>
              )}
            </div>
          </div>

          <div className="mt-12 border-t border-white/10 pt-6 text-xs text-slate-400 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
