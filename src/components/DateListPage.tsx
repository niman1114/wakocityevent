import Link from 'next/link';
import { getAllEvents, eventSlug } from '@/lib/events';
import { getGenres, getGenreIcon, type Event } from '@/lib/genreMapping';
import { matchesDateFilter, todayJst } from '@/lib/freshness';
import { StaticEventCard } from '@/components/StaticEventCard';

const SITE_URL = 'https://wakocityevent.vercel.app';

export type DateListKind = 'today' | 'weekend';

const KIND_LABEL: Record<DateListKind, string> = {
    today: '今日',
    weekend: '今週末',
};

function normalize(date: string): string {
    return date.replace(/\//g, '-');
}

function formatJpDate(ymd: string): string {
    const d = new Date(`${ymd}T00:00:00Z`);
    const weekday = ['日', '月', '火', '水', '木', '金', '土'][d.getUTCDay()];
    return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${weekday}）`;
}

// SEO用の「今日」「今週末」固定ページ（ジャンルページと同じ型）。
// 該当イベントが少ない日でも薄いページにならないよう、近い日程のイベントを
// 「近日開催」として下に並べる。
export function DateListPage({ kind }: { kind: DateListKind }) {
    const label = KIND_LABEL[kind];
    const today = todayJst();

    const upcoming = getAllEvents()
        .filter((e) => normalize(e.date) >= today)
        .sort((a, b) => normalize(a.date).localeCompare(normalize(b.date)));

    const matched = upcoming.filter((e) => matchesDateFilter(e.date, kind, today));
    const matchedSlugs = new Set(matched.map((e) => eventSlug(e)));
    // 該当が少ないときは近日開催で補い、合計12件程度は並ぶようにする
    const soonCount = Math.max(0, 12 - matched.length);
    const soon = upcoming
        .filter((e) => !matchedSlugs.has(eventSlug(e)))
        .slice(0, Math.max(soonCount, matched.length === 0 ? 12 : 0));

    const listForJsonLd: Event[] = matched.length > 0 ? matched : soon;
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `和光市のイベント ${label}`,
        itemListElement: listForJsonLd.slice(0, 50).map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
                '@type': 'Event',
                name: e.title,
                startDate: normalize(e.date),
                url: `${SITE_URL}/events/${eventSlug(e)}`,
                eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
                eventStatus: 'https://schema.org/EventScheduled',
                location: {
                    '@type': 'Place',
                    name: e.source || '和光市',
                    address: {
                        '@type': 'PostalAddress',
                        addressLocality: '和光市',
                        addressRegion: '埼玉県',
                        addressCountry: 'JP',
                    },
                },
                organizer: { '@type': 'Organization', name: e.source || '和光市' },
            },
        })),
    };

    const intro =
        kind === 'today'
            ? `${formatJpDate(today)}に和光市で開催されるイベントを、和光市公式・サンアゼリア・和光樹林公園・図書館・商工会など複数の公式サイトから毎日自動で収集して、日付順にまとめています。マルシェ・お祭り・子育てイベント・コンサートなど、今日のおでかけ探しにどうぞ。`
            : `今週末（土・日）に和光市で開催されるイベントを、和光市公式・サンアゼリア・和光樹林公園・図書館・商工会など複数の公式サイトから毎日自動で収集して、日付順にまとめています。マルシェ・お祭り・子育てイベント・コンサートなど、週末のおでかけ探しにどうぞ。`;

    return (
        <main className="min-h-screen bg-[#FFFBF4] text-gray-900 font-sans">
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <header className="bg-white border-b border-orange-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center">
                    <Link href="/" className="text-2xl font-bold tracking-tight text-gray-900 flex items-center">
                        <span className="mr-2.5 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500 text-xl shadow-sm shadow-orange-200" aria-hidden="true">☀️</span>
                        和光市のイベント情報
                    </Link>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12">
                <p className="text-sm text-gray-500 mb-6">
                    <Link href="/" className="hover:text-gray-900 underline underline-offset-4">
                        イベント一覧に戻る
                    </Link>
                </p>

                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                    和光市のイベント {label}
                </h1>
                <p className="text-base text-gray-600 leading-relaxed max-w-2xl mb-10">
                    {intro}
                    {matched.length > 0
                        ? `${label}は ${matched.length} 件の開催予定があります。`
                        : `${label}開催のイベントは現在登録がありません。近い日程のイベントを下にまとめています。`}
                </p>

                {matched.length > 0 && (
                    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {matched.map((event) => (
                            <StaticEventCard key={eventSlug(event)} event={event} />
                        ))}
                    </div>
                )}

                {soon.length > 0 && (
                    <section className={matched.length > 0 ? 'mt-16' : ''}>
                        <h2 className="text-xl font-bold text-gray-900 mb-6">近日開催のイベント</h2>
                        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {soon.map((event) => (
                                <StaticEventCard key={eventSlug(event)} event={event} />
                            ))}
                        </div>
                    </section>
                )}

                <nav className="mt-20 pt-10 border-t border-gray-200">
                    <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">
                        日付・ジャンルで見る
                    </h2>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            href="/today"
                            className="px-5 py-2.5 rounded-full text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-100 hover:text-gray-900 transition-all"
                        >
                            今日のイベント
                        </Link>
                        <Link
                            href="/weekend"
                            className="px-5 py-2.5 rounded-full text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-100 hover:text-gray-900 transition-all"
                        >
                            今週末のイベント
                        </Link>
                        {getGenres().map((g) => (
                            <Link
                                key={g}
                                href={`/genre/${encodeURIComponent(g)}`}
                                className="px-5 py-2.5 rounded-full text-sm font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-100 hover:text-gray-900 transition-all flex items-center gap-2"
                            >
                                <span>{getGenreIcon(g)}</span>
                                <span>{g}</span>
                            </Link>
                        ))}
                        <Link
                            href="/"
                            className="px-5 py-2.5 rounded-full text-sm font-medium bg-orange-500 text-white hover:bg-orange-600 transition-all"
                        >
                            すべてのイベント
                        </Link>
                    </div>
                </nav>
            </div>

            <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 text-center">
                <p className="text-gray-400 text-xs tracking-wider">
                    データ提供元: 和光市公式 / サンアゼリア / 和光市商工会 / 和光樹林公園 / 和光市図書館 / わぴあ / 号外NET 朝霞・和光 / 和光子育てネットワーク
                </p>
            </footer>
        </main>
    );
}
