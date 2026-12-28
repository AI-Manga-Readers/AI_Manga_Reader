/* eslint-disable @typescript-eslint/no-explicit-any */
import { mangadexGet } from './client';
import { TYPE_TTL_SECONDS } from '../../util/MangaList/cache';

const INCLUDES = ['cover_art', 'author', 'artist', 'creator'];

export type MangaListType = 'latest' | 'latestArrivals' | 'random' | 'rating' | 'favourite';

const hasChapters = (manga: any) => manga.attributes?.latestUploadedChapter !== null;
const hasCover = (manga: any) => manga.relationships?.some((rel: any) => rel.type === 'cover_art');

// Author, artist and creator records carry long biographies and link lists. Only the
// names are shown anywhere, so only the names are sent to the browser.
const person = (rel: any) => ({
  id: rel.id,
  type: rel.type,
  attributes: rel.attributes
    ? { name: rel.attributes.name, username: rel.attributes.username }
    : undefined,
});

export function processMangaItem(manga: any) {
  const { id, attributes, relationships = [] } = manga;
  const altTitles = attributes.altTitles ?? [];
  const firstAltTitle = Object.values(altTitles[0] ?? {})[0] as string | undefined;

  const byType = (type: string) => {
    const matches = relationships.filter((rel: any) => rel.type === type);
    return matches.length ? matches.map(person) : undefined;
  };
  const coverFile = relationships.find((rel: any) => rel.type === 'cover_art')?.attributes?.fileName;

  const groupedTags: Record<string, string[]> = {};
  const flatTags: string[] = [];
  for (const tag of attributes.tags ?? []) {
    const group = tag.attributes?.group || 'Unknown Group';
    const name = tag.attributes?.name?.en || 'Unknown Tag';
    (groupedTags[group] ??= []).push(name);
    flatTags.push(name);
  }

  return {
    id,
    title: attributes.title?.en || firstAltTitle || 'Untitled',
    description: attributes.description?.en || 'No description available.',
    altTitle: firstAltTitle || 'N/A',
    contentRating: attributes.contentRating || 'N/A',
    status: attributes.status || 'Unknown',
    altTitles,
    year: attributes.year || 'N/A',
    // A string, not a Date: this object also crosses the server/client boundary directly.
    updatedAt: attributes.updatedAt ? new Date(attributes.updatedAt).toISOString() : 'N/A',
    tags: Object.entries(groupedTags).map(([group, tags]) => ({ group, tags })),
    flatTags,
    coverImageUrl: coverFile ? `https://mangadex.org/covers/${id}/${coverFile}.256.jpg` : '',
    authorName: byType('author'),
    artistName: byType('artist'),
    creatorName: byType('creator') ?? 'N/A',
    MangaStoryType: attributes.publicationDemographic,
    availableTranslatedLanguages: attributes.availableTranslatedLanguages || [],
    latestUploadedChapter: attributes.latestUploadedChapter,
    originalLanguage: attributes.originalLanguage,
    type: manga.type,
    links: attributes.links ?? {},
  };
}

async function withRatings(rawManga: any[], revalidate: number) {
  if (rawManga.length === 0) return [];
  const { statistics } = await mangadexGet(
    '/statistics/manga',
    { manga: rawManga.map((manga) => manga.id) },
    { revalidate }
  );
  return rawManga.map((manga) => ({
    ...processMangaItem(manga),
    rating: statistics?.[manga.id] || {},
  }));
}

async function fetchManga(params: Parameters<typeof mangadexGet>[1], revalidate: number) {
  const { data } = await mangadexGet('/manga', { includes: INCLUDES, ...params }, { revalidate });
  return (data ?? []) as any[];
}

function pickRandom<T>(items: T[], count: number) {
  const pool = [...items];
  const picked: T[] = [];
  while (pool.length && picked.length < count) {
    picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return picked;
}

async function fetchRecent(order: string, revalidate: number) {
  const pages = await Promise.all([
    fetchManga({ limit: 100, offset: 0, order: { [order]: 'desc' } }, revalidate),
    fetchManga({ limit: 50, offset: 100, order: { [order]: 'desc' } }, revalidate),
  ]);
  const unique = new Map(pages.flat().filter((m) => hasChapters(m) && hasCover(m)).map((m) => [m.id, m]));
  return [...unique.values()].slice(0, 100);
}

/** The data behind each section of the manga list page. */
export async function getMangaList(type: MangaListType) {
  const ttl: number = TYPE_TTL_SECONDS[type];
  switch (type) {
    case 'latest':
    case 'latestArrivals': {
      const recent = await fetchRecent(type === 'latest' ? 'updatedAt' : 'createdAt', ttl);
      const data = await withRatings(recent, ttl);
      return { data, total: data.length, limit: 100 };
    }
    case 'random': {
      const pool = (await fetchManga({ limit: 100 }, ttl)).filter((m) => hasChapters(m) && hasCover(m));
      // The slider shows 8; the rest leave room for the reader's content filters.
      return { data: await withRatings(pickRandom(pool, 30), ttl) };
    }
    case 'rating': {
      const top = (await fetchManga({ limit: 20, order: { rating: 'desc' } }, ttl))
        .filter((m) => hasChapters(m) && hasCover(m))
        .slice(0, 10);
      const data = (await withRatings(top, ttl)).map((m) => ({ ...m, rating: { ...m.rating, bayesian: 0 } }));
      return { data, total: data.length };
    }
    case 'favourite': {
      const top = (await fetchManga({ limit: 20, order: { followedCount: 'desc' } }, ttl))
        .filter(hasChapters)
        .slice(0, 10);
      return { data: await withRatings(top, ttl) };
    }
  }
}

export async function searchManga(title: string) {
  const found = await fetchManga({ title, limit: 100 }, 1800);
  return withRatings(found.filter((m) => hasChapters(m) && hasCover(m)), 1800);
}

export async function getMangaByIds(ids: string[], revalidate = 3600) {
  if (ids.length === 0) return [];
  return withRatings(await fetchManga({ ids, limit: ids.length }, revalidate), revalidate);
}
