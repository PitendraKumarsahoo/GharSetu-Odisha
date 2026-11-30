import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bookmark, Menu, Search, X } from 'lucide-react';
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
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'text-[#0F3D6E] underline underline-offset-8 decoration-2 decoration-[#EA580C]'
        : 'text-slate-600 hover:text-[#0F3D6E]'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="font-display text-lg font-extrabold tracking-tight text-[#0F3D6E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F3D6E]"
          >
            GharSetu Odisha
          </Link>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/saved"
              aria-label="Saved properties"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/owner/list-property"
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              List Your Property
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              <Link
                to="/odisha-rentals"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Browse Rentals
              </Link>
              <Link
                to="/districts"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                All 30 Districts
              </Link>
              <Link
                to="/saved"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Saved &amp; Recent Searches
              </Link>
              <Link
                to="/safety"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Safety Guidelines
              </Link>
              <Link
                to={firebaseUser ? '/owner/dashboard' : '/owner/login'}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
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
                  className="mt-1 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Moderation Console
                </Link>
              )}
              <div className="mt-3 pt-3 border-t border-slate-100">
                <PWAInstallButton variant="banner" />
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-800 bg-[#0B2542] text-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <Link to="/" className="font-display text-xl font-extrabold tracking-tight text-white">
                GharSetu Odisha
              </Link>
              <p className="mt-2 text-sm font-medium text-[#5EEAD4]">
                Find Your Place. Make It Home.
              </p>
              <p className="mt-3 max-w-sm text-sm text-slate-300 leading-relaxed">
                Odisha&rsquo;s structured rental discovery platform connecting real property owners
                with rent seekers across all 30 districts, 314 blocks, and urban local bodies.
              </p>
              <div className="mt-5">
                <PWAInstallButton variant="header" />
              </div>
            </div>

            <div className="md:col-span-2">
              <h3 className="text-sm font-semibold text-white">Explore</h3>
              <ul className="mt-3.5 space-y-2.5 text-sm text-slate-300">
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
              </ul>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-semibold text-white">For Property Owners</h3>
              <ul className="mt-3.5 space-y-2.5 text-sm text-slate-300">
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
              <h3 className="text-sm font-semibold text-white">Trust &amp; Safety</h3>
              <ul className="mt-3.5 space-y-2.5 text-sm text-slate-300">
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
                <div className="mt-4 pt-3 border-t border-slate-700/80 text-xs text-slate-300 space-y-1">
                  {runtimeConfig.supportEmail && <p>Support: {runtimeConfig.supportEmail}</p>}
                  {runtimeConfig.supportPhone && <p>Helpline: {runtimeConfig.supportPhone}</p>}
                </div>
              )}
            </div>
          </div>

          <div className="mt-12 border-t border-slate-800 pt-6 text-xs text-slate-400 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-3xl leading-relaxed">
              Disclaimer: GharSetu Odisha connects property owners and property seekers. The platform
              does not automatically guarantee ownership, property condition, legal title, or
              transaction safety unless explicitly verified. Always inspect the property and
              documents independently before making any payment.
            </p>
            <p className="whitespace-nowrap shrink-0 text-slate-300">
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
