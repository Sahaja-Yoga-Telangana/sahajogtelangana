import type { Metadata } from 'next';
import Env from '@/config/env';

function getHostname(url: string) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

const productionHosts = new Set(['www.sahajayogatelangana.org', 'sahajayogatelangana.org']);
const appHostname = getHostname(Env.APP_URL || 'https://www.sahajayogatelangana.org');

export const shouldAllowIndexing =
  process.env.BLOCK_ROBOTS === 'true'
    ? false
    : process.env.ALLOW_ROBOTS === 'true'
      ? true
      : process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production'
        ? false
        : productionHosts.has(appHostname);

export const site = {
  name: 'Sahaja Yoga Telangana',
  shortName: 'Sahaja Yoga',
  description:
    'Official website of Sahaja Yoga Telangana: free meditation classes in Hyderabad and across Telangana, guided Kundalini awakening, 7-chakra balancing meditation, and local weekly centers.',
  url: Env.APP_URL || 'https://www.sahajayogatelangana.org',
  locale: 'en_IN',
  twitter: '@sahajayoga',
  ogImage: '/assets/images/sahaja.jpg',
  logo: '/assets/images/logo.svg',
  keywords: [
    'meditation',
    'free meditation',
    'meditation classes in Hyderabad',
    'free meditation classes in Hyderabad',
    'meditation in Hyderabad',
    'kundalini meditation',
    'kundalini awakening meditation',
    'chakra meditation',
    '7 chakras meditation',
    'chakra balancing meditation',
    'Sahaja Yoga',
    'Sahaja Yoga Telangana',
    'Sahaja Yoga Hyderabad',
    'self realization meditation',
    'guided meditation Hyderabad',
    'meditation centers in Hyderabad',
  ],
};

export const INDEXING_ROBOTS: Metadata['robots'] = shouldAllowIndexing
  ? {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-snippet': -1,
        'max-image-preview': 'large',
        'max-video-preview': -1,
      },
    }
  : {
      index: false,
      follow: false,
    };

export function absoluteUrl(path: string = ''): string {
  const base = site.url?.replace(/\/$/, '') || '';
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

export function defaultMetadata(overrides?: Metadata): Metadata {
  const metadataBase = new URL(site.url);
  const base: Metadata = {
    metadataBase,
    applicationName: site.name,
    title: {
      default: `${site.name} — Meditation & Events` ,
      template: `%s | ${site.name}`,
    },
    description: site.description,
    keywords: site.keywords,
    alternates: {
      canonical: site.url,
    },
    openGraph: {
      type: 'website',
      locale: site.locale,
      url: site.url,
      siteName: site.name,
      title: `${site.name} — Meditation & Events`,
      description: site.description,
      images: [{ url: site.ogImage, width: 1200, height: 630, alt: site.name }],
    },
    twitter: {
      card: 'summary_large_image',
      site: site.twitter,
      creator: site.twitter,
      title: `${site.name} — Meditation & Events`,
      description: site.description,
      images: [site.ogImage],
    },
    robots: INDEXING_ROBOTS,
    icons: {
      icon: '/favicon.ico',
    },
  };
  return { ...base, ...overrides };
}

export function pageMetadata({
  title,
  description,
  path,
  image,
  noindex,
  keywords,
}: {
  title: string;
  description: string;
  path?: string;
  image?: string;
  noindex?: boolean;
  keywords?: string[];
}): Metadata {
  const url = absoluteUrl(path || '');
  const ogImage = image || site.ogImage;
  return {
    title,
    description,
    keywords: keywords || site.keywords,
    alternates: { canonical: url },
    openGraph: {
      url,
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
      siteName: site.name,
      type: 'website',
      locale: site.locale,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
      site: site.twitter,
      creator: site.twitter,
    },
    robots:
      noindex || !shouldAllowIndexing
        ? { index: false, follow: false }
        : INDEXING_ROBOTS,
  };
}
