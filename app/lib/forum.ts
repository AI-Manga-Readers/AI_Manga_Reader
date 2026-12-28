import { USER_AGENT } from './mangadex/client';

// The forum refuses visitors that pretend to be a browser, but serves its public pages to an
// app that says what it is. So this is one plain request, with no Chrome to start.
export async function getForumPage(url: string): Promise<string> {
  const response = await fetch(url, {
    cache: 'no-store',
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}
