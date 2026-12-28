import { cachedJson, errorJson } from '../../../lib/apiResponse';
import { searchManga } from '../../../lib/mangadex/manga';

export async function GET(request: Request) {
  const title = (new URL(request.url).searchParams.get('title') ?? '').trim().slice(0, 200);
  try {
    return cachedJson({ data: await searchManga(title) }, 1800);
  } catch (error) {
    return errorJson('Failed to fetch manga', error);
  }
}
