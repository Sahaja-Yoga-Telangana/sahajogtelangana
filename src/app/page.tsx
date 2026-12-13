import { getServerSession } from "next-auth";
import { authOptions } from "./api/auth/[...nextauth]/options";
import HomeClient from '@/components/HomeClient';
import EventBanner from '@/components/EventBanner';
import type { Metadata } from 'next';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import SeoJsonLd from '@/components/SeoJsonLd';
import { FOOTER_CONTACT_INFO, SOCIALS } from "../../constants";
import { connect } from "@/database/mongo.config";
import { Testimonial } from "@/models/Testimonial";
import { Event } from "@/models/Event";
import { audienceFilter, resolveAudience, stateFilter } from "@/lib/eventAccess";
import { DEFAULT_EVENT_STATE } from "@/lib/indianStates";
import { AppEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: 'Free Meditation Classes in Hyderabad — Sahaja Yoga Telangana',
  description:
    'Free Sahaja Yoga meditation, Kundalini awakening & chakra balancing in Hyderabad and Telangana. Try a 10-min guided session or visit 30+ free centers.',
  path: '/',
  keywords: [
    'meditation',
    'free meditation',
    'meditation classes in Hyderabad',
    'free meditation classes in Hyderabad',
    'meditation in Hyderabad',
    'kundalini meditation',
    'chakra meditation',
    'Sahaja Yoga Hyderabad',
    'Sahaja Yoga Telangana',
    'guided meditation Hyderabad',
    'self realization meditation',
  ],
});

export default async function Home() {
  const session = await getServerSession(authOptions);
  let bannerEvents: AppEvent[] = [];
  let testimonials: Array<{
    _id: string;
    name: string;
    city?: string;
    yearsInSahajaYoga?: string;
    experience: string;
  }> = [];

  try {
    await connect();
  } catch (error) {
    console.error("Error connecting while loading home page data:", error);
  }

  try {
    const currentDate = new Date();
    const viewerRole = (session as any)?.user?.role as string | undefined;
    const events = await Event.find({
      $and: [
        { isActive: true },
        {
          $or: [
            { endDate: { $gte: currentDate } },
            { endDate: { $exists: false }, date: { $gte: currentDate } },
            { endDate: null, date: { $gte: currentDate } },
          ],
        },
        stateFilter(DEFAULT_EVENT_STATE),
        audienceFilter(viewerRole),
      ].filter(Boolean) as Record<string, unknown>[],
    })
      .sort({ date: 1 })
      .limit(8)
      .lean();

    bannerEvents = events.map((event: any) => ({
      _id: event._id.toString(),
      title: event.title,
      description: event.description,
      date: event.date,
      endDate: event.endDate ?? null,
      time: event.time,
      location: event.location,
      googleMapLink: event.googleMapLink ?? '',
      contactDetails: event.contactDetails ?? '',
      priceBelow12: event.priceBelow12 ?? 1000,
      price12To24: event.price12To24 ?? 1800,
      price25AndAbove: event.price25AndAbove ?? 2600,
      image: event.image ?? '',
      qrImage: event.qrImage ?? '',
      isActive: event.isActive ?? true,
      audience: resolveAudience(event),
    }));
  } catch (error) {
    console.error("Error loading banner events:", error);
  }

  try {
    const result = await Testimonial.aggregate([
      { $match: { isApproved: true } },
      { $sample: { size: 4 } },
      {
        $project: {
          _id: { $toString: "$_id" },
          name: 1,
          city: 1,
          yearsInSahajaYoga: 1,
          experience: 1,
        },
      },
    ]);
    testimonials = result;
  } catch (error) {
    console.error("Error loading testimonials:", error);
  }

  const phone = FOOTER_CONTACT_INFO.links.find((l) => l.labelKey === 'footer.call_us')?.value || '';
  const email = FOOTER_CONTACT_INFO.links.find((l) => l.labelKey === 'footer.email')?.value || '';
  return (
    <>
      <SeoJsonLd
        json={[
          {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'Sahaja Yoga Telangana',
            url: absoluteUrl('/'),
            logo: absoluteUrl('/assets/images/logo.svg'),
            description:
              'Non-profit meditation collective offering 100% free Sahaja Yoga meditation classes, Kundalini awakening, and 7-chakra balancing across Hyderabad and Telangana.',
            sameAs: SOCIALS.links.map((s) => s.url),
            knowsAbout: [
              'Meditation',
              'Free Meditation',
              'Meditation Classes in Hyderabad',
              'Kundalini Meditation',
              'Chakra Meditation',
              'Self-Realization',
              'Sahaja Yoga',
            ],
            areaServed: ['Hyderabad', 'Telangana', 'India'],
            contactPoint: [
              {
                '@type': 'ContactPoint',
                telephone: phone,
                email,
                contactType: 'customer support',
                areaServed: 'IN-TG',
                availableLanguage: ['English', 'Telugu', 'Hindi'],
              },
            ],
          },
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Sahaja Yoga Telangana',
            url: absoluteUrl('/'),
            potentialAction: {
              '@type': 'SearchAction',
              target: `${absoluteUrl('/centers')}?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'Service',
            serviceType: 'Free Meditation Classes',
            name: 'Free Sahaja Yoga Meditation Classes in Hyderabad & Telangana',
            isAccessibleForFree: true,
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'INR',
              availability: 'https://schema.org/InStock',
            },
            provider: {
              '@type': 'Organization',
              name: 'Sahaja Yoga Telangana',
              url: absoluteUrl('/'),
            },
            areaServed: ['Hyderabad', 'Telangana'],
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'Are Sahaja Yoga meditation classes in Hyderabad free?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Yes. Sahaja Yoga meditation classes are offered 100% free of cost in Hyderabad and across Telangana, with zero fees or donations required.',
                },
              },
              {
                '@type': 'Question',
                name: 'Where can I attend meditation classes in Hyderabad?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'You can join weekly free sessions at 30+ Sahaja Yoga centers across Hyderabad including Gachibowli, Secunderabad, Kukatpally, Miyapur, Nizampet, Kondapur, and LB Nagar.',
                },
              },
              {
                '@type': 'Question',
                name: 'What is Kundalini meditation and is it safe for beginners?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'In Sahaja Yoga, Kundalini awakening (Self-Realization) is completely spontaneous, gentle, and safe—without forceful breathwork or strenuous postures.',
                },
              },
              {
                '@type': 'Question',
                name: 'How does Sahaja Yoga balance the 7 chakras?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'When the Kundalini rises naturally through the central channel (Sushumna Nadi), it clears and balances all seven chakras from Mooladhara to Sahasrara in just 10 minutes of daily meditation.',
                },
              },
              {
                '@type': 'Question',
                name: 'Do I need prior experience to join?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'No prior experience is required. Chair and floor seating are available, and sessions last 45 to 60 minutes.',
                },
              },
            ],
          },
        ]}
      />
      <EventBanner initialEvents={bannerEvents} />
      <HomeClient testimonials={testimonials} isLoggedIn={!!session} />
    </>
  );
}
