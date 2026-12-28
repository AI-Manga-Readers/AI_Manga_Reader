import { useEffect } from 'react';
import { SITE_NAME } from '../util/pageTitles';

/**
 * Names the browser tab after a click inside the site. The server only looks the manga up
 * for pages opened directly, so that clicks never wait for MangaDex.
 */
export const usePageTitle = (title) => {
  useEffect(() => {
    if (!title) return undefined;
    const wanted = `${title} | ${SITE_NAME}`;
    const page = window.location.pathname;
    const apply = () => {
      if (window.location.pathname === page && document.title !== wanted) document.title = wanted;
    };
    apply();
    // Next.js often sets the page's general title a moment later, which would replace this one.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [title]);
};
