import type { Redis } from '@upstash/redis';

// イベント詳細ページの閲覧数（人気ランキング用）を Redis ハッシュに集計する。
// キー: wako:event-views / フィールド: slug / 値: 閲覧数

const VIEWS_KEY = 'wako:event-views';

export const SLUG_PATTERN = /^\d{4}-\d{2}-\d{2}-[0-9a-f]{8}$/;

export async function recordView(redis: Redis, slug: string): Promise<void> {
    await redis.hincrby(VIEWS_KEY, slug, 1);
}

export interface ViewCount {
    slug: string;
    views: number;
}

export async function getTopViewed(redis: Redis, limit: number): Promise<ViewCount[]> {
    const all = await redis.hgetall<Record<string, number | string>>(VIEWS_KEY);
    if (!all) return [];
    return Object.entries(all)
        .map(([slug, views]) => ({ slug, views: Number(views) || 0 }))
        .filter((v) => v.views > 0)
        .sort((a, b) => b.views - a.views)
        .slice(0, limit);
}
