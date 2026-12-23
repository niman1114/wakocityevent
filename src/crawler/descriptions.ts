// 公式ページからイベントの説明文を取得する。
// meta description / og:description と本文段落の両方を見て、
// サイト共通の定型文を除いたうえで情報量の多い方を採用する。
// （meta は120字前後で途切れることが多く、本文には日時・場所・申込方法が含まれる）
// 手動シード等で既に説明文が入っているイベントは、取得結果が空・定型文・
// より短い場合に上書きしない（以前は無条件上書きでシードの説明が消えていた）。

const MAX_LENGTH = 600;
const MIN_LENGTH = 20;
const TIMEOUT_MS = 10000;

function decodeEntities(text: string): string {
    return text
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
        .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(parseInt(num, 10)));
}

function cleanText(text: string): string {
    return decodeEntities(text)
        .replace(/\s+/g, ' ')
        .trim();
}

function stripTags(html: string): string {
    return html.replace(/<[^>]*>/g, ' ');
}

function extractMeta(html: string, key: 'name' | 'property', value: string): string | null {
    // <meta name="description" content="..."> / <meta property="og:description" content="...">
    const pattern = new RegExp(
        `<meta[^>]+${key}=["']${value}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*${key}=["']${value}["']`,
        'i'
    );
    const m = html.match(pattern);
    const raw = m?.[1] ?? m?.[2];
    if (!raw) return null;
    const text = cleanText(raw);
    return text.length >= MIN_LENGTH ? text : null;
}

// 説明文の冒頭に付く定型プレフィックスを落とす
// 例:「イベントカテゴリ： 講座・教室（学ぶ・聞く） 子ども・子育て …」
//     「執筆者 wapia_main | 26年12月21日 | 和光市民プール , イベント …」
function cleanDescription(text: string): string {
    return text
        .replace(/^イベントカテゴリ[：:]\s*[^。]{0,60}?\s(?=\S)/, '')
        .replace(/^執筆者\s*[^|]{0,40}\|\s*[^|]{0,30}\|\s*[^|]{0,60}?\s(?=\S)/, '')
        .replace(/^[,、]\s*イベント\s*/, '')
        .trim();
}

// サイト共通の定型文（イベント固有の情報がない）かどうか
export function isGenericDescription(text: string): boolean {
    const t = text.trim();
    if (t.length < MIN_LENGTH) return true;
    return (
        /イベント情報を紹介しています/.test(t) ||
        /公式ホームページ$/.test(t) ||
        /^和光市公式ホームページ/.test(t) ||
        // 「タイトル - English Site Name」形式のタイトル流用meta
        /^[^。]{0,80}\s-\s[A-Za-z][A-Za-z ]+$/.test(t)
    );
}

const BOILERPLATE =
    /ページ番号|大きな文字で印刷|イベントカテゴリ|このページに関する|javascript|cookie|クッキー|ナビゲーション部分をスキップ|見つけやすくする|イベントのご予約には|新規会員登録/i;

