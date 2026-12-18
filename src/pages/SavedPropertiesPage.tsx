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
    <div className="bg-[#F1F2FC]">
      <div className="banner-coastal-navy relative overflow-hidden border-b border-white/10 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#4169F5] via-[#7955E8] to-[#16B8A6]"
        />
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-[12px] font-semibold tracking-wide text-[#16B8A6]">
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>No Renter Account Required</span>
          </div>
          <h1 className="mt-1.5 font-display text-[26px] sm:text-[30px] font-bold text-white">
            Saved Properties &amp; Recent Searches
          </h1>
          <p className="mt-1.5 text-[13px] sm:text-[14px] text-slate-200">
            Saved locally in this browser. Availability updates reflect live owner status from the
            database.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Recent Searches */}
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[20px] font-bold text-[#17233D]">Recent Searches</h2>
            {recentSearches.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearRecentSearches();
                  setRecentSearches([]);
                }}
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#718096] hover:text-red-700"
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
                  className="surface-architectural inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[12px] font-semibold text-[#17233D] hover:border-[#4169F5] hover:text-[#4169F5] transition-colors"
                >
                  <Clock className="h-3.5 w-3.5 text-[#16B8A6]" />
                  {entry.label}
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-[13px] text-[#718096]">No recent searches recorded yet.</p>
          )}
        </section>

        {/* Saved Properties */}
        <section>
          <h2 className="font-display text-[20px] font-bold text-[#17233D]">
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
