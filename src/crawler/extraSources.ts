// 追加情報源: 広報わこう（PDF）/ 軽トラ市（定期開催生成）/ ほっこり鍋特設ページ / 手動シード
// いずれもベストエフォート。失敗しても全体のクロールは止めない（呼び出し側で try/catch）。

export interface ExtraEvent {
    title: string;
    url: string;
    date: string; // YYYY-MM-DD
    categories: string[];
    source: string;
    imageUrl?: string | null;
    description?: string | null;
}

function ymd(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function normalizeDigits(s: string): string {
    return s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
}

// ---------- 手動シード ----------
// 公式クロールで拾えない主要イベント。開催日を過ぎたら自動で落ちる。
// 追加する場合は出典URLと開催日を必ず入れること。
const MANUAL_SEEDS: ExtraEvent[] = [
    {
        title: '自然酒「五人娘」飲み比べ会',
        url: 'https://note.com/lofty_lion4616/n/n6aacaaf4ed86',
        date: '2026-12-23',
        categories: ['催し', '食'],
        source: '和光市商工会',
        description: '12月23日（水）14:00〜16:00、和光市商工会研修室。参加費2,000円（軽いおつまみ付）。申込は和光市商工会（048-464-3552）またはマート城山へ。',
    },
    {
        // 複数日開催の展開保険（樹林公園クローラーが期間を拾えなかった場合の受け皿）
        title: '森のたき火カフェ',
        url: 'https://www.seibu-green.co.jp/wako-jurin/event/',
        date: '2027-01-09',
        categories: ['公園', '屋外'],
        source: '和光樹林公園',
        description: 'エミパーク和光樹林 BBQ広場で開催。詳細は公式サイトでご確認ください。',
    },
    {
        title: '森のたき火カフェ',
        url: 'https://www.seibu-green.co.jp/wako-jurin/event/',
        date: '2027-01-10',
        categories: ['公園', '屋外'],
        source: '和光樹林公園',
        description: 'エミパーク和光樹林 BBQ広場で開催。詳細は公式サイトでご確認ください。',
    },
    {
        title: '森のたき火カフェ',
        url: 'https://www.seibu-green.co.jp/wako-jurin/event/',
        date: '2027-01-11',
        categories: ['公園', '屋外'],
        source: '和光樹林公園',
        description: 'エミパーク和光樹林 BBQ広場で開催。詳細は公式サイトでご確認ください。',
    },
    {
        // ほっこり鍋特設ページの解析に失敗した場合の受け皿（成功時は重複排除で1件になる）
        title: 'わこうのほっこり鍋 with 泣き相撲 和光場所',
        url: 'https://wako-sci.or.jp/nabe/',
        date: '2027-01-31',
        categories: ['祭り・催し', '駅前'],
        source: '和光市商工会',
        description: '2027年1月31日（日）10:00〜15:00、和光市役所駐車場及び市道521・サンアゼリア小ホール。鍋の出店と泣き相撲大会。詳細は公式ページでご確認ください。',
    },
];

export function manualSeedEvents(today: string): ExtraEvent[] {
    return MANUAL_SEEDS.filter((e) => e.date >= today);
}

// ---------- 軽トラ市（毎月第2・第4水曜、和光市駅南口） ----------
// 正本: 市公式農業ページ。ルールから今後3回分を生成し、ページに中止表記があれば抑制する。
export function keitoraDates(from: Date, count: number): { date: string; nth: number }[] {
    const out: { date: string; nth: number }[] = [];
    const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
    while (out.length < count) {
        for (const nth of [2, 4]) {
            // その月の第nth水曜日
            const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
            const offset = (3 - first.getDay() + 7) % 7; // 水曜=3
            const d = new Date(cursor.getFullYear(), cursor.getMonth(), 1 + offset + (nth - 1) * 7);
            if (d >= new Date(from.getFullYear(), from.getMonth(), from.getDate())) {
                out.push({ date: ymd(d), nth });
                if (out.length >= count) break;
            }
        }
        cursor.setMonth(cursor.getMonth() + 1);
    }
    return out;
}

export async function crawlKeitora(today: string): Promise<ExtraEvent[]> {
    const pageUrl = 'https://www.city.wako.lg.jp/machizukuri/nogyo/1003515/1003516.html';
    let pageText = '';
    try {
        const res = await fetch(pageUrl, { signal: AbortSignal.timeout(15000) });
        if (res.ok) pageText = normalizeDigits(await res.text());
    } catch {
        // 取得失敗時は生成のみ（中止判定なし）
    }
    // ページ自体が無くなっていたら生成しない（取得成功かつ軽トラ市の言及なし）
    if (pageText && !pageText.includes('軽トラ市')) return [];

    const from = new Date(`${today}T00:00:00`);
    return keitoraDates(from, 3)
        .filter(({ date }) => {
            if (!pageText) return true;
            const [, m, d] = date.split('-').map(Number);
            // 「12月23日…中止」のような近接表記があれば抑制
            const re = new RegExp(`${m}月${d}日[\\s\\S]{0,40}中止|中止[\\s\\S]{0,40}${m}月${d}日`);
            return !re.test(pageText);
        })
        .map(({ date, nth }) => ({
            title: 'わこ産 軽トラ市',
            url: pageUrl,
            date,
            categories: ['マルシェ', '駅前'],
            source: '和光市公式',
            description: nth === 2
                ? '毎月第2水曜日 11:00〜13:30頃、和光市駅南口 駅前広場ステージ（交番横）。和光野菜の直売。天候・出荷状況により中止の場合があります。'
                : '毎月第4水曜日 16:00〜18:00頃、和光市駅南口 駅前広場ステージ（交番横）。和光野菜の直売。天候・出荷状況により中止の場合があります。',
        }));
}

// ---------- ほっこり鍋特設ページ ----------
export function parseNabeDate(html: string): string | null {
    const text = normalizeDigits(html.replace(/<[^>]*>/g, ' '));
    const m = text.match(/令和\s*(\d+)\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
    if (!m) return null;
    const year = 2018 + parseInt(m[1]);
    return `${year}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
}

export async function crawlNabe(today: string): Promise<ExtraEvent[]> {
    const url = 'https://wako-sci.or.jp/nabe/';
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return [];
    const date = parseNabeDate(await res.text());
    if (!date || date < today) return [];
    return [{
        title: 'わこうのほっこり鍋 with 泣き相撲 和光場所',
        url,
        date,
        categories: ['祭り・催し', '駅前'],
        source: '和光市商工会',
        description: '鍋の出店と泣き相撲大会。会場・時間の詳細は公式ページでご確認ください。',
    }];
}

// ---------- 広報わこう（月刊PDF） ----------
// PDFのみ・段組み混線ありのため、主要キーワードを含む行＋近接する日付だけを保守的に拾う。
// 定例もの（あかちゃんタイム等）はキーワード条件でほぼ入らない。
// 軽トラ市・ほっこり鍋は専用経路があるため広報側では拾わない（重複防止）
const KOHO_KEYWORDS = /マルシェ|まつり|祭り|コンサート|フェスティバル|フェス|マーケット|蚤の市|演奏会|ライブ|発表会|作品展|展示会|飲み比べ|音楽|Music|直売/;
const KOHO_EXCLUDE = /あかちゃん|おはなし会|サークル|相談|健診|検診|募集|申込|講座|教室|セミナー|説明会/;

export function parseKohoText(pages: string[], today: string, pdfUrl: string): ExtraEvent[] {
    const events: ExtraEvent[] = [];
    const seen = new Set<string>();
    const todayDate = new Date(`${today}T00:00:00`);

    for (const pageText of pages) {
        const lines = normalizeDigits(pageText)
            .split(/\n+/)
            .map((l) => l.replace(/\s+/g, ' ').trim())
            .filter((l) => l.length >= 4);

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (!KOHO_KEYWORDS.test(line) || KOHO_EXCLUDE.test(line)) continue;
            if (line.length > 70) continue; // 本文の長文行はタイトルではない

            // 日付は同じ行〜2行先まで（「日 12月16日（水）」形式）
            const scope = lines.slice(i, i + 3).join(' ');
            const dm = scope.match(/(?:令和\s*(\d+)\s*年\s*)?(\d{1,2})月(\d{1,2})日/);
            if (!dm) continue;
            const month = parseInt(dm[2]);
            const day = parseInt(dm[3]);
            let year = dm[1] ? 2018 + parseInt(dm[1]) : todayDate.getFullYear();
            let d = new Date(year, month - 1, day);
            if (!dm[1] && d.getTime() < todayDate.getTime() - 60 * 86400000) {
                year += 1;
                d = new Date(year, month - 1, day);
            }
            const date = ymd(d);
            // 過去7日〜未来120日の範囲外は捨てる（誤抽出対策）
            const diffDays = Math.round((d.getTime() - todayDate.getTime()) / 86400000);
            if (diffDays < -7 || diffDays > 120) continue;

            const title = line
                .replace(/^[・●○■□▶▸\-―\s]+/, '')
                .replace(/(?:令和\s*\d+\s*年\s*)?\d{1,2}月\d{1,2}日.*$/, '')
                .trim();
            if (title.length < 4) continue;
            const key = `${date}|${title}`;
            if (seen.has(key)) continue;
            seen.add(key);

            events.push({
                title,
                // 同一PDFでも詳細ページのslugが衝突しないようタイトル断片を付ける
                url: `${pdfUrl}#${encodeURIComponent(title.slice(0, 24))}`,
                date,
                categories: ['催し'],
                source: '広報わこう',
                description: '広報わこう掲載の催しです。会場・時間などの詳細は広報紙（PDF）でご確認ください。',
            });
        }
    }
    return events;
}

