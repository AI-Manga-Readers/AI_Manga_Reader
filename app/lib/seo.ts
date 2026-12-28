import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { SITE_NAME } from '../util/pageTitles';

/**
 * The one public address of the site. Copies running on other hosts name it as the original
 * too, so search engines do not split the ranking between them.
 */
export const SITE_URL = 'https://ai-mangareader.vercel.app';

const SHARE_IMAGE = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: 'AI Manga Reader: read, translate and listen to manga',
};

interface PageMetadata {
  title: string;
  description: string;
  /** Path on this site. Left out, the page's own address is used. */
  path?: string;
  /** A manga cover, shown instead of the site's share image. */
  cover?: string;
  index?: boolean;
  adult?: boolean;
}

export function pageMetadata({ title, description, path = './', cover, index = true, adult }: PageMetadata): Metadata {
  const images = cover ? [{ url: cover, alt: `${title} cover` }] : [SHARE_IMAGE];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', locale: 'en_US', siteName: SITE_NAME, url: path, title, description, images },
    // Covers are upright, so they get the small card. The large one would cut them in half.
    twitter: { card: cover ? 'summary' : 'summary_large_image', title, description, images: images.map(({ url }) => url) },
    ...(index ? {} : { robots: { index: false, follow: true } }),
    ...(adult ? { other: { rating: 'adult' } } : {}),
  };
}

/**
 * True when a page is opened directly (search engine, shared link, reload) and false for
 * clicks and hovers inside the site, where the browser already has the manga.
 */
export async function isDirectVisit() {
  return (await headers()).get('sec-fetch-dest') !== 'empty';
}

/** MangaDex descriptions are Markdown, often with a list of links after a divider. */
export function plainText(markdown: string, maxLength = Infinity) {
  const text = markdown
    .split(/\n\s*(?:-{3,}|_{3,}|\*{3,})/)[0]
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[*_~`#>]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}…`;
}

/** Descriptions come from MangaDex, so "<" is escaped to keep them from closing the script tag. */
export const jsonLdHtml = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') });
