// util/MangaList/cache.js
const DEFAULT_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

export const TYPE_TTL_SECONDS = {
  favourite: 24 * 3600,
  latestArrivals: 24 * 3600,
  rating: 24 * 3600,
  latest: 1800, // 30 minutes
  random: 1800, // 30 minutes
  default: 3600,
};

const isClient = () => typeof window !== 'undefined';

// Everything under these prefixes can be downloaded again. Reading history, favourites and
// bookmarks are deliberately not listed: they are never removed to make room.
const DISPOSABLE_PREFIXES = ['chapter_', 'chapters_', 'manga_', 'comments_on_manga_'];

const savedAt = (key) => {
  const separate = localStorage.getItem(`${key}_timestamp`);
  if (separate) return Number(separate) || 0;
  return Number(localStorage.getItem(key)?.match(/"timestamp":(\d+)/)?.[1]) || 0;
};

/**
 * localStorage.setItem that makes room when storage is full by dropping the oldest
 * downloaded data. Without this, a full store silently stopped saving reading history.
 */
export const setItemWithRoom = (key, value) => {
  try {
    localStorage.setItem(key, value);
    return;
  } catch (err) {
    const disposable = Object.keys(localStorage)
      .filter((k) => k !== key && DISPOSABLE_PREFIXES.some((prefix) => k.startsWith(prefix)))
      .sort((a, b) => savedAt(a) - savedAt(b));
    for (const old of disposable) {
      localStorage.removeItem(old);
      try {
        localStorage.setItem(key, value);
        return;
      } catch {
        // Still full: drop the next oldest.
      }
    }
    throw err;
  }
};
const sessionCache = new Map();

export const getFromStorage = (key, maxAgeMs = DEFAULT_CACHE_DURATION) => {
  if (!isClient()) return null;

  // Check session cache first
  if (sessionCache.has(key)) {
    const val = sessionCache.get(key);
    if (Date.now() - val.timestamp <= maxAgeMs) {
      return val.data;
    }
    sessionCache.delete(key);
  }

  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;

    const entry = JSON.parse(raw);
    if (!entry || typeof entry.timestamp !== 'number') {
      localStorage.removeItem(key);
      return null;
    }

    const age = Date.now() - entry.timestamp;
    if (age > maxAgeMs) {
      localStorage.removeItem(key);
      return null;
    }

    if (entry.ok === false) return null;

    // Sync to session cache
    sessionCache.set(key, { data: entry.data, timestamp: entry.timestamp });
    return entry.data ?? null;
  } catch (err) {
    console.error(`Error reading ${key} from localStorage:`, err);
    try {
      localStorage.removeItem(key);
    } catch {}
    return null;
  }
};

export const saveToStorage = (key, data) => {
  if (!isClient()) return;
  const timestamp = Date.now();
  sessionCache.set(key, { data, timestamp });
  try {
    setItemWithRoom(key, JSON.stringify({ data, timestamp, ok: true }));
  } catch (err) {
    console.error(`Error saving ${key}:`, err);
  }
};

export const markAsFailed = (key, error) => {
  if (!isClient()) return;
  try {
    const raw = localStorage.getItem(key);
    const prev = raw ? JSON.parse(raw) : {};
    const entry = {
      data: prev.data ?? null,
      timestamp: prev.timestamp ?? Date.now(),
      ok: false,
      failedAt: Date.now(),
      error: error ? String(error) : undefined,
    };
    localStorage.setItem(key, JSON.stringify(entry));
    sessionCache.delete(key);
  } catch (err) {
    console.error(`Error marking ${key} as failed:`, err);
  }
};
