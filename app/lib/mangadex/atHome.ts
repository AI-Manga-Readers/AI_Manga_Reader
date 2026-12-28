import { mangadexGet } from './client';

export interface AtHomeServer {
  baseUrl: string;
  chapter: { hash: string; data: string[]; dataSaver: string[] };
}

// MangaDex only guarantees a page server address for 15 minutes, so keep it well under that.
const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 300;
const servers = new Map<string, { expires: number; server: Promise<AtHomeServer> }>();

/**
 * Finds the server that hosts a chapter's pages. Concurrent callers share one lookup,
 * so a chapter's images do not each trigger their own (limit: 40 lookups per minute).
 */
export function getAtHomeServer(chapterId: string, stale?: AtHomeServer): Promise<AtHomeServer> {
  const cached = servers.get(chapterId);
  if (cached && cached.expires > Date.now()) {
    if (!stale) return cached.server;
    // Refresh only if nobody else has already replaced the server that just failed.
    return cached.server.then((server) => (server === stale ? lookup(chapterId) : server));
  }
  return lookup(chapterId);
}

function lookup(chapterId: string) {
  const server: Promise<AtHomeServer> = mangadexGet(`/at-home/server/${chapterId}`);
  servers.delete(chapterId);
  servers.set(chapterId, { expires: Date.now() + TTL_MS, server });
  server.catch(() => servers.delete(chapterId));
  if (servers.size > MAX_ENTRIES) servers.delete(servers.keys().next().value as string);
  return server;
}
