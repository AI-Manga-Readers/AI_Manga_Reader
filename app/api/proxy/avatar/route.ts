import { NextResponse } from 'next/server';

const AVATAR_HOST = 'forums.mangadex.org';
const MAX_BYTES = 2 * 1024 * 1024;
const CACHE_CONTROL = 'public, max-age=86400, s-maxage=604800';

async function fetchAvatar(address: string) {
  const url = new URL(address);
  // Without this check the route would fetch any address someone passed in.
  if (url.protocol !== 'https:' || url.hostname !== AVATAR_HOST) throw new Error('Avatar host not allowed');

  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000) });
  const type = response.headers.get('content-type') ?? '';
  if (!response.ok || !/^image\/(?!svg)/.test(type)) throw new Error('Failed to fetch avatar');

  const body = await response.arrayBuffer();
  if (body.byteLength > MAX_BYTES) throw new Error('Avatar is too large');
  return { body, type };
}

async function fetchInitials(username: string) {
  const response = await fetch(
    `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=8b5cf6&color=fff`,
    { signal: AbortSignal.timeout(5000) }
  );
  if (!response.ok) throw new Error('Failed to fetch fallback image');
  return { body: await response.arrayBuffer(), type: response.headers.get('content-type') || 'image/svg+xml' };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get('url');
  const username = searchParams.get('username');

  if (!imageUrl || !username) {
    return NextResponse.json({ error: 'Missing url or username parameter' }, { status: 400 });
  }

  try {
    const { body, type } = await fetchAvatar(imageUrl).catch(() => fetchInitials(username.slice(0, 100)));
    return new NextResponse(body, {
      headers: { 'Content-Type': type, 'Cache-Control': CACHE_CONTROL, 'X-Content-Type-Options': 'nosniff' },
    });
  } catch (error) {
    console.error('Avatar proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to load avatar' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
