// app/manga-list/MangaListClient.jsx
'use client';

import React, { Suspense, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import MangaReadHistorySkeleton from '../../Components/Skeletons/MangaList/MangaReadHistorySkeleton';
import AsideComponentSkeleton from '../../Components/Skeletons/MangaList/AsideComponentSkeleton';
import MangaCardSkeleton from '../../Components/Skeletons/MangaList/MangaCardSkeleton';
import SliderComponentSkeleton from '../../Components/Skeletons/MangaList/SliderComponentSkeleton';
import LatestActivityCommentsSkeleton from '../../Components/Skeletons/MangaList/LatestActivityCommentsSkeleton';
import { useTheme } from '../../providers/ThemeContext';
// Part of the page itself. As separate downloads they started only after the page opened and
// then competed with the cover images.
import SliderComponent from '../../Components/MangaListComponents/SliderComponent';
import MangaCard from '../../Components/MangaListComponents/MangaCard';
import MangaReadHistory from '../../Components/MangaListComponents/MangaReadHistory';
import AsideComponent from '../../Components/MangaListComponents/AsideComponent';


// Gives a skeleton the current theme. Created once, out here: inside the component, the
// section was thrown away and reloaded whenever the theme context changed.
const themed = (Skeleton) => function ThemedSkeleton() {
  const { theme } = useTheme();
  return <Skeleton isDark={theme === 'dark'} />;
};

// Only on large screens and below the fold in importance, so it can arrive later.
const LatestActivityComments = dynamic(
  () => import('../../Components/MangaListComponents/LatestActivityComments'),
  {
    loading: themed(LatestActivityCommentsSkeleton),
  }
);

// The activity feed is hidden below this width, so do not load its data there either.
const useIsDesktop = () => {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return isDesktop;
};

export default function MangaListClient() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isDesktop = useIsDesktop();

  return (
    <div suppressHydrationWarning className="relative min-h-screen w-full overflow-hidden">
      <h1 className="sr-only">Latest and top rated manga, manhwa and manhua</h1>
      <div className="w-full h-fit">
        <Suspense fallback={<SliderComponentSkeleton isDark={isDark} />}>
          <SliderComponent />
        </Suspense>
      </div>
      
      <div className="hidden px-6 xl:px-16 lg:block">
        <Suspense fallback={<LatestActivityCommentsSkeleton isDark={isDark} />}>
          {isDesktop ? <LatestActivityComments /> : <LatestActivityCommentsSkeleton isDark={isDark} />}
        </Suspense>
      </div>

      <div className="flex flex-col-reverse md:gap-3 md:flex-row mt-6">
        <div className="flex-1 px-2 md:pl-6 xl:pl-16 sm:px-0">
          <Suspense fallback={<MangaCardSkeleton isDark={isDark} />}>
            <MangaCard />
          </Suspense>
        </div>
        
        <div suppressHydrationWarning className="w-full md:w-[30%] lg:w-[30%] overflow-x-hidden px-4 sm:pl-2 sm:pr-4 xl:pr-14 md:min-w-[250px]">
          <Suspense fallback={<MangaReadHistorySkeleton isDark={isDark} />}>
            <MangaReadHistory />
          </Suspense>

          <div suppressHydrationWarning><Suspense fallback={<AsideComponentSkeleton isDark={isDark} />}>
            <AsideComponent />
          </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}