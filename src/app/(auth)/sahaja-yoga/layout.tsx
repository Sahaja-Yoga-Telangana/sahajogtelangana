import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'What Is Sahaja Yoga Meditation? — Kundalini & Chakras',
  description:
    'Learn how Sahaja Yoga meditation awakens Kundalini effortlessly, balances 7 chakras, reduces stress (MRI/EEG verified), and stays 100% free.',
  path: '/sahaja-yoga',
  keywords: [
    'what is Sahaja Yoga',
    'Sahaja Yoga meditation',
    'kundalini meditation',
    'chakra meditation',
    'free meditation',
    'free meditation classes in Hyderabad',
    'self realization meditation',
  ],
});

export default function SahajaYogaLayout({ children }: { children: React.ReactNode }) {
  return children;
}
