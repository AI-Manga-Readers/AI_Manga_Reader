import { cachedJson, errorJson } from '../../../lib/apiResponse';
import { mangadexGet } from '../../../lib/mangadex/client';
import { getMangaByIds } from '../../../lib/mangadex/manga';

const USER_ID = '0dd9b63a-f561-4632-b739-84397cb60ca7';
const TOP_LIST_ID = '864f1275-0048-4ffd-b6ee-bde52f3bc80b';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const lists = await mangadexGet(`/user/${USER_ID}/list`, { limit: 10 }, { revalidate: 3600 });
    const topList = lists.data?.find((list: { id: string }) => list.id === TOP_LIST_ID);
    if (!topList) throw new Error('TopManga list not found');

    const ids = topList.relationships
      .filter((rel: { type: string }) => rel.type === 'manga')
      .map((rel: { id: string }) => rel.id)
      .slice(0, 10);
    const manga = await getMangaByIds(ids);
    return cachedJson({ data: manga.filter((m) => m.latestUploadedChapter !== null && m.coverImageUrl) }, 3600);
  } catch (error) {
    return errorJson('Failed to fetch top mangas', error);
  }
}
