// Single entry point for every server-side call to api.mangadex.org.
// MangaDex allows roughly 5 requests per second per IP and bans clients that keep
// going over it, so calls go through a small token bucket.

const API_URL = 'https://api.mangadex.org';
export const USER_AGENT = 'manga-reader/1.0';

const BUCKET_SIZE = 5;
const REFILL_MS = 220;
let tokens = BUCKET_SIZE;
let lastRefill = Date.now();
let queue: Promise<void> = Promise.resolve();

function takeToken(): Promise<void> {
  queue = queue.then(async () => {
    const gained = Math.floor((Date.now() - lastRefill) / REFILL_MS);
    if (gained > 0) {
      tokens = Math.min(BUCKET_SIZE, tokens + gained);
      lastRefill += gained * REFILL_MS;
    }
    if (tokens === 0) {
      await new Promise((resolve) => setTimeout(resolve, REFILL_MS));
      lastRefill = Date.now();
      tokens = 1;
    }
    tokens -= 1;
  });
  return queue;
}

export class MangaDexError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'MangaDexError';
  }
}

type QueryValue = string | number | string[] | Record<string, string>;

function toQueryString(params: Record<string, QueryValue>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach((item) => query.append(`${key}[]`, item));
    else if (typeof value === 'object') {
      for (const [sub, item] of Object.entries(value)) query.append(`${key}[${sub}]`, item);
    } else query.append(key, String(value));
  }
  return query.toString();
}

interface RequestOptions {
  /** Seconds to keep the response in the Next.js data cache. Omit to never cache. */
  revalidate?: number;
  timeoutMs?: number;
}

export async function mangadexGet(
  path: string,
  params: Record<string, QueryValue> = {},
  { revalidate, timeoutMs = 12000 }: RequestOptions = {}
) {
  await takeToken();
  const query = toQueryString(params);
  const response = await fetch(`${API_URL}${path}${query ? `?${query}` : ''}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    ...(revalidate ? { next: { revalidate } } : { cache: 'no-store' as const }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new MangaDexError(
      body?.errors?.[0]?.detail || `MangaDex responded with ${response.status}`,
      response.status
    );
  }
  return response.json();
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
