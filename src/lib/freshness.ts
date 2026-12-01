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

export function daysBetween(fromYmd: string, toYmd: string): number {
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

// カード用の相対日付ラベル（今日 / 明日 / あとN日）。対象外は null
export function relativeDateLabel(
    dateStr: string,
    today: string = todayJst()
): string | null {
    const diff = daysBetween(today, dateStr.replace(/\//g, '-'));
    if (diff === 0) return '今日';
    if (diff === 1) return '明日';
    if (diff >= 2 && diff <= 6) return `あと${diff}日`;
    return null;
}

export type DateFilter = 'all' | 'new' | 'today' | 'weekend' | 'month';

function addDays(ymd: string, n: number): string {
    const d = new Date(`${ymd}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

// 日付クイックフィルター（今日 / 今週末 / 今月）のマッチ判定
// 今週末 = 今日から次の日曜までのうち土日のみ。
// 今日が日曜の場合は「今週末」を翌週末と捉えて翌日曜まで広げる（今日だけだと0件になりがち）。
export function matchesDateFilter(
    dateStr: string,
    filter: DateFilter,
    today: string = todayJst()
): boolean {
    const d = dateStr.replace(/\//g, '-');
    if (filter === 'all') return true;
    if (filter === 'today') return d === today;
    if (filter === 'month') return d.slice(0, 7) === today.slice(0, 7);
    // weekend
    const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0=日 .. 6=土
    const daysToSunday = (7 - dow) % 7 || 7; // 日曜は0→7（翌日曜まで）
    const untilSunday = addDays(today, daysToSunday);
    if (d < today || d > untilSunday) return false;
    const wd = new Date(`${d}T00:00:00Z`).getUTCDay();
    return wd === 0 || wd === 6;
}
