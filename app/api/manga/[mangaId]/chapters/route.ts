/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { allAvailableLanguages } from '../../../../constants/Flags';
import { cachedJson, errorJson } from '../../../../lib/apiResponse';
import { mangadexGet, UUID_PATTERN } from '../../../../lib/mangadex/client';

const MAX_CHAPTERS = 500; // Also the most MangaDex returns in a single feed request.

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ mangaId: string }> }
) {
  const { mangaId } = await params;
  if (!UUID_PATTERN.test(mangaId)) {
    return NextResponse.json({ error: 'Invalid manga ID' }, { status: 400 });
  }

  try {
    const { data } = await mangadexGet(
      `/manga/${mangaId}/feed`,
      { translatedLanguage: allAvailableLanguages, limit: MAX_CHAPTERS },
      { revalidate: 900, timeoutMs: 20000 }
    );

    const chapters = (data ?? []).map(({ id, attributes, relationships }: any) => {
      const relatedIds = (type: string) =>
        relationships.filter((rel: any) => rel.type === type).map((rel: any) => rel.id);
      return {
        id,
        title: attributes.title || `Chapter ${attributes.chapter || 'N/A'}`,
        pageCount: attributes.pages || 'Unknown',
        chapter: attributes.chapter || 'N/A',
        volume: attributes.volume || null,
        translatedLanguage: attributes.translatedLanguage || 'Unknown Language',
        publishAt: attributes.publishAt || 'Unknown Date',
        readableAt: attributes.readableAt || 'Unknown Date',
        createdAt: attributes.createdAt || null,
        updatedAt: attributes.updatedAt || null,
        externalUrl: attributes.externalUrl || 'No external URL',
        isUnavailable: attributes.isUnavailable || false,
        version: attributes.version || null,
        relationships: {
          scanlationGroupIds: relatedIds('scanlation_group'),
          mangaIds: relatedIds('manga'),
          userIds: relatedIds('user'),
        },
        url: `https://og.mangadex.org/og-image/chapter/${id}`,
      };
    });

    return cachedJson({ chapters }, 1800);
  } catch (error) {
    return errorJson('Failed to fetch chapters', error);
  }
}
