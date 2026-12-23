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

// 自治体サイトのWAFが素のNode fetch（UA: node）を弾く場合があるためブラウザ風UAを付ける。
// 失敗時は黙って0件にせず、どの段階で落ちたか必ずログに残す。
const FETCH_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Accept-Language': 'ja,en;q=0.8',
};

async function fetchWithLog(label: string, url: string, timeoutMs: number): Promise<Response | null> {
    try {
        const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), headers: FETCH_HEADERS });
        if (!res.ok) {
            console.warn(`[extraSources] ${label}: HTTP ${res.status} ${url}`);
            return null;
        }
        return res;
    } catch (e) {
        console.warn(`[extraSources] ${label}: fetch failed ${url}:`, e instanceof Error ? e.message : e);
        return null;
    }
}

// ---------- 手動シード ----------
// 公式クロールで拾えない主要イベント。開催日を過ぎたら自動で落ちる。
// 追加する場合は出典URLと開催日を必ず入れること。
const MANUAL_SEEDS: ExtraEvent[] = [
    {
        // 広報わこう由来。取得経路の保険（成功時は同日・同名で重複排除され1件になる）
        title: 'クリスタルベル演奏会',
        url: 'https://www.city.wako.lg.jp/shisei/koho/1007375/1007376/index.html',
        date: '2026-12-22',
        categories: ['催し', '音楽'],
        source: '広報わこう',
        description: '12月22日（火）、南子育て世代包括支援センター。詳細は広報わこう（PDF）でご確認ください。',
    },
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
        // サンアゼリア取得失敗時の保険（2026-12-24に欠落を確認。成功時は同日・同名で重複排除され1件になる。
        // 広報わこう由来は日付ずれ（1/8）で抽出されるため、重複抑制でこちらが残る）
        title: '東京音楽大学ピアノ研究会',
        url: 'https://www.sunazalea.or.jp/event/20270106-%e6%9d%b1%e4%ba%ac%e9%9f%b3%e6%a5%bd%e5%a4%a7%e5%ad%a6%e3%83%94%e3%82%a2%e3%83%8e%e7%a0%94%e7%a9%b6%e4%bc%9a/',
        date: '2027-01-06',
        categories: ['大ホール'],
        source: 'サンアゼリア',
        description: '2027年1月6日（水）一般公開11:00（開場10:30）〜15:00、サンアゼリア大ホール。見学は入場無料。詳細は公式ページでご確認ください。',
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
    const res = await fetchWithLog('Keitora-ichi page', pageUrl, 15000);
    // 取得失敗時は生成のみ（中止判定なし）。失敗自体は fetchWithLog がログに残す
    if (res) pageText = normalizeDigits(await res.text());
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
    const res = await fetchWithLog('Hokkori-nabe page', url, 15000);
    if (!res) return [];
    const date = parseNabeDate(await res.text());
    if (!date) {
        console.warn('[extraSources] Hokkori-nabe: 開催日を解析できませんでした（手動シードで補完）');
        return [];
    }
    if (date < today) return [];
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
            if (/^[～〜]/.test(line)) continue; // 「～副題～」行は単独イベントではない（段組み混線の誤抽出）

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
            // 過去分と未来120日超は捨てる（月刊誌のため過去分は掲載しても意味が薄く、
            // 新着バッジが過去イベントに付くのを防ぐ。誤抽出対策も兼ねる）
            const diffDays = Math.round((d.getTime() - todayDate.getTime()) / 86400000);
            if (diffDays < 0 || diffDays > 120) continue;

            const title = line
                .replace(/^[・●○■□▶▸\-―\s]+/, '')
                .replace(/(?:令和\s*\d+\s*年\s*)?\d{1,2}月\d{1,2}日.*$/, '')
                .trim();
            if (title.length < 4) continue;
            const key = `${date}|${title}`;
            if (seen.has(key)) continue;
            seen.add(key);

            // タイトル行の周辺から会場・時間などの行だけ拾って説明に足す
            // （段組み混線があるため、項目名を含む短い行に限る）
            const details = lines
                .slice(i, i + 6)
                .filter((l) => l !== line && l.length <= 60)
                .filter((l) => /(場所|会場|時間|申込|申し込み|参加費|対象|定員|入場)/.test(l))
                .slice(0, 3);
            const description =
                (details.length > 0 ? details.join('／') + '。' : '') +
                '広報わこう掲載の催しです。詳細は広報紙（PDF）でご確認ください。';

            events.push({
                title,
                // 同一PDFでも詳細ページのslugが衝突しないようタイトル断片を付ける
                url: `${pdfUrl}#${encodeURIComponent(title.slice(0, 24))}`,
                date,
                categories: ['催し'],
                source: '広報わこう',
                description,
            });
        }
    }
    return events;
}

