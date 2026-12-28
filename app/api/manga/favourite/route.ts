import { cachedJson, errorJson } from '../../../lib/apiResponse';
import { getMangaList } from '../../../lib/mangadex/manga';
import { TYPE_TTL_SECONDS } from '../../../util/MangaList/cache';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return cachedJson(await getMangaList('favourite'), TYPE_TTL_SECONDS.favourite);
  } catch (error) {
    return errorJson('Failed to fetch favourite manga', error);
  }
}
