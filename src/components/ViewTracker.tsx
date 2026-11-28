'use client';

import { useEffect } from 'react';

// 詳細ページの閲覧を /api/view に1セッション1回だけ記録する（人気ランキング用）
export function ViewTracker({ slug }: { slug: string }) {
    useEffect(() => {
        const key = `wako:viewed:${slug}`;
        try {
            if (sessionStorage.getItem(key)) return;
            sessionStorage.setItem(key, '1');
        } catch {
            // sessionStorageが使えない環境ではそのまま記録する
        }
        fetch('/api/view', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug }),
            keepalive: true,
        }).catch(() => {
            // 記録失敗は表示に影響させない
        });
    }, [slug]);

    return null;
}
