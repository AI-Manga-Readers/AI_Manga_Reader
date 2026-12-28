import { useQuery } from '@tanstack/react-query';

/**
 * Loads one manga by ID. The details and reader pages normally get it from the card that
 * was clicked; this covers shared links, new devices and cleared storage.
 */
export const useMangaDetails = (mangaId, enabled) =>
  useQuery({
    queryKey: ['mangaDetails', mangaId],
    queryFn: async () => {
      const response = await fetch(`/api/manga/${mangaId}`);
      if (!response.ok) throw new Error('Failed to load this manga.');
      return (await response.json()).data[0];
    },
    enabled: Boolean(mangaId) && enabled,
    staleTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
