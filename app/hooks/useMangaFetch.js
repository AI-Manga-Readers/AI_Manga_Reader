// hooks/useMangaFetch.js
import { useQuery } from '@tanstack/react-query';
import {
  getFromStorage,
  saveToStorage,
  markAsFailed,
  TYPE_TTL_SECONDS,
} from '../util/MangaList/cache';

const buildCacheKey = (type, page) => `manga_${type}_${page}`;

export const fetchMangaType = async (type, page) => {
  const cacheKey = buildCacheKey(type, page);
  const ttlSeconds = TYPE_TTL_SECONDS[type] ?? TYPE_TTL_SECONDS.default;
  const ttlMs = ttlSeconds * 1000;

  // Check cache first
  const cached = getFromStorage(cacheKey, ttlMs);
  if (cached) {
    return cached;
  }

  // Fetch fresh data
  try {
    const res = await fetch(`/api/manga/${type}`);

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      markAsFailed(cacheKey, `HTTP ${res.status}: ${errText}`);
      throw new Error(`Failed to fetch ${type} page ${page}: ${res.status}`);
    }

    const data = await res.json();
    saveToStorage(cacheKey, data);
    return data;
  } catch (err) {
    markAsFailed(cacheKey, err);
    throw err;
  }
};

export const useMangaFetch = (type, page) => {
  const cacheKey = buildCacheKey(type, page);
  const ttlSeconds = TYPE_TTL_SECONDS[type] ?? TYPE_TTL_SECONDS.default;
  const ttlMs = ttlSeconds * 1000;

  const query = useQuery({
  queryKey: ['manga', type, page],
  queryFn: () => fetchMangaType(type, page),
  
  staleTime: ttlMs,
  gcTime: Math.max(ttlMs * 2, 1000 * 60 * 60),
  
  // Only refetches when older than staleTime, so fresh server data is not requested twice.
  refetchOnMount: true,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  
  retry: 2,
  retryDelay: 1000,
  
  // CRITICAL: These prevent hydration issues
  initialData: () => {
    if (typeof window === 'undefined') return undefined;
    return getFromStorage(cacheKey, ttlMs) ?? undefined;
  },
  
  initialDataUpdatedAt: () => {
    if (typeof window === 'undefined') return 0;
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return 0;
    try {
      const entry = JSON.parse(raw);
      return entry.timestamp || 0;
    } catch {
      return 0;
    }
  },
  // Add these to prevent suspense throwing
  throwOnError: false,
  notifyOnChangeProps: ['data', 'error'],
});

// Return modified query result to hide background loading
return {
  ...query,
  // Override isLoading to only be true when we have NO data at all
  isLoading: query.isLoading && !query.data,
  // Keep isFetching for optional loading indicators
  isFetching: query.isFetching,
};
};