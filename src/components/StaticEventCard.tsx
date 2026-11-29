import React from 'react';
import Link from 'next/link';
import { getGenreIcon, type Event } from '@/lib/genreMapping';
import { eventSlug } from '@/lib/slug';
import { isNewEvent, relativeDateLabel } from '@/lib/freshness';

// サーバーコンポーネント専用の軽量カード（ジャンルページ・関連イベント用）
export function StaticEventCard({ event }: { event: Event }) {
    const date = new Date(event.date.replace(/\//g, '-'));
    const dateLabel = date.toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'short',
    });
    const image =
        event.imageUrl && /^https?:\/\//.test(event.imageUrl) ? event.imageUrl : null;

    return (
        <Link
            href={`/events/${eventSlug(event)}`}
            className="group block bg-white rounded-2xl overflow-hidden shadow-sm transition-all duration-500 hover:shadow-xl hover:-translate-y-1 h-full flex flex-col relative border border-orange-100/60"
        >
            <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
                {image ? (
                    <img
                        src={image}
                        alt={event.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-50 via-white to-emerald-50">
                        <span className="text-5xl opacity-50">{getGenreIcon(event.genre || 'その他')}</span>
                    </div>
                )}
                <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
                    <span className="bg-white/90 backdrop-blur-sm text-gray-900 text-[10px] font-bold px-2 py-1 rounded shadow-sm uppercase tracking-wider">
                        {event.source}
                    </span>
                    {isNewEvent(event) && (
                        <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded shadow-sm tracking-wider">
                            NEW
                        </span>
                    )}
                </div>
            </div>
            <div className="p-5 flex-grow flex flex-col">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1 flex items-center">
                    {dateLabel}
                    {relativeDateLabel(event.date) && (
                        <span className="ml-2 bg-orange-100 text-orange-600 text-[10px] font-bold px-1.5 py-0.5 rounded normal-case tracking-normal">
                            {relativeDateLabel(event.date)}
                        </span>
                    )}
                </p>
                <h3 className="text-base font-bold text-gray-900 leading-snug group-hover:text-gray-600 transition-colors line-clamp-2">
                    {event.title}
                </h3>
                <div className="mt-auto pt-4 flex flex-wrap gap-1">
                    {event.categories.slice(0, 2).map((category, index) => (
                        <span
                            key={index}
                            className="text-[10px] text-gray-500 bg-gray-50 px-2 py-1 rounded"
                        >
                            {category}
                        </span>
                    ))}
                </div>
            </div>
        </Link>
    );
}