function extractParagraphs(html: string): { text: string; scoped: boolean } | null {
    let body = html
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
        .replace(/<header[\s\S]*?<\/header>/gi, ' ')
        .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');
    // 本文エリアが特定できればそこに絞る（和光市CMSは #HONBUN）。
    // 日時・場所・対象・申込方法の段落まで拾えるよう、短い段落も対象にする。
    const honbun = body.search(/id=["']HONBUN["']/i);
    const main = body.search(/<main[\s>]/i);
    const article = body.search(/<article[\s>]/i);
    const scopeStart = honbun >= 0 ? honbun : main >= 0 ? main : article;
    const scoped = scopeStart >= 0;
    if (scoped) body = body.slice(scopeStart, scopeStart + 80000);

    const seen = new Set<string>();
    const paragraphs = [...body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
        .map((m) => cleanText(stripTags(m[1])))
        .map((t) =>
            t
                .split(/(?<=。)/)
                .filter((s) => !/javascript|cookie|クッキー/i.test(s))
                .join('')
                .trim()
        )
        .filter((t) => t.length >= (scoped ? 10 : 30) && !BOILERPLATE.test(t))
        .filter((t) => {
            if (seen.has(t)) return false;
            seen.add(t);
            return true;
        });
    if (paragraphs.length === 0) return null;
    let text = '';
    for (const p of paragraphs) {
        text += (text ? '\n' : '') + p;
        if (text.length >= 500) break;
    }
    return text.length >= MIN_LENGTH ? { text, scoped } : null;
}

export function parseDescription(html: string): string | null {
    const rawMetas = [
        extractMeta(html, 'name', 'description'),
        extractMeta(html, 'property', 'og:description'),
    ].filter((t): t is string => !!t);
    const metas = rawMetas
        .map(cleanDescription)
        .filter((t) => t.length >= MIN_LENGTH && !isGenericDescription(t));
    const body = extractParagraphs(html);
    const bodyText =
        body && !isGenericDescription(cleanDescription(body.text))
            ? cleanDescription(body.text)
            : null;
    // 本文エリアが特定できた場合だけ本文とmetaを競わせる。
    // 特定できないページの段落はサイドバー等の混入があり得るため、
    // metaが無い場合のフォールバックに限る。
    const candidates =
        bodyText && (body!.scoped || rawMetas.length === 0)
            ? [...metas, bodyText]
            : metas;
    if (candidates.length === 0) return null;
    // 情報量の多い方を採用（metaの途中切れより本文の日時・場所・申込を優先）
    const text = candidates.sort((a, b) => b.length - a.length)[0];
    return text.length > MAX_LENGTH ? text.slice(0, MAX_LENGTH) + '…' : text;
}

export interface PageDetails {
    description: string | null;
    imageUrl: string | null; // og:image / twitter:image（表示用に参照するだけ。転載はしない）
}

function extractImage(html: string, baseUrl: string): string | null {
    const raw =
        extractMeta(html, 'property', 'og:image') ??
        extractMeta(html, 'name', 'twitter:image');
    if (!raw) return null;
    try {
        return new URL(raw, baseUrl).href;
    } catch {
        return null;
    }
}

// 本文中のポスター・チラシ画像を探す（og:image がサイト共通画像の出典向け）。
// 本文エリア（#HONBUN / main）の中だけを探し、テンプレート画像・バナー・アイコン等は除外する。
function extractBodyImage(html: string, baseUrl: string): string | null {
    const deny = /_template_|sns\/|icon|logo|common|header|footer|btn|spacer|blank|banner|navi|menu|pickup/i;

    // 本文エリアに絞る（サイドバーや共通バナーを拾わないため）
    let scope = html;
    const honbun = html.search(/id=["']HONBUN["']/i);
    const main = html.search(/<main[\s>]/i);
    if (honbun >= 0) scope = html.slice(honbun, honbun + 60000);
    else if (main >= 0) scope = html.slice(main, main + 60000);

    const candidates: string[] = [];
    for (const m of scope.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
        const src = m[1];
        if (!/\.(jpe?g|png|webp)(\?|#|$)/i.test(src)) continue;
        if (deny.test(src)) continue;
        try {
            candidates.push(new URL(src, baseUrl).href);
        } catch {
            // ignore invalid URLs
        }
    }
    if (candidates.length === 0) return null;
    // 和光市CMSの本文画像（/_page_/）を最優先、なければ最初の候補
    return candidates.find((u) => u.includes('/_page_/')) ?? candidates[0];
}

export function parsePageDetails(html: string, baseUrl: string): PageDetails {
    return {
        description: parseDescription(html),
        imageUrl: extractBodyImage(html, baseUrl) ?? extractImage(html, baseUrl),
    };
}

export async function fetchPageDetails(url: string): Promise<PageDetails> {
    const empty: PageDetails = { description: null, imageUrl: null };
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        const res = await fetch(url, {
            signal: controller.signal,
            headers: {
                'User-Agent':
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
                Accept: 'text/html,application/xhtml+xml',
            },
            redirect: 'follow',
        });
        clearTimeout(timer);
        if (!res.ok) return empty;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('text/html')) return empty;
        const html = await res.text();
        return parsePageDetails(html, res.url || url);
    } catch {
        return empty;
    }
}

export async function fetchDescription(url: string): Promise<string | null> {
    return (await fetchPageDetails(url)).description;
}

interface DescribableEvent {
    url: string;
    title?: string;
    date?: string;
    source?: string;
    description?: string | null;
    imageUrl?: string | null;
}

// 全イベントに説明文を付与し、画像がないイベントには og:image で補完する（同一URLは1回だけ取得）。
// 失敗してもイベント自体は残す。
export async function enrichWithDescriptions<T extends DescribableEvent>(
    events: T[],
    concurrency = 4
): Promise<void> {
    const cache = new Map<string, Promise<PageDetails>>();
    const getDetails = (url: string) => {
        if (!cache.has(url)) cache.set(url, fetchPageDetails(url));
        return cache.get(url)!;
    };

    let index = 0;
    let done = 0;
    const workers = Array.from({ length: concurrency }, async () => {
        while (index < events.length) {
            const ev = events[index++];
            const details = await getDetails(ev.url);
            const existing = (ev.description || '').trim();
            const fetched = (details.description || '').trim();
            if (fetched && !isGenericDescription(fetched) && fetched.length > existing.length) {
                ev.description = fetched;
            } else if (existing && !isGenericDescription(existing)) {
                // 手動シード・生成イベントの説明文を、取得失敗や定型文で消さない
                ev.description = existing;
            } else if (fetched && !isGenericDescription(fetched)) {
                ev.description = fetched;
            } else {
                // どこからも取れない場合の定型文（詳細ページを空にしない）
                const [, m, d] = (ev.date || '').split('-');
                const when = m && d ? `${parseInt(m)}月${parseInt(d)}日開催。` : '';
                const from = ev.source ? `${ev.source}の公式ページ` : '公式ページ';
                ev.description = `${when}会場・時間・申込方法などの詳細は${from}でご確認ください。`;
            }
            if (details.imageUrl) {
                // 画像がない場合に補完。既存がサイト共通のテンプレート画像なら本文画像に差し替える
                const currentIsGeneric = !!ev.imageUrl && /_template_|ogimage/i.test(ev.imageUrl);
                if (!ev.imageUrl || currentIsGeneric) ev.imageUrl = details.imageUrl;
            }
            done++;
            if (done % 20 === 0) console.log(`Descriptions: ${done}/${events.length}`);
        }
    });
    await Promise.all(workers);
    const withDesc = events.filter((e) => e.description).length;
    const withImage = events.filter((e) => e.imageUrl).length;
    console.log(`Descriptions attached: ${withDesc}/${events.length}, images: ${withImage}/${events.length}`);
}
