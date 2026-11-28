import { NextRequest, NextResponse } from 'next/server';
import { redisConfigured, getRedis } from '@/lib/push';
import { recordView, SLUG_PATTERN } from '@/lib/views';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 詳細ページの閲覧を1件記録する（人気ランキング用）
export async function POST(req: NextRequest) {
    if (!redisConfigured()) {
        return NextResponse.json({ error: 'not configured' }, { status: 503 });
    }
    let slug: unknown;
    try {
        const body = await req.json();
        slug = body?.slug;
    } catch {
        return NextResponse.json({ error: 'invalid body' }, { status: 400 });
    }
    if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) {
        return NextResponse.json({ error: 'invalid slug' }, { status: 400 });
    }
    await recordView(getRedis(), slug);
    return NextResponse.json({ ok: true });
}
