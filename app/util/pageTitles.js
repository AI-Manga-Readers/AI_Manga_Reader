import { getNormalizedMangaTitle } from '../hooks/useMangaTitle';

// Page titles, shared by the server (what search engines and shared links show) and the
// browser (the tab title when moving around inside the site).

export const SITE_NAME = 'AI Manga Reader';

const KINDS = { ja: 'Manga', ko: 'Manhwa', zh: 'Manhua', 'zh-hk': 'Manhua' };

/** What readers call it: manga from Japan, manhwa from Korea, manhua from China. */
export const mangaKind = (manga) => KINDS[manga?.originalLanguage] ?? 'Comic';

export const mangaPageTitle = (manga) =>
  `${getNormalizedMangaTitle(manga, { maxLength: 70 })} - Read ${mangaKind(manga)} Online`;

// MangaDex writes Latin American Spanish as "es-la", which elsewhere means Laos.
const LANGUAGE_CODES = { 'es-la': 'es-419' };

export const languageName = (code) => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(LANGUAGE_CODES[code] ?? code);
  } catch {
    return code;
  }
};

export const chapterLabel = (chapter) =>
  chapter?.chapter && chapter.chapter !== 'N/A' ? `Chapter ${chapter.chapter}` : 'Oneshot';

export const chapterPageTitle = (manga, chapter) => {
  const language = chapter?.translatedLanguage;
  const suffix = language && language !== 'en' ? ` (${languageName(language)})` : '';
  return `${getNormalizedMangaTitle(manga, { maxLength: 70 })} ${chapterLabel(chapter)}${suffix}`;
};
