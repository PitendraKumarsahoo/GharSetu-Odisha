export interface RecentSearchEntry {
  id: string;
  label: string;
  url: string;
  createdAt: number;
}

const SAVED_KEY = 'gharsetu_saved_properties_v1';
const RECENT_KEY = 'gharsetu_recent_searches_v1';
const SAFETY_ACK_KEY = 'odisha_rental_safety_acknowledged';

export function hasAcknowledgedRentalSafety(): boolean {
  try {
    if (localStorage.getItem(SAFETY_ACK_KEY) === 'true') {
      return true;
    }
  } catch {
    // Fallback to cookie check below
  }
  try {
    if (typeof document !== 'undefined') {
      return document.cookie
        .split(';')
        .some((c) => c.trim() === `${SAFETY_ACK_KEY}=true`);
    }
  } catch {
    // Ignore cookie read error
  }
  return false;
}

export function acknowledgeRentalSafety(): void {
  try {
    localStorage.setItem(SAFETY_ACK_KEY, 'true');
  } catch {
    // Ignore storage quota errors
  }
  try {
    if (typeof document !== 'undefined') {
      document.cookie = `${SAFETY_ACK_KEY}=true; path=/; max-age=31536000; SameSite=Lax`;
    }
  } catch {
    // Ignore cookie write errors
  }
}

export function getSavedPropertyIds(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleSavedPropertyId(propertyId: string): string[] {
  const current = getSavedPropertyIds();
  const next = current.includes(propertyId)
    ? current.filter((id) => id !== propertyId)
    : [propertyId, ...current].slice(0, 60);
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent('gharsetu-saved-changed'));
  return next;
}

export function getRecentSearches(): RecentSearchEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecentSearch(label: string, url: string) {
  if (!label.trim()) return;
  const current = getRecentSearches().filter((item) => item.url !== url);
  const next: RecentSearchEntry[] = [
    { id: `${Date.now()}`, label: label.trim(), url, createdAt: Date.now() },
    ...current,
  ].slice(0, 6);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    // Ignore
  }
}
