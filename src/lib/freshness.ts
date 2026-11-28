// 「新着」判定ヘルパー（サーバー/クライアント両用、依存なし）
// firstSeenAt（クローラーが最初に発見した日）から NEW_WINDOW_DAYS 日以内を新着とする。

export const NEW_WINDOW_DAYS = 3;

// 今日の日付を Asia/Tokyo の YYYY-MM-DD で返す
export function todayJst(): string {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Tokyo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());
}

function daysBetween(fromYmd: string, toYmd: string): number {
    const from = new Date(`${fromYmd}T00:00:00Z`).getTime();
    const to = new Date(`${toYmd}T00:00:00Z`).getTime();
    return Math.round((to - from) / (24 * 3600 * 1000));
}

export function isNewEvent(
    event: { firstSeenAt?: string | null },
    today: string = todayJst()
): boolean {
    if (!event.firstSeenAt) return false;
    const diff = daysBetween(event.firstSeenAt, today);
    return diff >= 0 && diff < NEW_WINDOW_DAYS;
}
