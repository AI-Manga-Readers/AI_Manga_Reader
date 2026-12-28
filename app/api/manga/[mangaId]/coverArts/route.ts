/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server';
import { cachedJson, errorJson } from '../../../../lib/apiResponse';
import { mangadexGet, UUID_PATTERN } from '../../../../lib/mangadex/client';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ mangaId: string }> }
) {
  const { mangaId } = await params;
  if (!UUID_PATTERN.test(mangaId)) {
    return NextResponse.json({ error: 'Invalid manga ID' }, { status: 400 });
  }

  try {
    const { data } = await mangadexGet('/cover', { manga: [mangaId], limit: 100 }, { revalidate: 3600 });

    const covers = (data ?? []).map(({ id, attributes = {} }: any) => {
      const fileName: string = attributes.fileName || '';
      const imageUrl = fileName ? `https://uploads.mangadex.org/covers/${mangaId}/${fileName}` : '';
      return {
        id,
        mangaId,
        fileName,
        volume: attributes.volume || null,
        locale: attributes.locale || null,
        createdAt: attributes.createdAt || null,
        updatedAt: attributes.updatedAt || null,
        imageUrl,
        thumbnailUrl: imageUrl && `${imageUrl}.512.jpg`,
      };
    });

    // Prefer Japanese covers; if there are none, return every locale.
    const japanese = covers.filter((cover: { locale: string }) => cover.locale === 'ja');
    const returned = japanese.length > 0 ? japanese : covers;
    return cachedJson({ result: 'ok', total: returned.length, data: returned }, 3600);
  } catch (error) {
    return errorJson('Failed to fetch cover arts', error);
  }
}
