/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { ScrollToTop } from './components/ScrollToTop';
import { AuthProvider } from './context/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { DistrictsDirectoryPage } from './pages/DistrictsDirectoryPage';
import { HomePage } from './pages/HomePage';
import { ListPropertyWizardPage } from './pages/ListPropertyWizardPage';
import { OwnerAuthPage } from './pages/OwnerAuthPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import {
  AboutPage,
  ContactPage,
  OwnerPolicyPage,
  PrivacyPage,
  SafetyPage,
  TermsPage,
} from './pages/PolicyPages';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { SavedPropertiesPage } from './pages/SavedPropertiesPage';
import { SearchBrowsePage } from './pages/SearchBrowsePage';

const NotFoundPage: React.FC = () => (
  <div className="mx-auto max-w-lg px-4 py-20 text-center">
    <p className="font-mono text-[12px] font-bold uppercase tracking-wider text-[#5146E5]">404</p>
    <h1 className="mt-2 font-display text-[26px] sm:text-[28px] font-bold text-[#172033]">
      Page not found
    </h1>
    <p className="mt-2 text-[14px] text-[#64748B]">
      The requested Odisha rental page or listing route could not be found.
    </p>
    <div className="mt-6 flex justify-center gap-3">
      <Link
        to="/"
        className="btn-gradient-primary rounded-xl px-5 py-2.5 text-[13px] font-semibold"
      >
        Back to Home
      </Link>
      <Link
        to="/odisha-rentals"
        className="rounded-xl border border-[#E8EAF0] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#172033] hover:border-[#5146E5] hover:text-[#5146E5] transition-colors shadow-xs"
      >
        Browse Rentals
      </Link>
    </div>
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Layout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/odisha-rentals" element={<SearchBrowsePage />} />
              <Route path="/districts" element={<DistrictsDirectoryPage />} />
              <Route path="/odisha/:districtSlug" element={<SearchBrowsePage />} />
              <Route path="/odisha/:districtSlug/:blockSlug" element={<SearchBrowsePage />} />
              <Route
                path="/odisha/:districtSlug/locality/:localitySlug"
                element={<SearchBrowsePage />}
              />
              <Route path="/property/:slug" element={<PropertyDetailPage />} />
              <Route path="/saved" element={<SavedPropertiesPage />} />
              <Route path="/calculator" element={<CalculatorPage />} />

              <Route path="/owner/login" element={<OwnerAuthPage />} />
              <Route path="/owner/dashboard" element={<OwnerDashboardPage />} />
              <Route path="/owner/list-property" element={<ListPropertyWizardPage />} />

              <Route path="/admin" element={<AdminDashboardPage />} />

              <Route path="/about" element={<AboutPage />} />
              <Route path="/safety" element={<SafetyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/owner-policy" element={<OwnerPolicyPage />} />
              <Route path="/contact" element={<ContactPage />} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
