import { MetadataRoute } from 'next';
import { getAllEvents, eventSlug } from '@/lib/events';
import { getGenres } from '@/lib/genreMapping';

export default function sitemap(): MetadataRoute.Sitemap {
    const baseUrl = 'https://wakocityevent.vercel.app';
    const now = new Date();

    const staticPages: MetadataRoute.Sitemap = [
        {
            url: baseUrl,
            lastModified: now,
            changeFrequency: 'daily',
            priority: 1,
        },
        {
            url: `${baseUrl}/today`,
            lastModified: now,
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/weekend`,
            lastModified: now,
            changeFrequency: 'daily',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/past`,
            lastModified: now,
            changeFrequency: 'daily',
            priority: 0.8,
        },
    ];

    const genrePages: MetadataRoute.Sitemap = getGenres().map((genre) => ({
        url: `${baseUrl}/genre/${encodeURIComponent(genre)}`,
        lastModified: now,
        changeFrequency: 'daily' as const,
        priority: 0.7,
    }));

    const eventPages: MetadataRoute.Sitemap = getAllEvents().map((event) => ({
        url: `${baseUrl}/events/${eventSlug(event)}`,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: 0.6,
    }));

    return [...staticPages, ...genrePages, ...eventPages];
}
