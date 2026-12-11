import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Heart, Trash2 } from 'lucide-react';
import { fetchPublicProperties } from '../lib/marketplaceService';
import {
  clearRecentSearches,
  getRecentSearches,
  getSavedPropertyIds,
  RecentSearchEntry,
} from '../lib/localPreferences';
import { updateSeoMeta } from '../lib/seo';
import { PropertyListing } from '../types/marketplace';
import { EmptyState } from '../components/EmptyState';
import { ListingGridSkeleton } from '../components/ListingSkeleton';
import { PropertyCard } from '../components/PropertyCard';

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
    <div>
      <div className="banner-coastal-navy relative overflow-hidden border-b border-[#143B64] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#0D9488] via-[#C89B54] to-[#EA580C]"
        />
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>No Renter Account Required</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Saved Properties &amp; Recent Searches
          </h1>
          <p className="mt-1.5 text-sm text-slate-200">
            Saved locally in this browser. Availability updates reflect live owner status from the
            database.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
        {/* Recent Searches */}
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-[#071E36]">Recent Searches</h2>
            {recentSearches.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearRecentSearches();
                  setRecentSearches([]);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear history
              </button>
            )}
          </div>

          {recentSearches.length > 0 ? (
            <div className="mt-3.5 flex flex-wrap gap-2.5">
              {recentSearches.map((entry) => (
                <Link
                  key={entry.id}
                  to={entry.url}
                  className="surface-architectural inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold text-[#0F3D6E] hover:border-[#0F3D6E] transition-colors"
                >
                  <Clock className="h-3.5 w-3.5 text-[#0D9488]" />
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
          <h2 className="font-display text-lg font-extrabold text-[#071E36]">
            Saved Rentals ({savedProperties.length})
          </h2>

          {loading ? (
            <div className="mt-4">
              <ListingGridSkeleton count={3} />
            </div>
          ) : savedProperties.length > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {savedProperties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          ) : (
            <div className="mt-5">
              <EmptyState
                title="You have not saved any properties yet"
                description="Tap the heart icon on any Odisha rental listing to shortlist homes, rooms, or commercial spaces here."
                primaryAction={{ label: 'Browse Odisha Rentals', to: '/odisha-rentals' }}
                secondaryAction={{ label: 'Explore Districts', to: '/districts' }}
              />
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
