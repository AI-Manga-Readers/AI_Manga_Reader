import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { chapterPageTitle } from '../../../../../../util/pageTitles';
import { proxiedImage } from '../../../../../../util/imageUrl';
import { getChapterForPage } from '../../../../../../lib/mangadex/pageData';
import { UUID_PATTERN } from '../../../../../../lib/mangadex/client';
import { isDirectVisit, pageMetadata } from '../../../../../../lib/seo';

type Params = Promise<{ mangaId: string; chapterId: string }>;

const NO_DETAILS = pageMetadata({
  title: 'Read Chapter',
  description: 'Read this chapter online with OCR translation, text to speech and several reading modes.',
});

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { mangaId, chapterId } = await params;
  if (!UUID_PATTERN.test(mangaId) || !UUID_PATTERN.test(chapterId)) notFound();
  if (!(await isDirectVisit())) return NO_DETAILS;

  const chapter = await getChapterForPage(chapterId);
  if (chapter === null) notFound();
  if (!chapter?.manga) return NO_DETAILS;

  const { manga } = chapter;
  const title = chapterPageTitle(manga, chapter);
  return pageMetadata({
    title,
    description: `Read ${title} online, page by page or as one long strip, with OCR translation and text to speech.`,
    // The chapter's own manga, in case the address names another one.
    path: `/manga/${manga.id}/chapter/${chapterId}/read`,
    cover: manga.coverImageUrl ? proxiedImage(manga.coverImageUrl) : undefined,
    // Chapters hosted elsewhere have no pages to show here.
    index: chapter.pages > 0,
    adult: ['erotica', 'pornographic'].includes(manga.contentRating),
  });
}

async function Heading({ chapterId }: { chapterId: string }) {
  const chapter = await getChapterForPage(chapterId);
  if (!chapter?.manga) return null;
  return <h1 className="sr-only">{chapterPageTitle(chapter.manga, chapter)}</h1>;
}

export default async function ReadLayout({ children, params }: { children: React.ReactNode; params: Params }) {
  const { chapterId } = await params;
  const direct = await isDirectVisit();
  return (
    <>
      {direct && (
        <Suspense fallback={null}>
          <Heading chapterId={chapterId} />
        </Suspense>
      )}
      {children}
    </>
  );
}
