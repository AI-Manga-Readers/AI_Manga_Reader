import { cachedJson, errorJson } from '../../../lib/apiResponse';
import { getMangaList } from '../../../lib/mangadex/manga';
import { TYPE_TTL_SECONDS } from '../../../util/MangaList/cache';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return cachedJson(await getMangaList('latestArrivals'), TYPE_TTL_SECONDS.latestArrivals);
  } catch (error) {
    return errorJson('Failed to fetch latestArrivals manga', error);
  }
}
