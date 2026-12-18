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
    <div className="bg-[#FFFFFF] text-[#172033]">
      <div className="banner-coastal-navy relative overflow-hidden border-b border-[#E8EAF0]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#5146E5] via-[#8B5CF6] to-[#0DAB9A]"
        />
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-[12px] font-bold tracking-wide text-[#097B6E]">
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>No Renter Account Required</span>
          </div>
          <h1 className="mt-1.5 font-display text-[26px] sm:text-[30px] font-extrabold text-[#172033]">
            Saved Properties &amp; Recent Searches
          </h1>
          <p className="mt-1.5 text-[13px] sm:text-[14px] text-[#64748B]">
            Saved locally in this browser. Availability updates reflect live owner status from the
            database.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Recent Searches */}
        <section>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[20px] sm:text-[23px] font-bold text-[#172033]">
              Recent Searches
            </h2>
            {recentSearches.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearRecentSearches();
                  setRecentSearches([]);
                }}
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#64748B] hover:text-rose-600"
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
                  className="surface-architectural inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[12px] font-semibold text-[#172033] hover:border-[#5146E5] hover:bg-[#F5F3FF] hover:text-[#5146E5] transition-colors"
                >
                  <Clock className="h-3.5 w-3.5 text-[#0DAB9A]" />
                  {entry.label}
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-[13px] text-[#64748B]">No recent searches recorded yet.</p>
          )}
        </section>

        {/* Saved Properties */}
        <section>
          <h2 className="font-display text-[20px] sm:text-[23px] font-bold text-[#172033]">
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
