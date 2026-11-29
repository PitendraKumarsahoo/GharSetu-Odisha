import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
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
        ? 'text-[#0F3D6E] underline underline-offset-8 decoration-2 decoration-[#0F3D6E]'
        : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-[#0F3D6E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F3D6E]"
          >
            GharSetu Odisha
          </Link>

          {/* Zone 2: 5 concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
            <NavLink to="/odisha-rentals" className={navLinkClass}>
              Browse Rentals
            </NavLink>
            <NavLink to="/districts" className={navLinkClass}>
              Districts
            </NavLink>
            <NavLink to="/owner/list-property" className={navLinkClass}>
              List Property
            </NavLink>
            <NavLink to="/saved" className={navLinkClass}>
              Saved
            </NavLink>
            <NavLink to="/safety" className={navLinkClass}>
              Safety
            </NavLink>
          </nav>

          {/* Zone 3: Single Primary Action (+ responsive menu toggle on mobile) */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={firebaseUser ? '/owner/dashboard' : '/owner/login'}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#0F3D6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B2E54] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F3D6E]"
            >
              {firebaseUser ? 'Owner Dashboard' : 'Owner Login'}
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
                to="/owner/list-property"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                List Property
              </Link>
              <Link
                to="/saved"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Saved & Recent Searches
              </Link>
              <Link
                to="/safety"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Safety Guidelines
              </Link>
              <Link
                to={firebaseUser ? '/owner/dashboard' : '/owner/login'}
                className="mt-2 inline-flex items-center justify-center rounded-lg bg-[#0F3D6E] px-4 py-2.5 text-sm font-semibold text-white"
              >
                {firebaseUser ? 'Owner Dashboard' : 'Owner Login'}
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

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="md:col-span-1">
              <Link to="/" className="font-display text-lg font-bold text-[#0F3D6E]">
                GharSetu Odisha
              </Link>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Find a Place. Make It Home. Structured rental discovery across all 30 districts and
                314 blocks of Odisha.
              </p>
              <div className="mt-4">
                <PWAInstallButton variant="header" />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900">Discovery</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link to="/odisha-rentals" className="hover:text-[#0F3D6E]">
                    Browse Properties
                  </Link>
                </li>
                <li>
                  <Link to="/districts" className="hover:text-[#0F3D6E]">
                    Odisha District Directory
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/khordha" className="hover:text-[#0F3D6E]">
                    Khordha District
                  </Link>
                </li>
                <li>
                  <Link to="/odisha/cuttack" className="hover:text-[#0F3D6E]">
                    Cuttack District
                  </Link>
                </li>
                <li>
                  <Link to="/saved" className="hover:text-[#0F3D6E]">
                    Saved Properties
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900">For Property Owners</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link to="/owner/list-property" className="hover:text-[#0F3D6E]">
                    List Your Property
                  </Link>
                </li>
                <li>
                  <Link to="/owner/login" className="hover:text-[#0F3D6E]">
                    Owner Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/owner/dashboard" className="hover:text-[#0F3D6E]">
                    Manage Listings
                  </Link>
                </li>
                <li>
                  <Link to="/owner-policy" className="hover:text-[#0F3D6E]">
                    Owner Listing Policy
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-900">Trust & Policies</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  <Link to="/about" className="hover:text-[#0F3D6E]">
                    About GharSetu Odisha
                  </Link>
                </li>
                <li>
                  <Link to="/safety" className="hover:text-[#0F3D6E]">
                    Safety Guidelines
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-[#0F3D6E]">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-[#0F3D6E]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[#0F3D6E]">
                    Contact & Support
                  </Link>
                </li>
              </ul>
              {(runtimeConfig?.supportEmail || runtimeConfig?.supportPhone) && (
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                  {runtimeConfig.supportEmail && <p>Support: {runtimeConfig.supportEmail}</p>}
                  {runtimeConfig.supportPhone && <p>Helpline: {runtimeConfig.supportPhone}</p>}
                </div>
              )}
            </div>
          </div>

          <div className="mt-10 border-t border-slate-200 pt-6 text-xs text-slate-500 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-3xl leading-relaxed">
              Disclaimer: GharSetu Odisha connects property owners and property seekers. The platform
              does not automatically guarantee ownership, property condition, legal title, or
              transaction safety unless explicitly verified. Always inspect the property and
              documents independently before making any payment.
            </p>
            <p className="whitespace-nowrap shrink-0">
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
