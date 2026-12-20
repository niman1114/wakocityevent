// ノイズ除外判定（サーバー/クライアント/クローラー共用、依存なし）
// ポジション「今日・今週末、和光で何やってるか一目で分かる」に合わない
// 行政手続き・議会・相談・汎用タイトルを一覧から外す。

const GENERIC_TITLES = new Set([
    'イベント・講座情報',
    'イベント情報',
    '講座・イベント情報',
    '講座情報',
    'お知らせ',
    '新着情報',
    'イベントカレンダー',
]);

const NOISE_PATTERNS: RegExp[] = [
    /市議会/,
    /議会運営委員会/,
    /議会定例会/,
    /ヘルスアップ相談/,
    /健康相談/,
    /栄養相談/,
    /個別相談会/,
    /相談会$/,
    /健診|検診/,
    /予防接種/,
    /納税|確定申告/,
];

export function isNoiseEvent(event: {
    title: string;
    categories?: string[];
}): boolean {
    const title = (event.title || '').trim();
    if (!title) return true;
    if (GENERIC_TITLES.has(title)) return true;
    if (NOISE_PATTERNS.some((re) => re.test(title))) return true;
    const cats = event.categories || [];
    if (cats.some((c) => c.trim() === '相談')) return true;
    return false;
}
