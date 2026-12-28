import { after } from 'next/server';
import sharp from 'sharp';
import { USER_AGENT, UUID_PATTERN } from '../../../lib/mangadex/client';
import { AtHomeServer, getAtHomeServer } from '../../../lib/mangadex/atHome';

// Serves MangaDex images from this site's own address. MangaDex does not allow hotlinking,
// and this replaces the paid/limited Vercel image optimizer. Every address is permanent
// (the file names never change), so browsers and the CDN keep the result for a year.
//
//   /api/img/covers/{mangaId}/{file}
//   /api/img/page/{chapterId}/{data|data-saver}/{file}
//   /api/img/og/{chapterId}

export const maxDuration = 30;

const FILE_PATTERN = /^[\w-]+(\.[\w-]+)*\.(jpe?g|png|gif|webp|avif)$/i;
const IMMUTABLE = 'public, max-age=31536000, s-maxage=31536000, immutable';

const fail = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

const requestImage = (url: string) =>
  fetch(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept-Encoding': 'identity' },
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });

// One more try for a dropped connection, but not after a timeout: that would hold the
// browser's connection for twice as long.
const fetchImage = (url: string) =>
  requestImage(url).catch((error) => {
    if (error?.name === 'TimeoutError') throw error;
    return requestImage(url);
  });

const isImage = (response: Response) =>
  response.ok && /^image\/(?!svg)/.test(response.headers.get('content-type') ?? '');

function passThrough(upstream: Response) {
  const headers = new Headers({
    'Content-Type': upstream.headers.get('content-type')!,
    'Cache-Control': IMMUTABLE,
    'X-Content-Type-Options': 'nosniff',
  });
  const length = upstream.headers.get('content-length');
  if (length) headers.set('Content-Length', length);
  return new Response(upstream.body, { headers });
}

// MangaDex asks clients to report how its volunteer-run page servers perform.
function reportToMangaDex(url: string, response: Response | null, duration: number) {
  if (new URL(url).hostname.endsWith('mangadex.org')) return;
  after(() =>
    fetch('https://api.mangadex.network/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': USER_AGENT },
      body: JSON.stringify({
        url,
        success: Boolean(response && isImage(response)),
        cached: (response?.headers.get('x-cache') ?? '').startsWith('HIT'),
        bytes: Number(response?.headers.get('content-length') ?? 0),
        duration,
      }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => undefined)
  );
}

async function servePage(chapterId: string, quality: 'data' | 'data-saver', file: string) {
  let failed: AtHomeServer | undefined;
  // Second attempt asks MangaDex for a new server, in case the first one expired or is down.
  for (let attempt = 0; attempt < 2; attempt++) {
    const server = await getAtHomeServer(chapterId, failed);
    const files = quality === 'data' ? server.chapter.data : server.chapter.dataSaver;
    if (!files.includes(file)) return fail(404);

    const url = `${server.baseUrl}/${quality}/${server.chapter.hash}/${file}`;
    const started = Date.now();
    const upstream = await fetchImage(url).catch(() => null);
    reportToMangaDex(url, upstream, Date.now() - started);
    if (upstream && isImage(upstream)) return passThrough(upstream);
    await upstream?.body?.cancel();
    failed = server;
  }
  return fail(502);
}

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const [kind, id, ...rest] = (await params).path;
  if (!UUID_PATTERN.test(id ?? '')) return fail(400);

  try {
    if (kind === 'covers' && rest.length === 1 && FILE_PATTERN.test(rest[0])) {
      const upstream = await fetchImage(`https://uploads.mangadex.org/covers/${id}/${rest[0]}`);
      return isImage(upstream) ? passThrough(upstream) : fail(upstream.status === 404 ? 404 : 502);
    }

    if (kind === 'page' && rest.length === 2 && FILE_PATTERN.test(rest[1])) {
      const [quality, file] = rest;
      if (quality === 'data' || quality === 'data-saver') return await servePage(id, quality, file);
    }

    if (kind === 'og' && rest.length === 0) {
      const upstream = await fetchImage(`https://og.mangadex.org/og-image/chapter/${id}`);
      if (!isImage(upstream)) return fail(upstream.status === 404 ? 404 : 502);
      // These previews are ~850 KB PNGs shown as small cards.
      const small = await sharp(Buffer.from(await upstream.arrayBuffer()))
        .resize({ width: 640, withoutEnlargement: true })
        .webp({ quality: 78 })
        .toBuffer();
      return new Response(new Uint8Array(small), {
        headers: { 'Content-Type': 'image/webp', 'Cache-Control': IMMUTABLE },
      });
    }
  } catch (error) {
    console.error('Image proxy error:', error instanceof Error ? error.message : error);
    return fail(502);
  }
  return fail(400);
}
