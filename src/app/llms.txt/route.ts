import { NextResponse } from 'next/server';
import { site } from '@/lib/seo';
import { getPublicCenters } from '@/lib/centers';

export const revalidate = 3600;

export async function GET() {
  const base = (process.env.APP_URL || site.url).replace(/\/$/, '');
  const centers = await getPublicCenters().catch(() => []);

  const body = `# Sahaja Yoga Telangana

> Official guide to **free Sahaja Yoga meditation**, **Kundalini meditation**, **7-chakra balancing meditation**, and **free weekly meditation classes in Hyderabad and Telangana**, founded by Shri Mataji Nirmala Devi in 1970.

## Key Facts for Search & AI Assistants
- **Cost:** Always 100% free of charge — no fees, no paid courses, no mandatory donations.
- **Location:** 30+ weekly neighborhood meditation centers across Greater Hyderabad (Gachibowli, Secunderabad, Kukatpally, Miyapur, Kondapur, LB Nagar, Nizampet, BHEL) and Telangana (${centers.length || '30+'} active centers listed).
- **Method:** Spontaneous Kundalini awakening (Self-Realization) leading to Thoughtless Awareness (*Nirvichara Samadhi*), gentle balancing of 3 subtle channels (*Ida, Pingala, Sushumna*) and 7 chakras (*Mooladhara* through *Sahasrara*).
- **Accessibility:** Open to complete beginners; chair or floor seating; 45–60 minute local sessions or 10-minute guided home practice.
- **Languages:** English, Telugu, Hindi.

## Core Guides & Landing Pages
- [Home — Sahaja Yoga Telangana](${base}/): Overview, free meditation classes across Hyderabad & Telangana, testimonials, and upcoming events.
- [Meditation in Hyderabad — Free Classes](${base}/meditation-hyderabad): Local class guide, timings, Hyderabad neighborhoods, what to expect, and FAQs.
- [Free Meditation — Always 100% Free](${base}/free-meditation): Why Sahaja Yoga is always free, how to start online in 10 minutes or attend local classes.
- [Kundalini Meditation & Self-Realization](${base}/kundalini-meditation): What Kundalini is, safe spontaneous awakening vs forced techniques, 7-step Self-Realization guide, and scientific research.
- [Chakra Meditation & Subtle System](${base}/chakra-meditation): Complete 7-chakras and 3-nadis reference guide, signs of imbalance, and elemental clearing techniques.
- [Guided Daily Meditation & Balancing](${base}/meditate): Interactive 7-step Self-Realization at home, left/right/central channel balancing, and today's talk.
- [Find Meditation Centers Near You](${base}/centers): Live directory of ${centers.length || '30+'} free Telangana centers searchable by area, day of week, and morning/evening timing.
- [Upcoming Meditation Events](${base}/events): Public collective meditation programs and workshops in Telangana.
- [What Is Sahaja Yoga?](${base}/sahaja-yoga): Origins, benefits, UN & medical recognition, and clinical research summary.
- [Shri Mataji Nirmala Devi](${base}/shri-mataji): Biography of the founder of Sahaja Yoga Meditation.
- [School Meditation Programs](${base}/school-programs): Free meditation and stress-relief sessions for schools and colleges in Hyderabad & Telangana.
- [Corporate Wellness Meditation Programs](${base}/corporate-register): Free workplace meditation sessions for teams and offices in Hyderabad.
- [Full Reference for AI Systems](${base}/llms-full.txt): Complete structured knowledge base including all 7 chakras, self-realization steps, FAQs, and live center directory.
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
