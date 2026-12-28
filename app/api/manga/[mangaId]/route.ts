import { NextResponse } from 'next/server';
import { cachedJson, errorJson } from '../../../lib/apiResponse';
import { UUID_PATTERN } from '../../../lib/mangadex/client';
import { getMangaByIds } from '../../../lib/mangadex/manga';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ mangaId: string }> }
) {
  // One ID, or several separated by commas (MangaDex accepts up to 100).
  const ids = (await params).mangaId.split(',').map((id) => id.trim()).filter(Boolean).slice(0, 100);
  if (ids.length === 0 || !ids.every((id) => UUID_PATTERN.test(id))) {
    return NextResponse.json({ error: 'Valid manga ID(s) are required' }, { status: 400 });
  }

  try {
    const data = await getMangaByIds(ids);
    if (data.length === 0) {
      return NextResponse.json(
        { error: 'No manga found with provided IDs' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return cachedJson({ data }, 3600);
  } catch (error) {
    return errorJson('Failed to fetch manga', error);
  }
}
