/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import { mangadexGet, MangaDexError, UUID_PATTERN } from './client';
import { getMangaByIds, processMangaItem } from './manga';

// What the server needs to describe a manga or chapter page. `cache` shares one lookup
// between the page's title and its content.
//
// Results: the data, `null` when MangaDex has no such entry, `undefined` when it could not
// be reached (the page then loads the data in the browser, as it does for clicks).

const SIX_HOURS = 6 * 60 * 60;

async function lookup<T>(load: () => Promise<T | null>): Promise<T | null | undefined> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof MangaDexError && error.status === 404) return null;
    console.error('Page data error:', error instanceof Error ? error.message : error);
    return undefined;
  }
}

export const getMangaForPage = cache((mangaId: string) =>
  lookup(async () => {
    if (!UUID_PATTERN.test(mangaId)) return null;
    return (await getMangaByIds([mangaId], SIX_HOURS))[0] ?? null;
  })
);

export const getChapterForPage = cache((chapterId: string) =>
  lookup(async () => {
    if (!UUID_PATTERN.test(chapterId)) return null;
    const { data } = await mangadexGet(`/chapter/${chapterId}`, { includes: ['manga'] }, { revalidate: SIX_HOURS });
    const manga = data.relationships.find((rel: any) => rel.type === 'manga');
    return {
      chapter: data.attributes.chapter as string | null,
      translatedLanguage: data.attributes.translatedLanguage as string,
      pages: data.attributes.pages as number,
      manga: manga?.attributes ? processMangaItem(manga) : null,
    };
  })
);