export async function crawlKoho(today: string): Promise<ExtraEvent[]> {
    const entryUrl = 'https://www.city.wako.lg.jp/shisei/koho/1007375/1007376/index.html';
    const entryRes = await fetchWithLog('Koho Wako entry', entryUrl, 15000);
    if (!entryRes) return [];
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
    if (!backnumberUrl) {
        console.warn('[extraSources] Koho Wako: バックナンバーページへのリンクが見つかりません（入口ページの構造変更の可能性）');
        return [];
    }

    const bnRes = await fetchWithLog('Koho Wako backnumber', backnumberUrl, 15000);
    if (!bnRes) return [];
    const bnHtml = await bnRes.text();
    // 新しい号が先頭に並ぶ前提で最初のPDFリンクを最新号とする
    const pdfMatch = bnHtml.match(/href="([^"]+\.pdf)"/i);
    if (!pdfMatch) {
        console.warn(`[extraSources] Koho Wako: PDFリンクが見つかりません ${backnumberUrl}`);
        return [];
    }
    const pdfUrl = new URL(pdfMatch[1], backnumberUrl).href;

    const pdfRes = await fetchWithLog('Koho Wako PDF', pdfUrl, 60000);
    if (!pdfRes) return [];
    const buf = new Uint8Array(await pdfRes.arrayBuffer());
    console.log(`[extraSources] Koho Wako: PDF取得 ${pdfUrl} (${buf.byteLength} bytes)`);

    // unpdf は 1.8 以降 Node>=22 必須（同梱PDF.jsが Iterator グローバルを使う）。
    // GitHub Actions は Node 20 のため package.json で 1.7.0 に固定している。上げないこと。
    const { extractText, getDocumentProxy } = await import('unpdf');
    const pdf = await getDocumentProxy(buf);
    const { text } = await extractText(pdf, { mergePages: false });
    const pages = Array.isArray(text) ? text : [text];
    const events = parseKohoText(pages, today, pdfUrl);
    console.log(`[extraSources] Koho Wako: ${pages.length}ページから${events.length}件抽出`);
    if (events.length === 0) {
        console.warn('[extraSources] Koho Wako: 抽出0件。PDFの形式変更かパーサーの取りこぼしを確認してください');
    }
    return events;
}

// 広報わこう由来イベントの重複抑制。
// 広報は短縮タイトル（例:「昭和歌謡コンサート」）や日付ずれ（例: 東京音楽大学ピアノ研究会
// 広報1/8・サンアゼリア1/6）があり、日付+タイトル完全一致の重複排除では防げない。
// 他ソースに同名（包含関係含む）イベントが±7日以内にあれば、公式側を優先して広報側を落とす。
export function suppressKohoDuplicates<T extends { title: string; date: string; source: string }>(events: T[]): T[] {
    const normalize = (t: string) => t
        .replace(/[\s　]/g, '')
        .replace(/[（(][^）)]*[）)]/g, '')
        .replace(/[「」『』""!！。、,，・~〜\-]/g, '')
        .toLowerCase();
    const others = events.filter((e) => e.source !== '広報わこう');
    return events.filter((ev) => {
        if (ev.source !== '広報わこう') return true;
        const norm = normalize(ev.title);
        if (norm.length < 6) return true;
        const evTime = new Date(`${ev.date}T00:00:00`).getTime();
        const dup = others.find((o) => {
            if (Math.abs(new Date(`${o.date}T00:00:00`).getTime() - evTime) > 7 * 86400000) return false;
            const oNorm = normalize(o.title);
            return oNorm.length >= 6 && (oNorm.includes(norm) || norm.includes(oNorm));
        });
        if (dup) {
            console.log(`[extraSources] Koho Wako: 重複抑制 ${ev.date}「${ev.title}」← ${dup.date}「${dup.title}」(${dup.source})`);
            return false;
        }
        return true;
    });
}
