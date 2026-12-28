/* eslint-disable @typescript-eslint/no-explicit-any */
import type { MetadataRoute } from 'next';
import { mangadexGet } from './lib/mangadex/client';
import { SITE_URL } from './lib/seo';

export const revalidate = 86400;

const POPULAR_PAGES = 4; // 100 manga each
const MANGA_WITH_CHAPTERS = 10;
const CHAPTERS_PER_MANGA = 8;

const STATIC_PAGES: MetadataRoute.Sitemap = [
  { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
  { url: `${SITE_URL}/manga-list`, changeFrequency: 'hourly', priority: 0.9 },
  { url: `${SITE_URL}/search`, changeFrequency: 'monthly', priority: 0.5 },
];

const get = async (path: string, params: Parameters<typeof mangadexGet>[1]) =>
  ((await mangadexGet(path, params, { revalidate })).data ?? []) as any[];

const getManga = (order: string, offset = 0) =>
  get('/manga', {
    limit: 100,
    offset,
    order: { [order]: 'desc' },
    contentRating: ['safe', 'suggestive'],
    availableTranslatedLanguage: ['en'],
  });

async function mangaAndChapterPages(): Promise<MetadataRoute.Sitemap> {
  const [recent, ...popularPages] = await Promise.all([
    getManga('latestUploadedChapter'),
    ...Array.from({ length: POPULAR_PAGES }, (_, page) => getManga('followedCount', page * 100)),
  ]);
  const popular = popularPages.flat();
  const manga = [...new Map([...popular, ...recent].map((item) => [item.id, item])).values()].filter(
    (item) => item.attributes.latestUploadedChapter
  );

  const chapters = await Promise.all(
    popular.slice(0, MANGA_WITH_CHAPTERS).map(async ({ id }) => {
      const feed = await get(`/manga/${id}/feed`, {
        limit: CHAPTERS_PER_MANGA,
        order: { chapter: 'desc' },
        translatedLanguage: ['en'],
        includeEmptyPages: 0,
        includeExternalUrl: 0,
      });
      return feed.map((chapter) => ({
        url: `${SITE_URL}/manga/${id}/chapter/${chapter.id}/read`,
        lastModified: chapter.attributes.updatedAt,
        changeFrequency: 'yearly' as const,
        priority: 0.5,
      }));
    })
  );

  return [
    ...manga.map(({ id, attributes }) => ({
      url: `${SITE_URL}/manga/${id}/chapters`,
      lastModified: attributes.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...chapters.flat(),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    return [...STATIC_PAGES, ...(await mangaAndChapterPages())];
  } catch (error) {
    // Failing a refresh makes Next.js keep the last good sitemap. A build has none to keep.
    if (process.env.NEXT_PHASE !== 'phase-production-build') throw error;
    console.error('Sitemap built without manga pages:', error instanceof Error ? error.message : error);
    return STATIC_PAGES;
  }
}
