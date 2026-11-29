import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Clock, Trash2 } from 'lucide-react';
import { fetchPublicProperties } from '../lib/marketplaceService';
import {
  clearRecentSearches,
  getRecentSearches,
  getSavedPropertyIds,
  RecentSearchEntry,
} from '../lib/localPreferences';
import { updateSeoMeta } from '../lib/seo';
import { PropertyListing } from '../types/marketplace';
import { PropertyCard } from '../components/PropertyCard';
import { ListingGridSkeleton } from '../components/ListingSkeleton';

export const SavedPropertiesPage: React.FC = () => {
  const [savedIds, setSavedIds] = useState<string[]>(() => getSavedPropertyIds());
  const [recentSearches, setRecentSearches] = useState<RecentSearchEntry[]>(() =>
    getRecentSearches()
  );
  const [allProperties, setAllProperties] = useState<PropertyListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    updateSeoMeta({
      title: 'Saved Properties & Recent Searches — GharSetu Odisha',
      description: 'View your locally saved Odisha rental properties and recent searches.',
      canonicalPath: '/saved',
    });

    const syncSaved = () => setSavedIds(getSavedPropertyIds());
    window.addEventListener('gharsetu-saved-changed', syncSaved);

    fetchPublicProperties()
      .then(setAllProperties)
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => window.removeEventListener('gharsetu-saved-changed', syncSaved);
  }, []);

  const savedProperties = useMemo(
    () => allProperties.filter((p) => savedIds.includes(p.id)),
    [allProperties, savedIds]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          Saved Properties & Recent Searches
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Saved locally in this browser — no renter account required. Unavailable or rented
          properties remain labeled clearly so you always see accurate status.
        </p>
      </div>

      {/* Recent Searches */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900">Recent Searches</h2>
          {recentSearches.length > 0 && (
            <button
              type="button"
              onClick={() => {
                clearRecentSearches();
                setRecentSearches([]);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear history
            </button>
          )}
        </div>

        {recentSearches.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {recentSearches.map((entry) => (
              <Link
                key={entry.id}
                to={entry.url}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:border-[#0F3D6E]"
              >
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {entry.label}
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-500">No recent searches recorded yet.</p>
        )}
      </section>

      {/* Saved Properties */}
      <section>
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Saved Rentals ({savedProperties.length})
        </h2>

        {loading ? (
          <div className="mt-4">
            <ListingGridSkeleton count={3} />
          </div>
        ) : savedProperties.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedProperties.map((prop) => (
              <PropertyCard key={prop.id} property={prop} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-8 text-center">
            <Bookmark className="mx-auto h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-800">
              You have not saved any properties yet.
            </p>
            <Link
              to="/odisha-rentals"
              className="mt-4 inline-flex rounded-lg bg-[#0F3D6E] px-4 py-2 text-sm font-semibold text-white"
            >
              Browse Odisha Rentals
            </Link>
          </div>
        )}
      </section>
    </div>
  );
};
