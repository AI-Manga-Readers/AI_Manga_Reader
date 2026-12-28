import { NextResponse } from 'next/server';
import { MangaDexError } from './mangadex/client';

/** JSON that the CDN may keep, so repeat visits do not run a function. */
export function cachedJson(body: unknown, seconds: number) {
  return NextResponse.json(body, {
    headers: { 'Cache-Control': `public, s-maxage=${seconds}, stale-while-revalidate=86400` },
  });
}

/** Errors are never cached, so a short upstream hiccup cannot stick around. */
export function errorJson(message: string, error: unknown) {
  const details = error instanceof Error ? error.message : 'An unknown error occurred';
  console.error(`${message}:`, details);
  const status = error instanceof MangaDexError && [400, 404, 429].includes(error.status) ? error.status : 500;
  return NextResponse.json({ error: message, details }, { status, headers: { 'Cache-Control': 'no-store' } });
}
