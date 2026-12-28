import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import MangaChaptersClient, { MangaChaptersSkeleton } from './MangaChaptersClient';
import { getNormalizedMangaTitle } from '../../../../hooks/useMangaTitle';
import { mangaKind, mangaPageTitle } from '../../../../util/pageTitles';
import { proxiedImage } from '../../../../util/imageUrl';
import { getMangaForPage } from '../../../../lib/mangadex/pageData';
import { UUID_PATTERN } from '../../../../lib/mangadex/client';
import { isDirectVisit, jsonLdHtml, pageMetadata, plainText, SITE_URL } from '../../../../lib/seo';

type Props = { params: Promise<{ mangaId: string }> };
type Manga = NonNullable<Awaited<ReturnType<typeof getMangaForPage>>>;

// How long a visitor waits for the server's copy before the browser fetches its own.
const PATIENCE_MS = 5000;

const NO_DETAILS = pageMetadata({
  title: 'Manga Details and Chapters',
  description: 'Read this series online with OCR translation, text to speech and several reading modes.',
});

const shareCover = (manga: Manga) =>
  manga.coverImageUrl ? proxiedImage(manga.coverImageUrl.replace(/\.256\.jpg$/, '.512.jpg')) : undefined;

const isAdult = (manga: Manga) => ['erotica', 'pornographic'].includes(manga.contentRating);

const hasDescription = (manga: Manga) => manga.description !== 'No description available.';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { mangaId } = await params;
  if (!UUID_PATTERN.test(mangaId)) notFound();
  if (!(await isDirectVisit())) return NO_DETAILS;

  const manga = await getMangaForPage(mangaId);
  if (manga === null) notFound();
  if (!manga) return NO_DETAILS;

  const name = getNormalizedMangaTitle(manga, { maxLength: 70 });
  const about = hasDescription(manga)
    ? plainText(manga.description)
    : `${manga.flatTags.slice(0, 4).join(', ')} ${mangaKind(manga).toLowerCase()} with translation and text to speech.`;
  return pageMetadata({
    title: mangaPageTitle(manga),
    description: plainText(`Read ${name} online. ${about}`, 160),
    cover: shareCover(manga),
    adult: isAdult(manga),
  });
}

async function StructuredData({ mangaId }: { mangaId: string }) {
  const manga = await getMangaForPage(mangaId);
  if (!manga) return null;

  const url = `${SITE_URL}/manga/${mangaId}/chapters`;
  const name = getNormalizedMangaTitle(manga);
  const cover = shareCover(manga);
  const otherNames = [manga.title, ...manga.altTitles.flatMap((title: Record<string, string>) => Object.values(title))];
  const data = [
    {
      '@context': 'https://schema.org',
      '@type': 'ComicSeries',
      name,
      alternateName: [...new Set(otherNames)].filter((other) => other !== name).slice(0, 10),
      url,
      ...(cover && { image: `${SITE_URL}${cover}` }),
      ...(hasDescription(manga) && { description: plainText(manga.description, 500) }),
      genre: manga.flatTags,
      ...(manga.authorName && {
        author: manga.authorName
          .filter((author: { attributes?: { name?: string } }) => author.attributes?.name)
          .map((author: { attributes?: { name?: string } }) => ({ '@type': 'Person', name: author.attributes!.name })),
      }),
      ...(manga.year !== 'N/A' && { startDate: String(manga.year) }),
      isFamilyFriendly: !isAdult(manga),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Manga List', item: `${SITE_URL}/manga-list` },
        { '@type': 'ListItem', position: 2, name, item: url },
      ],
    },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(data)} />;
}

export default async function MangaChaptersPage({ params }: Props) {
  const { mangaId } = await params;
  if (!UUID_PATTERN.test(mangaId)) notFound();
  if (!(await isDirectVisit())) return <MangaChaptersClient mangaPromise={undefined} />;

  // Not awaited: the page starts showing at once and the details stream in.
  const mangaPromise = Promise.race([
    getMangaForPage(mangaId),
    new Promise<undefined>((resolve) => setTimeout(resolve, PATIENCE_MS)),
  ]);

  return (
    <>
      <Suspense fallback={null}>
        <StructuredData mangaId={mangaId} />
      </Suspense>
      <Suspense fallback={<MangaChaptersSkeleton />}>
        <MangaChaptersClient mangaPromise={mangaPromise} />
      </Suspense>
    </>
  );
}
