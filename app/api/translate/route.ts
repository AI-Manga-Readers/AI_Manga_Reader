/* eslint-disable @typescript-eslint/no-explicit-any */
import https from "node:https";
import { NextResponse } from "next/server";

const MAX_TEXT_LENGTH = 5000;

type Reply = { status: number; body: string };

async function viaFetch(url: string): Promise<Reply> {
    const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(10000) });
    return { status: response.status, body: await response.text() };
}

function viaHttps(url: string): Promise<Reply> {
    return new Promise((resolve, reject) => {
        https.get(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(10000) }, (response) => {
            const chunks: Buffer[] = [];
            response.on("data", (chunk) => chunks.push(chunk));
            response.on("end", () => resolve({ status: response.statusCode ?? 502, body: Buffer.concat(chunks).toString("utf8") }));
            response.on("error", reject);
        }).on("error", reject);
    });
}

// Google refuses (429) one kind of request depending on where the server runs: node:https on
// Vercel, fetch on Railway, Render and at home. So use the one that suits, then the other.
async function getText(url: string): Promise<Reply> {
    const [first, second] = process.env.VERCEL ? [viaFetch, viaHttps] : [viaHttps, viaFetch];
    const reply = await first(url).catch(() => null);
    return reply?.status === 200 ? reply : second(url);
}

export async function POST(req: Request): Promise<Response> {
    try {
        const { text, targetLang } = await req.json();
        if (typeof text !== "string" || !text || !/^[a-z]{2,3}(-[a-z]{2,4})?$/i.test(targetLang ?? "")) {
            return NextResponse.json({ error: "Missing text or targetLang" }, { status: 400 });
        }
        if (text.length > MAX_TEXT_LENGTH) {
            return NextResponse.json({ error: "Text is too long to translate" }, { status: 413 });
        }

        const url = `https://translate.google.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;

        const { status, body } = await getText(url);
        if (status !== 200) {
            return NextResponse.json({ error: "Translation request failed" }, { status: status >= 400 ? status : 502 });
        }

        const data = JSON.parse(body);
        const translatedText = data[0].map((item: any) => item[0]).join("");

        return NextResponse.json({ translatedText }, { status: 200 });
    } catch (error) {
        console.error("Translation Error:", error);
        return NextResponse.json({ error: `Translation failed: ${(error as Error).message}` }, { status: 500 });
    }
}
