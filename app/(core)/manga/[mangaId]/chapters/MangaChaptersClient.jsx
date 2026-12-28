'use client';

import { useParams } from 'next/navigation';
import { use, useCallback, useMemo } from 'react';
import { useManga } from '../../../../providers/MangaContext';
import AboutManga from '../../../../Components/MangaChaptersComponents/AboutManga';
import AboutMangaSkeleton from '../../../../Components/Skeletons/MangaChapters/AboutMangaSkeleton';
import { useChaptersFetch } from '../../../../hooks/useChaptersFetch';
import { useMangaDetails } from '../../../../hooks/useMangaDetails';
import { useHydrated } from '../../../../hooks/useHydrated';
import { usePageTitle } from '../../../../hooks/usePageTitle';
import { mangaPageTitle } from '../../../../util/pageTitles';
import { useTheme } from '@/app/providers/ThemeContext';
import Link from 'next/link';
import TabsAndSectionsSkeleton from '@/app/Components/Skeletons/MangaChapters/TabsAndSectionsSkeleton';
import dynamic from 'next/dynamic';

const TabsAndSectionsLoading = () => {
  const { theme } = useTheme();
  return <TabsAndSectionsSkeleton isDark={theme === "dark"} />;
};

const TabsAndSections = dynamic(
  () => import('../../../../Components/MangaChaptersComponents/TabsAndSections'),
  { loading: TabsAndSectionsLoading }
);

const chapterNumber = (chapter) => parseFloat(chapter.chapter) || 0;

export function MangaChaptersSkeleton() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <div className="w-full min-h-screen -mt-7 md:-mt-20 overflow-hidden bg-transparent flex flex-col gap-12 text-white">
      <AboutMangaSkeleton isDark={isDark} />
      <TabsAndSectionsSkeleton isDark={isDark} />
    </div>
  );
}

/**
 * `mangaPromise` comes along when the page is opened directly, so that its HTML has the
 * manga in it. After a click the browser already has the manga and shows it right away.
 */
export default function MangaChaptersClient({ mangaPromise }) {

  const { mangaId } = useParams();
  const { selectedManga, isLoaded, setChapterListForManga, addToReadHistory } = useManga();
  const { theme } = useTheme();
  // The server draws the dark theme, the default.
  const isDark = !useHydrated() || theme === "dark";
  const serverManga = mangaPromise ? use(mangaPromise) : null;
  const knownManga = serverManga ?? (selectedManga?.id === mangaId ? selectedManga : null);
  const { data: fetchedManga, error: mangaError } = useMangaDetails(mangaId, isLoaded && !knownManga);
  const manga = knownManga ?? fetchedManga ?? null;
  usePageTitle(manga && mangaPageTitle(manga));

  const {
    data: unsortedChapters,
    isLoading: chaptersLoading,
    error: chaptersError,
  } = useChaptersFetch(mangaId);
  const chapters = useMemo(
    () => [...(unsortedChapters ?? [])].sort((a, b) => chapterNumber(a) - chapterNumber(b)),
    [unsortedChapters]
  );

  const handleChapterClick = useCallback(
    (chapter) => {
      if (!chapter?.id) {
        console.error('Invalid chapter ID:', chapter);
        return;
      }
      setChapterListForManga(mangaId, chapters);
      addToReadHistory(manga, chapter, chapters);
      // router.push(`/manga/${mangaId}/chapter/${chapter.id}/read`);
    },
    [mangaId, chapters, manga, setChapterListForManga, addToReadHistory]
  );

  const pageError = chaptersError ?? mangaError;
  if (pageError) {
    return (
      <div className="flex justify-center items-center w-full h-[79vh] bg-black/10 backdrop-blur-md text-white">
        <div className="text-center">
          <p className="text-lg text-red-500">{pageError.message ?? 'Failed to load chapters.'}</p>
          <p className="text-sm text-gray-400">
            Please{' '}
            <Link
              href={"/"}
              className="text-blue-400 underline hover:text-blue-600"
            >
              go back
            </Link>{' '}
            or try again later.
          </p>
        </div>
      </div>
    );
  }
  if (!manga) return <MangaChaptersSkeleton />;

  return (
    <div className="w-full relative z-20 min-h-screen -mt-20 overflow-hidden bg-transparent flex flex-col gap-12 text-white">
      <AboutManga isDark={isDark} chapters={chapters} manga={manga} handleChapterClick={handleChapterClick} />
      <TabsAndSections
        isDark={isDark}
        chapters={chapters}
        chaptersLoading={chaptersLoading}
        manga={manga}
        handleChapterClick={handleChapterClick}
      />
    </div>
  );
}