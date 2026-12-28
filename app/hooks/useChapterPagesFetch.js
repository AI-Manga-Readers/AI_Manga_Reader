// hooks/useChaptersFetch.js
import { useQuery } from '@tanstack/react-query';
import { getFromStorage, saveToStorage } from '../util/MangaList/cache';

export const fetchChapterpages = async (chapterId) => {
  const cacheKey = `chapter_pages_${chapterId}`;
  const cachedData = getFromStorage(cacheKey);
  if (cachedData) {
    return cachedData;
  }

  const response = await fetch(`/api/manga/chapter/${chapterId}/pages`);

  if (!response.ok) throw new Error(`Failed to fetch pages for chapter ${chapterId}`);

  const data = await response.json();
  saveToStorage(cacheKey, data);
  return data;
};

export const useChapterPagesFetch = (chapterId) => {
  return useQuery({
    queryKey: ['chapters', chapterId],
    queryFn: () => fetchChapterpages(chapterId),
    staleTime: 60 * 60 * 1000,
    gcTime: 2 * 60 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 2,
    suspense: false,
    enabled: !!chapterId,
  });
};