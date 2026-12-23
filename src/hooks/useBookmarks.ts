import { useState, useEffect } from 'react';

export function useBookmarks() {
    const [bookmarkedUrls, setBookmarkedUrls] = useState<string[]>([]);

    useEffect(() => {
        try {
            const stored = localStorage.getItem('bookmarkedEvents');
            if (!stored) return;
            const parsed: unknown = JSON.parse(stored);
            // 壊れた保存データで画面全体が落ちないよう、文字列の配列だけを受け付ける
            if (Array.isArray(parsed)) {
                setBookmarkedUrls(parsed.filter((v): v is string => typeof v === 'string'));
            }
        } catch {
            // 読めない場合はブックマークなしとして続行する
        }
    }, []);

    const toggleBookmark = (url: string) => {
        const newBookmarks = bookmarkedUrls.includes(url)
            ? bookmarkedUrls.filter(b => b !== url)
            : [...bookmarkedUrls, url];
        setBookmarkedUrls(newBookmarks);
        try {
            localStorage.setItem('bookmarkedEvents', JSON.stringify(newBookmarks));
        } catch {
            // 保存できなくても画面上の状態は維持する
        }
    };

    const isBookmarked = (url: string) => bookmarkedUrls.includes(url);

    return { bookmarkedUrls, toggleBookmark, isBookmarked };
}
