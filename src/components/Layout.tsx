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
    `relative py-1.5 text-[13px] lg:text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
      isActive
        ? 'text-[#5146E5] font-semibold after:absolute after:inset-x-0 after:-bottom-[18px] after:h-[2.5px] after:rounded-full after:bg-gradient-to-r after:from-[#5146E5] after:to-[#8B5CF6]'
        : 'text-[#64748B] hover:text-[#172033]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#172033]">
      <header className="sticky top-0 z-40 border-b border-[#E8EAF0] bg-[#FFFFFF]/95 backdrop-blur-xl shadow-[0_6px_22px_-12px_rgba(23,32,51,0.12)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-[16px] font-bold tracking-tight text-[#172033] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5146E5]"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0 shadow-xs rounded-[8px]"
            >
              <defs>
                <linearGradient id="gharsetuLogoGrad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#5146E5" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              <rect width="28" height="28" rx="8" fill="url(#gharsetuLogoGrad)" />
              <path
                d="M7 14.2L14 8.2L21 14.2V21H16.3V16H11.7V21H7V14.2Z"
                fill="#FFFFFF"
              />
              <path d="M14 5.5L23 13.2" stroke="#F58A35" strokeWidth="2.1" strokeLinecap="round" />
              <path d="M14 5.5L5 13.2" stroke="#0DAB9A" strokeWidth="2.1" strokeLinecap="round" />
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
              Dashboard
            </NavLink>
          </nav>

          {/* Zone 3: Single Primary Orange CTA (+ compact mobile icons & menu toggle) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/odisha-rentals"
              aria-label="Search rentals"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] text-[#64748B] hover:border-[#5146E5] hover:text-[#5146E5] lg:hidden transition-colors"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/saved"
              aria-label="Saved properties"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] text-[#64748B] hover:border-[#5146E5] hover:text-[#5146E5] lg:hidden transition-colors"
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/owner/list-property"
              className="btn-cta-orange hidden sm:inline-flex items-center justify-center rounded-xl px-4 py-2 text-[13px] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F58A35]"
            >
              List Your Property
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EAF0] bg-[#F8FAFC] text-[#64748B] hover:bg-[#F5F3FF] hover:text-[#5146E5] lg:hidden transition-colors"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#E8EAF0] bg-white px-4 py-4 shadow-xl lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              <Link
                to="/odisha-rentals"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#172033] hover:bg-[#F5F3FF] hover:text-[#5146E5]"
              >
                Rent Properties
              </Link>
              <Link
                to="/districts"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#172033] hover:bg-[#F5F3FF] hover:text-[#5146E5]"
              >
                All 30 Districts
              </Link>
              <Link
                to="/saved"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#172033] hover:bg-[#F5F3FF] hover:text-[#5146E5]"
              >
                Saved Properties
              </Link>
              <Link
                to="/calculator"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#172033] hover:bg-[#F5F3FF] hover:text-[#5146E5]"
              >
                Rent &amp; EMI Calculator
              </Link>
              <Link
                to="/safety"
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#172033] hover:bg-[#F5F3FF] hover:text-[#5146E5]"
              >
                Safety Guidelines
              </Link>
              <Link
                to={firebaseUser ? '/owner/dashboard' : '/owner/login'}
                className="rounded-xl px-3.5 py-2.5 text-[14px] font-medium text-[#172033] hover:bg-[#F5F3FF] hover:text-[#5146E5]"
              >
                Dashboard
              </Link>
              <Link
                to="/owner/list-property"
                className="btn-cta-orange mt-2 inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-[13px]"
              >
                List Your Property
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="mt-1 rounded-xl px-3.5 py-2 text-[12px] font-medium text-[#64748B] hover:bg-[#F5F3FF] hover:text-[#5146E5]"
                >
                  Moderation Console
                </Link>
              )}
              <div className="mt-3 border-t border-[#E8EAF0] pt-3">
                <PWAInstallButton variant="banner" />
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1 bg-[#FFFFFF]">{children}</main>

      <footer className="relative overflow-hidden border-t border-[#E8EAF0] bg-[#F5F3FF] text-[#64748B]">
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A]"
        />

        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-4">
              <Link to="/" className="font-display text-[18px] font-bold tracking-tight text-[#172033]">
                GharSetu Odisha
              </Link>
              <p className="mt-1.5 text-[13px] font-semibold text-[#5146E5]">
                Find Your Perfect Space in Odisha.
              </p>
              <p className="mt-3 max-w-sm text-[13px] text-[#64748B] leading-relaxed">
                Odisha&rsquo;s structured rental marketplace connecting property owners directly
                with renters across all 30 districts, 314 blocks, and urban local bodies.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#0DAB9A]/25 bg-white px-3.5 py-2 text-[12px] font-medium text-[#172033] shadow-xs">
                <ShieldCheck className="h-4 w-4 text-[#0DAB9A] shrink-0" aria-hidden="true" />
                <span>Direct owner contact &middot; No renter login required</span>
              </div>
              <div className="mt-4">
                <PWAInstallButton variant="header" />
              </div>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-[12px] font-bold text-[#172033]">Categories</h3>
              <ul className="mt-3.5 space-y-2 text-[13px]">
                <li>
                  <Link to="/odisha-rentals?type=Independent%20House" className="hover:text-[#5146E5] transition-colors">
                    Homes &amp; Villas
                  </Link>
                </li>
                <li>
                  <Link to="/odisha-rentals?type=Apartment%20%2F%20Flat" className="hover:text-[#5146E5] transition-colors">
                    Flats &amp; Apartments
                  </Link>
                </li>
                <li>
                  <Link to="/odisha-rentals?type=PG" className="hover:text-[#5146E5] transition-colors">
                    PG &amp; Hostels
                  </Link>
                </li>
                <li>
                  <Link to="/odisha-rentals?type=Room" className="hover:text-[#5146E5] transition-colors">
                    Single Rooms
                  </Link>
                </li>
                <li>
                  <Link to="/odisha-rentals?tenant=Student" className="hover:text-[#5146E5] transition-colors">
                    Student Housing
                  </Link>
                </li>
                <li>
                  <Link to="/odisha-rentals?category=commercial" className="hover:text-[#5146E5] transition-colors">
                    Commercial Spaces
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-[12px] font-bold text-[#172033]">District Directory</h3>
              <ul className="mt-3.5 space-y-2 text-[13px]">
                <li>
                  <Link to="/districts" className="hover:text-[#5146E5] transition-colors">
                    All 30 Districts
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/khordha" className="hover:text-[#5146E5] transition-colors">
                    Bhubaneswar / Khordha
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/cuttack" className="hover:text-[#5146E5] transition-colors">
                    Cuttack
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/puri" className="hover:text-[#5146E5] transition-colors">
                    Puri
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/sundargarh" className="hover:text-[#5146E5] transition-colors">
                    Rourkela / Sundargarh
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/sambalpur" className="hover:text-[#5146E5] transition-colors">
                    Sambalpur
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-[12px] font-bold text-[#172033]">Owners &amp; Tools</h3>
              <ul className="mt-3.5 space-y-2 text-[13px]">
                <li>
                  <Link to="/owner/list-property" className="text-[#E26713] hover:underline font-semibold">
                    List Your Property
                  </Link>
                </li>
                <li>
                  <Link to="/owner/dashboard" className="hover:text-[#5146E5] transition-colors">
                    Owner Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/owner/login" className="hover:text-[#5146E5] transition-colors">
                    Owner Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/calculator" className="hover:text-[#5146E5] transition-colors">
                    Rent &amp; EMI Calculator
                  </Link>
                </li>
                <li>
                  <Link to="/saved" className="hover:text-[#5146E5] transition-colors">
                    Saved Properties
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-[12px] font-bold text-[#172033]">Trust &amp; Contact</h3>
              <ul className="mt-3.5 space-y-2 text-[13px]">
                <li>
                  <Link to="/safety" className="hover:text-[#5146E5] transition-colors">
                    Rental Safety
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-[#5146E5] transition-colors">
                    About GharSetu
                  </Link>
                </li>
                <li>
                  <Link to="/owner-policy" className="hover:text-[#5146E5] transition-colors">
                    Owner Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-[#5146E5] transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-[#5146E5] transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#5146E5] transition-colors">
                    Contact &amp; Support
                  </Link>
                </li>
              </ul>
              {(runtimeConfig?.supportEmail || runtimeConfig?.supportPhone) && (
                <div className="mt-3.5 border-t border-[#E8EAF0] pt-3 text-[11px] text-[#64748B] space-y-1">
                  {runtimeConfig.supportEmail && <p className="truncate">{runtimeConfig.supportEmail}</p>}
                  {runtimeConfig.supportPhone && <p className="font-mono">{runtimeConfig.supportPhone}</p>}
                </div>
              )}
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-[#E8EAF0] pt-6 text-[11px] text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-3xl leading-relaxed">
              Disclaimer: GharSetu Odisha connects property owners and property seekers. The platform
              does not automatically guarantee ownership, property condition, legal title, or
              transaction safety unless explicitly verified. Always inspect the property and
              documents independently before making any payment.
            </p>
            <p className="whitespace-nowrap shrink-0 font-semibold text-[#172033]">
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
