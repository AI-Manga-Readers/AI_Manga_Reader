const COVER = /^https:\/\/(?:uploads\.)?mangadex\.org\/covers\/([^/]+)\/([^/?#]+)$/;
const CHAPTER_PREVIEW = /^https:\/\/og\.mangadex\.org\/og-image\/chapter\/([^/?#]+)$/;

/**
 * Turns a MangaDex image address into one served by this site (see app/api/img).
 * Done where images are shown, so covers saved earlier in someone's library work too.
 */
export const proxiedImage = (url) => {
  if (typeof url !== 'string') return url;
  const cover = url.match(COVER);
  if (cover) return `/api/img/covers/${cover[1]}/${cover[2]}`;
  const preview = url.match(CHAPTER_PREVIEW);
  if (preview) return `/api/img/og/${preview[1]}`;
  return url;
};
