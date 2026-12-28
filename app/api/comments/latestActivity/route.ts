/* eslint-disable @typescript-eslint/no-explicit-any */
import * as cheerio from 'cheerio';
import { NextResponse } from 'next/server';
import { getForumPage } from '../../../lib/forum';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
    const forumUrl = 'https://forums.mangadex.org/whats-new/latest-activity';
    const maxComments = 10;
    const maxRetries = 3;
    const baseDelay = 500;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            console.log(`Attempt ${attempt}/${maxRetries}`);
            
            const htmlContent = await getForumPage(forumUrl);
            const $ = cheerio.load(htmlContent);
            const comments = [];

            const elements = $('.block-row.block-row--separated').toArray();
            
            for (const element of elements) {
                if (comments.length >= maxComments) break;

                const $element = $(element);
                const username = $element.find('.username').text().trim();
                if (!username) continue;

                let avatarUrl = $element.find('.avatar img').attr('src');
                if (avatarUrl && avatarUrl.startsWith('/')) {
                    avatarUrl = `https://forums.mangadex.org${avatarUrl}`;
                }

                const titleElement = $element.find('.contentRow-title a[href*="/threads/"]').text().trim();
                const { mangaTitle, volumeNo, chapterNo, chapterTitle } = cleanMangaTitle(titleElement);

                const reactionType = $element.find('.reaction-text').text().trim() ?? 'Like';
                const commentContent = $element.find('.contentRow-snippet').text().trim();
                if (!commentContent && !titleElement) continue;

                const timeAgo = $element.find('time.u-dt').text().trim() ?? 'A moment ago';
                const threadUrl = $element.find('a[href*="/threads/"]').attr('href') ?? '#';
                const repliedTO = $element.find('a[href*="/posts/"]').text();
                const postUrl = $element.find('a[href*="/posts/"]').attr('href') ?? '#';

                const fullThreadUrl = threadUrl.startsWith('/') ? `https://forums.mangadex.org${threadUrl}` : threadUrl;
                if (mangaTitle === "Unknown Manga Title") continue;

                comments.push({
                    id: `comment_${comments.length + 1}`,
                    username,
                    avatarUrl: avatarUrl ?? `https://forums.mangadex.org/community/avatars/s/0/${Math.floor(Math.random() * 100)}.jpg`,
                    mangaTitle,
                    volumeNo,
                    chapterNo,
                    chapterTitle,
                    repliedTO,
                    postUrl,
                    reactionType,
                    commentContent,
                    timeAgo,
                    threadUrl: fullThreadUrl,
                });
            }

            if (comments.length === 0) {
                throw new Error('No valid comments found');
            }

            return NextResponse.json({
                data: comments.slice(0, maxComments),
                total: comments.length,
                timestamp: new Date().toISOString(),
                source: 'MangaDex Forums Latest Activity',
            }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } });

        } catch (error: any) {
            console.error(`Attempt ${attempt} failed:`, error.message);
            if (attempt === maxRetries) {
                return NextResponse.json(
                    {
                        data: [],
                        total: 0,
                        timestamp: new Date().toISOString(),
                        source: 'MangaDex Forums Latest Activity',
                        error: `Failed after ${maxRetries} attempts: ${error.message}`,
                    },
                    { status: 500 }
                );
            }

            const delay = baseDelay * Math.pow(2, attempt - 1) + Math.random() * 1000;
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }

    return NextResponse.json(
        {
            data: [],
            total: 0,
            timestamp: new Date().toISOString(),
            source: 'MangaDex Forums Latest Activity',
            error: 'All retries exhausted',
        },
        { status: 500 }
    );
}

function cleanMangaTitle(title: string) {
    let mangaTitle = "Unknown Manga Title";
    let volumeNo = "";
    let chapterNo = "";
    let chapterTitle = "";

    if (!title || title.trim() === "") {
        return { mangaTitle, volumeNo, chapterNo, chapterTitle };
    }

    const regexWithVol = /^(.*?)\s*-\s*Vol\.?\s*(\d+)?\s*Ch\.?\s*([\d.]+)\s*(?:-\s*(.*))?$/i;
    const regexWithoutVol = /^(.*?)\s*-\s*Ch\.?\s*([\d.]+)\s*(?:-\s*(.*))?$/i;

    let match = title.trim().match(regexWithVol);
    if (match) {
        mangaTitle = match[1]?.trim() ?? "Unknown Manga Title";
        volumeNo = match[2] ?? "";
        chapterNo = match[3] ?? "";
        chapterTitle = match[4]?.trim() ?? "";
    } else {
        match = title.trim().match(regexWithoutVol);
        if (match) {
            mangaTitle = match[1]?.trim() ?? "Unknown Manga Title";
            volumeNo = "";
            chapterNo = match[2] ?? "";
            chapterTitle = match[3]?.trim() ?? "";
        } else {
            mangaTitle = title.trim();
        }
    }

    return { mangaTitle, volumeNo, chapterNo, chapterTitle };
}