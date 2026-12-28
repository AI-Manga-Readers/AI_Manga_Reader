// app/manga-list/page.jsx
import React from 'react';
import { preload } from 'react-dom';
import MangaListClient from './MangaListClient';
import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query';
import { getMangaList } from '../../lib/mangadex/manga';
import { proxiedImage } from '../../util/imageUrl';
import { pageMetadata } from '../../lib/seo';

export const metadata = pageMetadata({
  title: 'Manga List - Latest and Top Rated Manga',
  description: 'Browse the latest manga releases, top-rated series, and fan favorites. Read manga with OCR translation and TTS.',
});

// Built once and shared by every visitor for 30 minutes, then refreshed in the background.
export const revalidate = 1800;

const SECTIONS = ['random', 'latest', 'latestArrivals', 'rating', 'favourite'];

export default async function MangaListPage() {
  const queryClient = new QueryClient();

  // During a build, a section that fails is left out and the browser requests it instead.
  await Promise.all(
    SECTIONS.map((type) =>
      queryClient.prefetchQuery({
        queryKey: ['manga', type, 1],
        queryFn: () => getMangaList(type),
        retry: 1,
      })
    )
  );

  // If MangaDex is down during a refresh, fail it: Next.js then keeps serving the last good
  // page and tries again. Only a build has no earlier page to fall back to.
  const isBuild = process.env.NEXT_PHASE === 'phase-production-build';
  if (process.env.NODE_ENV === 'production' && !isBuild) {
    const missing = SECTIONS.filter((type) => !queryClient.getQueryData(['manga', type, 1]));
    if (missing.length) throw new Error(`Manga list not refreshed, missing: ${missing.join(', ')}`);
  }

  // The featured cover and the first row. When this page is prefetched they come along, so
  // they are usually there before the click.
  const coversOf = (type, count) =>
    (queryClient.getQueryData(['manga', type, 1])?.data ?? []).slice(0, count).map((manga) => manga.coverImageUrl);
  [...coversOf('random', 1), ...coversOf('latest', 4)]
    .filter(Boolean)
    .forEach((url) => preload(proxiedImage(url), { as: 'image', fetchPriority: 'high' }));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <MangaListClient />
    </HydrationBoundary>
  );
}
