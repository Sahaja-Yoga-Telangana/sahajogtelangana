import type { MetadataRoute } from 'next';
import { site } from '@/lib/seo';
import { centerSlug, getPublicCenters } from '@/lib/centers';
import { connect } from '@/database/mongo.config';
import { Event } from '@/models/Event';
import { audienceFilter, stateFilter } from '@/lib/eventAccess';
import { DEFAULT_EVENT_STATE } from '@/lib/indianStates';

export const revalidate = 3600;

async function getPublicEvents() {
  try {
    await connect();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const events = await Event.find({
      $and: [
        { isActive: true },
        {
          $or: [
            { endDate: { $gte: today } },
            { endDate: { $exists: false }, date: { $gte: today } },
            { endDate: null, date: { $gte: today } },
          ],
        },
        stateFilter(DEFAULT_EVENT_STATE),
        audienceFilter(undefined),
      ].filter(Boolean) as Record<string, unknown>[],
    })
      .select('_id updatedAt')
      .sort({ date: 1 })
      .limit(100)
      .lean();

    return Array.isArray(events) ? events : [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.APP_URL || site.url).replace(/\/$/, '');

  const staticUrls: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${base}/meditation-hyderabad`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/free-meditation`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/kundalini-meditation`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/chakra-meditation`, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${base}/meditate`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/centers`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${base}/events`, changeFrequency: 'daily', priority: 0.85 },
    { url: `${base}/sahaja-yoga`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/shri-mataji`, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${base}/school-programs`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/corporate-register`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${base}/contact-us`, changeFrequency: 'yearly', priority: 0.6 },
    { url: `${base}/privacy-policy`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/delete-account`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/delete-data`, changeFrequency: 'monthly', priority: 0.5 },
  ];

  const [centers, events] = await Promise.all([
    getPublicCenters().catch(() => []),
    getPublicEvents(),
  ]);

  const centerUrls: MetadataRoute.Sitemap = centers.map((center) => ({
    url: `${base}/centers/${centerSlug(center)}`,
    lastModified: center.createdAt ? new Date(center.createdAt) : undefined,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const eventUrls: MetadataRoute.Sitemap = events.map((e: any) => ({
    url: `${base}/register-event/${String(e._id)}`,
    lastModified: e.updatedAt ? new Date(e.updatedAt) : undefined,
    changeFrequency: 'weekly',
    priority: 0.75,
  }));

  return [...staticUrls, ...centerUrls, ...eventUrls];
}
