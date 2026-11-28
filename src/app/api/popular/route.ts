import { NextResponse } from 'next/server';
import { redisConfigured, getRedis } from '@/lib/push';
import { getTopViewed } from '@/lib/views';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 閲覧数の多いイベント（slug順位）を返す。未設定・0件なら空配列。
export async function GET() {
    if (!redisConfigured()) {
        return NextResponse.json({ items: [] });
    }
    try {
        const items = await getTopViewed(getRedis(), 20);
        return NextResponse.json({ items });
    } catch {
        return NextResponse.json({ items: [] });
    }
}
