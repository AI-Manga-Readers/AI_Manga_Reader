import React from 'react';
import { pageMetadata } from '../../lib/seo';

export const metadata = pageMetadata({
  title: 'Search Manga, Manhwa and Manhua',
  description:
    'Search thousands of manga, manhwa and manhua by title, then filter by genre, status, year, language, demographic and content rating.',
});

export default function SearchLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <h1 className="sr-only">Search manga, manhwa and manhua</h1>
      {children}
    </>
  );
}