export async function crawlKoho(today: string): Promise<ExtraEvent[]> {
    const entryUrl = 'https://www.city.wako.lg.jp/shisei/koho/1007375/1007376/index.html';
    const entryRes = await fetch(entryUrl, { signal: AbortSignal.timeout(15000) });
    if (!entryRes.ok) return [];
    const entryHtml = await entryRes.text();

    // 入口から最新年のバックナンバーページを辿る（令和N年の最大）
    const anchors = [...entryHtml.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)]
        .map((m) => ({ href: m[1], text: m[2].replace(/<[^>]*>/g, '') }));
    let backnumberUrl: string | null = null;
    let bestYear = -1;
    for (const a of anchors) {
        const ym = normalizeDigits(a.text).match(/令和\s*(\d+)\s*年/);
        if (ym && parseInt(ym[1]) > bestYear && a.href.endsWith('.html')) {
            bestYear = parseInt(ym[1]);
            backnumberUrl = new URL(a.href, entryUrl).href;
        }
    }
    if (!backnumberUrl) return [];

    const bnRes = await fetch(backnumberUrl, { signal: AbortSignal.timeout(15000) });
    if (!bnRes.ok) return [];
    const bnHtml = await bnRes.text();
    // 新しい号が先頭に並ぶ前提で最初のPDFリンクを最新号とする
    const pdfMatch = bnHtml.match(/href="([^"]+\.pdf)"/i);
    if (!pdfMatch) return [];
    const pdfUrl = new URL(pdfMatch[1], backnumberUrl).href;

    const pdfRes = await fetch(pdfUrl, { signal: AbortSignal.timeout(60000) });
    if (!pdfRes.ok) return [];
    const buf = new Uint8Array(await pdfRes.arrayBuffer());

    const { extractText, getDocumentProxy } = await import('unpdf');
    const pdf = await getDocumentProxy(buf);
    const { text } = await extractText(pdf, { mergePages: false });
    const pages = Array.isArray(text) ? text : [text];
    return parseKohoText(pages, today, pdfUrl);
}
