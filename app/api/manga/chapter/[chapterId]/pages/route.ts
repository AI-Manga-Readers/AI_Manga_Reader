import { NextResponse } from 'next/server';
import { cachedJson, errorJson } from '../../../../../lib/apiResponse';
import { getAtHomeServer } from '../../../../../lib/mangadex/atHome';
import { UUID_PATTERN } from '../../../../../lib/mangadex/client';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ chapterId: string }> }
) {
  const { chapterId } = await params;
  if (!UUID_PATTERN.test(chapterId)) {
    return NextResponse.json({ error: 'Invalid chapter ID' }, { status: 400 });
  }

  try {
    const { chapter } = await getAtHomeServer(chapterId);
    // MangaDex page addresses expire after about 15 minutes. These do not: the image route
    // looks up the current server itself, so this response is safe to cache.
    const pageUrls = (quality: string, files: string[]) =>
      files.map((file) => `/api/img/page/${chapterId}/${quality}/${file}`);

    return cachedJson(
      {
        result: 'ok',
        chapter: {
          hash: chapter.hash,
          data: pageUrls('data', chapter.data),
          dataSaver: pageUrls('data-saver', chapter.dataSaver),
        },
      },
      3600
    );
  } catch (error) {
    return errorJson('Failed to fetch chapter pages', error);
  }
}
