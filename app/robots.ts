import type { MetadataRoute } from 'next';
import { SITE_URL } from './lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Covers are the one part of /api that search engines need, for image results and previews.
      { userAgent: '*', allow: ['/', '/api/img/covers/'], disallow: '/api/' },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
