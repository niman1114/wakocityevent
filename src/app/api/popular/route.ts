import { NextResponse } from 'next/server';
import { redisConfigured, getRedis } from '@/lib/push';
import { getPopular } from '@/lib/views';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 「人気のイベント」（閲覧3回以上 かつ 1位の半分以上）を返す。未設定・0件なら空配列。
export async function GET() {
    if (!redisConfigured()) {
        return NextResponse.json({ items: [] });
    }
    try {
        const items = await getPopular(getRedis());
        return NextResponse.json({ items });
    } catch {
        return NextResponse.json({ items: [] });
    }
}
