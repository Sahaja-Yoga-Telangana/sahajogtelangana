import type { MetadataRoute } from 'next';
import { shouldAllowIndexing, site } from '@/lib/seo';

const PRIVATE_DISALLOW = [
  '/admin',
  '/admin/*',
  '/api/',
  '/dashboard',
  '/dashboard/*',
  '/profile',
  '/pay/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/magic-link',
  '/link-phone',
  '/auth/',
  '/add-seeker',
  '/invite/',
  '/download-receipt',
  '/delete-account',
  '/volunteer-screening',
];

const AI_SEARCH_BOTS = [
  'OAI-SearchBot',
  'GPTBot',
  'ChatGPT-User',
  'PerplexityBot',
  'ClaudeBot',
  'Claude-Web',
  'Google-Extended',
  'Applebot-Extended',
  'bingbot',
];

export default function robots(): MetadataRoute.Robots {
  const base = (site.url || 'https://www.sahajayogatelangana.org').replace(/\/$/, '');
  if (!shouldAllowIndexing) {
    return {
      rules: [
        {
          userAgent: '*',
          disallow: '/',
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/llms.txt', '/llms-full.txt'],
        disallow: PRIVATE_DISALLOW,
      },
      ...AI_SEARCH_BOTS.map((userAgent) => ({
        userAgent,
        allow: ['/', '/llms.txt', '/llms-full.txt'],
        disallow: PRIVATE_DISALLOW,
      })),
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
