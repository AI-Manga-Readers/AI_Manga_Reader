import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False on the server and while React attaches to the server's HTML, true from then on
 * (and right away for pages opened by a click). Anything read from the browser, such as the
 * saved theme, has to wait for it or the page would not match the HTML it arrived with.
 */
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
