'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { EventCard } from '@/components/EventCard';
import { PushSubscribe } from '@/components/PushSubscribe';
import { getGenres, getGenreIcon, type Event } from '@/lib/genreMapping';
import { eventSlug } from '@/lib/slug';
import { isNewEvent, matchesDateFilter, todayJst, type DateFilter } from '@/lib/freshness';
import { useBookmarks } from '@/hooks/useBookmarks';

interface ClientPageProps {
    events: Event[];
    intro?: React.ReactNode;
    showDateFilters?: boolean;
}

const DATE_FILTERS: { key: DateFilter; label: string }[] = [
    { key: 'all', label: 'すべて' },
    { key: 'new', label: '新着' },
    { key: 'today', label: '今日' },
    { key: 'weekend', label: '今週末' },
    { key: 'month', label: '今月' },
];

export default function ClientPage({ events, intro, showDateFilters = false }: ClientPageProps) {
    const [selectedGenre, setSelectedGenre] = useState<string>('all');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [showBookmarkedOnly, setShowBookmarkedOnly] = useState<boolean>(false);
    const [dateFilter, setDateFilter] = useState<DateFilter>('all');
    const today = useMemo(() => todayJst(), []);

    const { bookmarkedUrls, toggleBookmark, isBookmarked } = useBookmarks();

    // フィルターの復元：プッシュ通知の /?filter=new を最優先し、なければ前回の選択（同一セッション内）に戻す
    // 詳細ページから戻ったときにフィルターが初期化されてしまうのを防ぐ
    const filterReady = useRef(false);
    useEffect(() => {
        if (!showDateFilters) return;
        const valid: DateFilter[] = ['new', 'today', 'weekend', 'month'];
        const param = new URLSearchParams(window.location.search).get('filter');
        if (param && (valid as string[]).includes(param)) {
            setDateFilter(param as DateFilter);
        } else {
            try {
                const saved = sessionStorage.getItem('wako:dateFilter');
                if (saved && (valid as string[]).includes(saved)) {
                    setDateFilter(saved as DateFilter);
                }
            } catch {
                // sessionStorageが使えない環境では初期表示のまま
            }
        }
        filterReady.current = true;
    }, [showDateFilters]);

    // フィルターの保持：選択をURLとセッションに書き戻す
    useEffect(() => {
        if (!showDateFilters || !filterReady.current) return;
        try {
            sessionStorage.setItem('wako:dateFilter', dateFilter);
        } catch {
            // 保存できなくてもフィルター自体は動作させる
        }
        const url = new URL(window.location.href);
        if (dateFilter === 'all') {
            url.searchParams.delete('filter');
        } else {
            url.searchParams.set('filter', dateFilter);
        }
        window.history.replaceState(null, '', url);
    }, [dateFilter, showDateFilters]);

    // 人気イベント（詳細ページの閲覧数ランキング）
    const [popularSlugs, setPopularSlugs] = useState<{ slug: string; views: number }[]>([]);
    useEffect(() => {
        fetch('/api/popular')
            .then((res) => res.json())
            .then((data) => {
                if (Array.isArray(data?.items)) setPopularSlugs(data.items);
            })
            .catch(() => {
                // 取得失敗時はセクションを出さない
            });
    }, []);

    const popularEvents = useMemo(() => {
        const bySlug = new Map(events.map((e) => [eventSlug(e), e]));
        return popularSlugs
            .map((item) => bySlug.get(item.slug))
            .filter((e): e is Event => Boolean(e))
            .slice(0, 8);
    }, [events, popularSlugs]);

    // Get all available genres
    const allGenres = useMemo(() => getGenres(), []);

    // Count events per genre
    const getGenreCount = (genre: string) => {
        return events.filter(e => e.genre === genre).length;
    };

    // Filter events based on selected genre and search query
    const filteredEvents = useMemo(() => {
        return events.filter(event => {
            // Filter by date (quick filters)
            if (showDateFilters) {
                if (dateFilter === 'new') {
                    if (!isNewEvent(event, today)) return false;
                } else if (!matchesDateFilter(event.date, dateFilter, today)) {
                    return false;
                }
            }

            // Filter by genre
            if (selectedGenre !== 'all' && event.genre !== selectedGenre) return false;

            // Filter by search query
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                const matchTitle = event.title.toLowerCase().includes(query);
                const matchCategory = event.categories.some(c => c.toLowerCase().includes(query));
                if (!matchTitle && !matchCategory) return false;
            }

            // Filter by bookmarks
            if (showBookmarkedOnly && !isBookmarked(event.url)) return false;

            return true;
        });
    }, [events, selectedGenre, searchQuery, showBookmarkedOnly, bookmarkedUrls, dateFilter, showDateFilters, today]); // Added bookmarkedUrls dependency

    return (
        <main className="min-h-screen bg-[#FFFBF4] text-gray-900 font-sans selection:bg-orange-100">
            {/* Header / Hero Section */}
            <header className="bg-white border-b border-orange-100 sticky top-0 z-10 backdrop-blur-md bg-white/80">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900 cursor-pointer flex items-center" onClick={() => { setSelectedGenre('all'); setShowBookmarkedOnly(false); setDateFilter('all'); }}>
                        <span className="mr-2.5 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-500 text-xl shadow-sm shadow-orange-200" aria-hidden="true">☀️</span>
                        和光市のイベント情報
                    </h1>
                    <div className="w-full max-w-md hidden sm:block">
                        <input
                            type="text"
                            placeholder="Search events..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-gray-100 border-none rounded-full px-5 py-2.5 text-sm focus:ring-2 focus:ring-gray-200 transition-all outline-none"
                        />
                    </div>
                </div>
            </header>

            {/* Mobile Search (visible only on small screens) */}
            <div className="sm:hidden px-4 py-4 bg-white border-b border-gray-100">
                <input
                    type="text"
                    placeholder="Search events..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-gray-100 border-none rounded-full px-5 py-2.5 text-sm focus:ring-2 focus:ring-gray-200 transition-all outline-none"
                />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
                {/* Intro (SEO向けの説明文・トップページのみ) */}
                {intro && (
                    <section className="mb-10 rounded-3xl bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 border border-orange-100 px-6 py-8 sm:px-10 shadow-sm">
                        <div className="max-w-2xl mx-auto text-center">
                            {intro}
                        </div>
                    </section>
                )}

                {/* Push通知の購読ボタン */}
                <PushSubscribe />

                {/* View Toggle (All vs Bookmarks) */}
                <div className="flex justify-center mb-8">
                    <div className="bg-gray-100 p-1 rounded-full inline-flex">
                        <button
                            onClick={() => setShowBookmarkedOnly(false)}
                            className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${!showBookmarkedOnly ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                        >
                            すべてのイベント
                        </button>
                        <button
                            onClick={() => setShowBookmarkedOnly(true)}
                            className={`px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${showBookmarkedOnly ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-500 hover:text-pink-600'}`}
                        >
                            <span>行きたい！</span>
                            <span className="bg-gray-200 text-gray-600 text-[10px] px-1.5 py-0.5 rounded-full">{bookmarkedUrls.length}</span>
                        </button>
                    </div>
                </div>

                {/* Date Quick Filter (トップページのみ) */}
                {showDateFilters && !showBookmarkedOnly && (
                    <div className="flex justify-center mb-6">
                        <div className="bg-orange-100/60 p-1 rounded-full inline-flex">
                            {DATE_FILTERS.map(({ key, label }) => {
                                const count = key === 'all'
                                    ? events.length
                                    : key === 'new'
                                        ? events.filter((e) => isNewEvent(e, today)).length
                                        : events.filter((e) => matchesDateFilter(e.date, key, today)).length;
                                return (
                                    <button
                                        key={key}
                                        onClick={() => setDateFilter(key)}
                                        className={`px-4 sm:px-5 py-2 rounded-full text-sm font-medium transition-all ${dateFilter === key ? 'bg-orange-500 text-white shadow-sm shadow-orange-200' : 'text-gray-500 hover:text-gray-900'}`}
                                    >
                                        {label}
                                        <span className={`ml-1.5 text-[10px] ${dateFilter === key ? 'text-orange-100' : 'text-gray-400'}`}>{count}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Genre Filter (Only show when not in bookmark mode, or maybe keep it?) */}
                {!showBookmarkedOnly && (
                    <div className="mb-12 overflow-x-auto pb-4 scrollbar-hide">
                        <div className="flex gap-3 min-w-max">
                            <button
                                onClick={() => setSelectedGenre('all')}
                                className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 ${selectedGenre === 'all'
                                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-200'
                                    : 'bg-white text-gray-500 hover:bg-orange-50 hover:text-gray-900 border border-orange-100'
                                    }`}
                            >
                                All Events
                            </button>
                            {allGenres.map(genre => {
                                const count = getGenreCount(genre);
                                const icon = getGenreIcon(genre);
                                return (
                                    <button
                                        key={genre}
                                        onClick={() => setSelectedGenre(genre)}
                                        className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2 ${selectedGenre === genre
                                            ? 'bg-orange-500 text-white shadow-lg shadow-orange-200'
                                            : 'bg-white text-gray-500 hover:bg-orange-50 hover:text-gray-900 border border-orange-100'
                                            }`}
                                    >
                                        <span>{icon}</span>
                                        <span>{genre}</span>
                                        <span className={`ml-1 text-xs ${selectedGenre === genre ? 'text-orange-100' : 'text-gray-300'}`}>{count}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* 人気のイベント（閲覧数ランキング・デフォルト表示時のみ） */}
                {!showBookmarkedOnly && selectedGenre === 'all' && dateFilter === 'all' && !searchQuery && popularEvents.length >= 2 && (
                    <section className="mb-12">
                        <div className="mb-6 flex items-end justify-between border-b border-gray-200 pb-4">
                            <h2 className="text-3xl font-light text-gray-900">人気のイベント</h2>
                            <p className="text-sm text-gray-500 font-medium">よく見られている順</p>
                        </div>
                        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {popularEvents.map((event) => (
                                <EventCard
                                    key={`popular-${eventSlug(event)}`}
                                    event={event}
                                    isBookmarked={isBookmarked(event.url)}
                                    onToggleBookmark={() => toggleBookmark(event.url)}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* Results Count */}
                <div className="mb-8 flex items-end justify-between border-b border-gray-200 pb-4">
                    <h2 className="text-3xl font-light text-gray-900">
                        {showBookmarkedOnly ? 'My List' : (selectedGenre === 'all' ? '今後のイベント' : selectedGenre)}
                    </h2>
                    <p className="text-sm text-gray-500 font-medium">
                        {filteredEvents.length} events found
                    </p>
                </div>

                {/* Event Grid */}
                <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredEvents.length > 0 ? (
                        filteredEvents.map((event, index) => (
                            <EventCard
                                key={index}
                                event={event}
                                isBookmarked={isBookmarked(event.url)}
                                onToggleBookmark={() => toggleBookmark(event.url)}
                            />
                        ))
                    ) : (
                        <div className="col-span-full text-center py-24 bg-white rounded-3xl border border-gray-100 shadow-sm">
                            <div className="text-6xl mb-6 opacity-20">
                                {showBookmarkedOnly ? '💖' : '🔍'}
                            </div>
                            <p className="text-xl text-gray-400 font-light">
                                {showBookmarkedOnly
                                    ? 'まだ「行きたい！」イベントがありません。\n気になるイベントのハートマークを押して追加しましょう！'
                                    : 'No events found matching your criteria.'}
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <footer className="mt-24 pt-12 border-t border-gray-200 text-center pb-12">
                    <nav className="mb-10">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">ジャンル別に見る</p>
                        <div className="flex flex-wrap justify-center gap-2">
                            {allGenres.map((genre) => (
                                <a
                                    key={genre}
                                    href={`/genre/${encodeURIComponent(genre)}`}
                                    className="px-4 py-2 rounded-full text-xs font-medium bg-white text-gray-600 border border-gray-200 hover:bg-gray-100 hover:text-gray-900 transition-all"
                                >
                                    {getGenreIcon(genre)} {genre}
                                </a>
                            ))}
                        </div>
                    </nav>
                    <div className="mb-8 flex flex-wrap justify-center gap-x-6 gap-y-2">
                        <a href="/today" className="text-sm text-gray-500 hover:text-gray-900 transition-colors border-b border-transparent hover:border-gray-300 pb-0.5">
                            今日のイベント
                        </a>
                        <a href="/weekend" className="text-sm text-gray-500 hover:text-gray-900 transition-colors border-b border-transparent hover:border-gray-300 pb-0.5">
                            今週末のイベント
                        </a>
                        <a href="/past" className="text-sm text-gray-500 hover:text-gray-900 transition-colors border-b border-transparent hover:border-gray-300 pb-0.5">
                            過去のイベントを見る
                        </a>
                    </div>
                    <p className="text-gray-400 text-xs tracking-wider">
                        データ提供元: 和光市公式 / サンアゼリア / 和光市商工会 / 和光樹林公園 / 和光市図書館 / わぴあ / 号外NET 朝霞・和光 / 和光子育てネットワーク
                    </p>
                    <p className="text-gray-300 text-xs mt-4">
                        Last updated: {today.replaceAll('-', '/')}
                    </p>
                </footer>
            </div>
        </main>
    );
}
