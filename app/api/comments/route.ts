/* eslint-disable @typescript-eslint/no-explicit-any */
import * as cheerio from 'cheerio';
import { NextRequest, NextResponse } from 'next/server';
import { getForumPage } from '../../lib/forum';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const thread = searchParams.get('thread');
    const repliesCount = parseInt(searchParams.get('repliesCount') || '0', 10);

    if (!thread || !/^\d+$/.test(thread) || isNaN(repliesCount)) {
        return NextResponse.json(
            {
                data: [],
                total: 0,
                timestamp: new Date().toISOString(),
                source: 'MangaDex Forums',
                error: 'Missing or invalid thread or repliesCount parameters',
            },
            { status: 400 }
        );
    }

    const forumUrl = `https://forums.mangadex.org/threads/${thread}/page-${Math.max(1, Math.ceil(repliesCount / 20))}`;
    const maxComments = 20;
    const maxRetries = 2;

    let attempt = 0;

    while (attempt < maxRetries) {
        try {
            const htmlContent = await getForumPage(forumUrl);
            const $ = cheerio.load(htmlContent);
            const comments = [];

            const elements = $('article.message.message--post').toArray();
            for (const element of elements) {
                if (comments.length >= maxComments) break;

                const $element = $(element);

                const username = $element.find('.message-name a.username').text().trim();
                if (!username) continue;

                let avatarUrl = $element.find('.message-avatar img').attr('src');
                if (avatarUrl && avatarUrl.startsWith('/')) {
                    avatarUrl = `https://forums.mangadex.org${avatarUrl}`;
                }

                const userTitle = $element.find('.message-userBanner').first().text().trim() || 'User';
                const joinedDate = $element.find('.message-userExtras .pairs--justified:contains("Joined") dd').text().trim() || 'Unknown';
                const messageCount = $element.find('.message-userExtras .pairs--justified:contains("Messages") dd').text().trim() || '0';

                const postId: any = $element.attr('id')?.replace('js-post-', '') || `post_${comments.length + 1}`;
                const timestamp = $element.find('time.u-dt').attr('datetime') || new Date().toISOString();
                const timeAgo = $element.find('time.u-dt').text().trim() || 'A moment ago';
                const postUrl = $element.find('.message-attribution-main a[href*="/post-"]').attr('href') || '#';
                const fullPostUrl = postUrl.startsWith('/') ? `https://forums.mangadex.org${postUrl}` : postUrl;

                const commentContent = $element.find('.message-body .bbWrapper').text().trim();
                if (!commentContent) continue;

                const reactionType = $element.find('.reactionsBar .reaction-sprite').attr('alt') || 'Like';
                const reactionUsers = $element.find('.reactionsBar-link bdi').text().trim() || 'None';

                comments.push({
                    id: postId,
                    username,
                    avatarUrl: avatarUrl || `https://forums.mangadex.org/community/avatars/s/0/${Math.floor(Math.random() * 100)}.jpg?1673176662`,
                    userTitle,
                    joinedDate,
                    messageCount,
                    commentContent,
                    timestamp,
                    timeAgo,
                    postUrl: fullPostUrl,
                    reactionType,
                    reactionUsers,
                    threadUrl: forumUrl,
                });
            }

            if (comments.length === 0) {
                throw new Error('No comments found in the HTML');
            }

            return NextResponse.json({
                data: comments.slice(0, maxComments),
                total: comments.length,
                timestamp: new Date().toISOString(),
                source: 'MangaDex Forums Thread Comments',
            }, { headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=86400' } });
        } catch (error: any) {
            attempt++;
            console.error(`Attempt ${attempt} failed: ${error.message}`);
            if (attempt >= maxRetries) {
                console.error('Error scraping forum comments:', error.message);
                return NextResponse.json(
                    {
                        data: [],
                        total: 0,
                        timestamp: new Date().toISOString(),
                        source: 'MangaDex Forums Thread Comments',
                        error: `Failed to scrape data after ${maxRetries} attempts: ${error.message}`,
                    },
                    { status: 500 }
                );
            }
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
    }

    return NextResponse.json(
        {
            data: [],
            total: 0,
            timestamp: new Date().toISOString(),
            source: 'MangaDex Forums Thread Comments',
            error: 'Unexpected error: retries exhausted',
        },
        { status: 500 }
    );
}