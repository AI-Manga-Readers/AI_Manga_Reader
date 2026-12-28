import React from 'react';
import { pageMetadata } from '../../lib/seo';

// Everything here is saved in the visitor's own browser, so there is nothing to index.
export const metadata = pageMetadata({
  title: 'My Library',
  description: 'Your reading history, bookmarked manga and favourite chapters.',
  index: false,
});

export default function LibraryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
