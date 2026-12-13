import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Free Meditation Centers in Hyderabad & Telangana',
  description:
    'Find 30+ free Sahaja Yoga meditation centers in Hyderabad & Telangana. Filter classes by area, day, and morning or evening time for guided meditation.',
  path: '/centers',
  keywords: [
    'meditation centers Hyderabad',
    'meditation classes in Hyderabad',
    'free meditation classes in Hyderabad',
    'free meditation',
    'kundalini meditation Hyderabad',
    'chakra meditation Hyderabad',
    'Sahaja Yoga centers',
    'guided meditation Telangana',
  ],
});

export default function CentersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
