import type { Metadata } from 'next';
import SeoJsonLd from '@/components/SeoJsonLd';
import { absoluteUrl, pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Free Meditation Events in Hyderabad & Telangana',
  description:
    'Explore upcoming free Sahaja Yoga meditation events, Self-Realization workshops, and collective programs across Hyderabad and Telangana.',
  path: '/events',
  keywords: [
    'meditation events Hyderabad',
    'free meditation workshop Hyderabad',
    'Sahaja Yoga programs Telangana',
    'guided meditation events near me',
    'free meditation classes in Hyderabad',
  ],
});

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SeoJsonLd
        json={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Free Meditation Events in Hyderabad & Telangana',
          url: absoluteUrl('/events'),
          isAccessibleForFree: true,
          about: ['Free Meditation Events', 'Sahaja Yoga', 'Hyderabad Meditation Programs'],
        }}
      />
      {children}
    </>
  );
}
