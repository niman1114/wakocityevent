import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllEvents, eventSlug } from '@/lib/events';
import { getGenres, getGenreIcon, type Event } from '@/lib/genreMapping';
import { todayJst } from '@/lib/freshness';
import { StaticEventCard } from '@/components/StaticEventCard';

const SITE_URL = 'https://wakocityevent.vercel.app';

export function generateStaticParams() {
    return getGenres().map((genre) => ({ genre }));
}

// 本番では params が URL エンコードされたまま渡る場合があるため防御的にデコードする
function decodeGenre(raw: string): string {
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
}

function upcomingByGenre(genre: string): Event[] {
    const today = todayJst();
    return getAllEvents()
        .filter((e) => e.genre === genre && e.date.replace(/\//g, '-') >= today)
        .sort((a, b) => a.date.localeCompare(b.date));
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ genre: string }>;
}): Promise<Metadata> {
    const genre = decodeGenre((await params).genre);
    if (!getGenres().includes(genre)) return {};
    const description = `和光市で開催される${genre}のイベント一覧です。和光市公式・サンアゼリア・和光樹林公園・図書館など複数サイトから毎日自動収集した最新情報を、日付順にチェックできます。`;
    return {
        title: `和光市の${genre}イベント`,
        description,
        alternates: { canonical: `/genre/${encodeURIComponent(genre)}` },
        openGraph: {
            title: `和光市の${genre}イベント | 和光市のイベント情報`,
            description,
            url: `${SITE_URL}/genre/${encodeURIComponent(genre)}`,
            type: 'website',
        },
        twitter: {
            card: 'summary_large_image',
            title: `和光市の${genre}イベント | 和光市のイベント情報`,
            description,
        },
    };
}

export default async function GenrePage({
    params,
}: {
    params: Promise<{ genre: string }>;
}) {
    const genre = decodeGenre((await params).genre);
    if (!getGenres().includes(genre)) notFound();

    const events = upcomingByGenre(genre);
    const otherGenres = getGenres().filter((g) => g !== genre);
    const icon = getGenreIcon(genre);

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `和光市の${genre}イベント`,
        itemListElement: events.slice(0, 50).map((e, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
                '@type': 'Event',
                name: e.title,
                startDate: e.date.replace(/\//g, '-'),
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
                    {icon} 和光市の{genre}イベント
                </h1>
                <p className="text-base text-gray-600 leading-relaxed max-w-2xl mb-10">
                    和光市で開催される{genre}のイベントを、和光市公式・サンアゼリア・和光樹林公園・図書館・商工会など複数の公式サイトから毎日自動で収集して、日付順にまとめています。現在 {events.length} 件の開催予定があります。
                </p>

                {events.length > 0 ? (
                    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {events.map((event) => (
                            <StaticEventCard key={eventSlug(event)} event={event} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-24 bg-white rounded-3xl border border-gray-100 shadow-sm">
                        <div className="text-6xl mb-6 opacity-20">{icon}</div>
                        <p className="text-xl text-gray-400 font-light">
                            現在、開催予定の{genre}イベントはありません。新しい情報が入り次第、毎日自動で追加されます。
                        </p>
                    </div>
                )}

                <nav className="mt-20 pt-10 border-t border-gray-200">
                    <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">
                        他のジャンルを見る
                    </h2>
                    <div className="flex flex-wrap gap-3">
                        {otherGenres.map((g) => (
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
