import type { Metadata } from 'next';
import Link from 'next/link';
import { FiArrowRight, FiCheckCircle, FiCompass, FiHeart, FiMapPin, FiUsers } from 'react-icons/fi';
import SeoJsonLd from '@/components/SeoJsonLd';
import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { getRequestLocale } from '@/lib/serverLocale';

export const dynamic = 'force-dynamic';

const content = {
  en: {
    seoTitle: 'Free Meditation Classes & Guided Sessions — Always 100% Free',
    seoDesc:
      'Join 100% free meditation classes in Hyderabad and online. No fees, no paid courses, no donations required—experience guided Sahaja Yoga Self-Realization today.',
    eyebrow: 'Non-Commercial Community Service',
    heroTitle: 'Free Meditation — Always 100% Free, For Everyone',
    heroBody:
      'Sahaja Yoga meditation has never charged a single rupee since its founding in 1970. Just as you cannot pay for a seed to sprout, inner peace and Self-Realization belong freely to every human being—online at home and across 30+ weekly centers in Hyderabad & Telangana.',
    ctaPrimary: 'Find a Free Center Near You',
    ctaGuided: 'Try Free 10-Min Guided Meditation',
    promiseEyebrow: 'Our Promise',
    promiseTitle: 'What “100% free meditation” truly means here',
    promiseFacts: [
      ['Zero Fees or Paid Tiers', 'No paid introductory courses, memberships, or advanced upgrade levels—ever.'],
      ['No Donation Pressure', 'Volunteers host every weekly session as pure community service.'],
      ['30+ Weekly Telangana Centers', 'Morning and evening batches in Hyderabad, Secunderabad, Gachibowli, Kukatpally, and districts.'],
      ['Open to Complete Beginners', 'Chair or floor seating; no special gear, mat, or prior background required.'],
    ],
    waysEyebrow: 'Three Ways to Start',
    waysTitle: 'Start free meditation today—at home, in person, or at work',
    ways: [
      {
        title: '1. Free 10-Minute Guided Meditation at Home',
        body: 'Follow our simple 7-step Self-Realization guide and subtle channel balancing anytime from a quiet corner at home.',
        href: '/meditate',
        cta: 'Start Guided Session',
      },
      {
        title: '2. Free Weekly Meditation Classes in Hyderabad',
        body: 'Visit a nearby community center in Gachibowli, Secunderabad, Miyapur, Kukatpally, LB Nagar, or across Telangana.',
        href: '/meditation-hyderabad',
        cta: 'Explore Hyderabad Classes',
      },
      {
        title: '3. Free Sessions for Schools & Workplaces',
        body: 'Invite our volunteer team for a complimentary 45-minute stress-relief and focus workshop for your students or employees.',
        href: '/corporate-register',
        cta: 'Request a Free Program',
      },
    ],
    whyEyebrow: 'Why Free?',
    whyTitle: 'Why meditation cannot be sold',
    whyBody:
      'Founder Shri Mataji Nirmala Devi taught that awakening your inner Kundalini energy is a living spiritual birthright, not a commercial product. Practicing together in community keeps the experience pure, welcoming, and accessible to students, working professionals, homemakers, and seniors alike.',
    faqEyebrow: 'Common Questions',
    faqTitle: 'Free Meditation FAQs',
    faqs: [
      [
        'Is Sahaja Yoga really 100% free—even after the first class?',
        'Yes. Not only is the introductory class free, every ongoing weekly session, follow-up workshop, and subtle-system guidance is always completely free.',
      ],
      [
        'Where can I attend free meditation classes in Hyderabad?',
        'We conduct free weekly classes in over 30 locations across Greater Hyderabad including Gachibowli, Secunderabad, Kukatpally, Kondapur, Miyapur, Nizampet, BHEL, and LB Nagar.',
      ],
      [
        'Can I try free Kundalini and chakra meditation online first?',
        'Yes. Visit our Guided Meditation, Kundalini Meditation, or Chakra Meditation pages to experience Self-Realization at home in just 10 minutes.',
      ],
    ],
    relatedTitle: 'Explore free guides',
    relatedLinks: [
      ['Browse 30+ Free Telangana Centers', '/centers'],
      ['Meditation in Hyderabad Guide', '/meditation-hyderabad'],
      ['10-Min Guided Meditation', '/meditate'],
      ['Kundalini Meditation Guide', '/kundalini-meditation'],
      ['Chakra Meditation Guide', '/chakra-meditation'],
    ],
  },
  te: {
    seoTitle: 'ఉచిత ధ్యాన తరగతులు & మార్గదర్శిత సెషన్లు — ఎల్లప్పుడూ 100% ఉచితం',
    seoDesc:
      'హైదరాబాద్‌లో మరియు ఆన్‌లైన్‌లో 100% ఉచిత సహజ యోగ ధ్యాన తరగతుల్లో చేరండి. ఎటువంటి రుసుము లేదా విరాళాలు లేకుండా అంతర శాంతిని అనుభవించండి.',
    eyebrow: 'నిస్వార్థ సామాజిక సేవ',
    heroTitle: 'ఉచిత ధ్యానం — ఎల్లప్పుడూ అందరికీ 100% ఉచితం',
    heroBody:
      '1970 నుండి సహజ యోగ ధ్యానానికి ఎప్పుడూ ఒక్క రూపాయి కూడా వసూలు చేయలేదు. అంతర శాంతి మరియు స్వీయ సాక్షాత్కారం ప్రతి మానవుని జన్మహక్కు—హైదరాబాద్ మరియు తెలంగాణ అంతటా 30+ కేంద్రాలలో ఉచితంగా అందుబాటులో ఉంది.',
    ctaPrimary: 'సమీప ఉచిత కేంద్రాన్ని కనుగొనండి',
    ctaGuided: 'ఉచిత 10 నిమిషాల ధ్యానం ప్రయత్నించండి',
    promiseEyebrow: 'మా వాగ్దానం',
    promiseTitle: '100% ఉచిత ధ్యానం అంటే మా వద్ద అర్థం',
    promiseFacts: [
      ['ఎలాంటి రుసుములు లేవు', 'కోర్సు ఫీజులు, సభ్యత్వాలు లేదా చెల్లింపు స్థాయిలు ఎన్నడూ ఉండవు.'],
      ['విరాళాల ఒత్తిడి లేదు', 'వాలంటీర్లు అంతర శాంతి సేవగా ఈ తరగతులను నిర్వహిస్తారు.'],
      ['30+ తెలంగాణ కేంద్రాలు', 'హైదరాబాద్, సికింద్రాబాద్, గచ్చిబౌలి, కూకట్‌పల్లి మరియు జిల్లాలలో వారాంత సెషన్లు.'],
      ['కొత్తవారికి అనుకూలం', 'కుర్చీ లేదా నేల ఆసనం; ముందస్తు అనుభవం అవసరం లేదు.'],
    ],
    waysEyebrow: 'ప్రారంభించే మూడు మార్గాలు',
    waysTitle: 'ఇంట్లో, కేంద్రంలో లేదా కార్యాలయంలో ఈరోజే ప్రారంభించండి',
    ways: [
      {
        title: '1. ఇంట్లో ఉచిత 10-నిమిషాల మార్గదర్శిత ధ్యానం',
        body: 'మా 7-దశల స్వీయ సాక్షాత్కార మార్గదర్శితో ఇంట్లోనే ఎప్పుడైనా ప్రశాంతంగా సాధన చేయండి.',
        href: '/meditate',
        cta: 'ధ్యానం ప్రారంభించండి',
      },
      {
        title: '2. హైదరాబాద్‌లో ఉచిత వారాంత తరగతులు',
        body: 'గచ్చిబౌలి, సికింద్రాబాద్, మియాపూర్, కూకట్‌పల్లి, ఎల్‌బీ నగర్ వంటి సమీప కేంద్రాలను సందర్శించండి.',
        href: '/meditation-hyderabad',
        cta: 'హైదరాబాద్ తరగతులు చూడండి',
      },
      {
        title: '3. పాఠశాలలు & సంస్థలకు ఉచిత సెషన్లు',
        body: 'విద్యార్థులు మరియు ఉద్యోగుల కోసం ఉచిత 45-నిమిషాల ఒత్తిడి నివారణ వర్క్‌షాప్ కోసం అభ్యర్థించండి.',
        href: '/corporate-register',
        cta: 'ఉచిత ప్రోగ్రామ్ అభ్యర్థించండి',
      },
    ],
    whyEyebrow: 'ఉచితంగా ఎందుకు?',
    whyTitle: 'ధ్యానాన్ని విక్రయించలేము',
    whyBody:
      'కుండలిని జాగృతి అనేది జీవవంతమైన ఆధ్యాత్మిక ప్రక్రియ అని శ్రీ మాతాజీ నిర్మలా దేవి బోధించారు. అందుకే విద్యార్థుల నుండి వృద్ధుల వరకు అందరికీ ఈ అనుభూతి ఎల్లప్పుడూ ఉచితంగా అందించబడుతుంది.',
    faqEyebrow: 'సాధారణ ప్రశ్నలు',
    faqTitle: 'ఉచిత ధ్యానం — తరచుగా అడిగే ప్రశ్నలు',
    faqs: [
      [
        'మొదటి తరగతి తర్వాత కూడా సహజ యోగ ఉచితమేనా?',
        'అవును. మొదటి సెషన్ మాత్రమే కాదు, అన్ని వారాంత తరగతులు మరియు మార్గదర్శనం ఎల్లప్పుడూ పూర్తిగా ఉచితం.',
      ],
      [
        'హైదరాబాద్‌లో ఉచిత ధ్యాన తరగతులకు ఎక్కడ వెళ్లాలి?',
        'గచ్చిబౌలి, సికింద్రాబాద్, కూకట్‌పల్లి, కొండాపూర్, మియాపూర్, నిజాంపేట్, BHEL, ఎల్‌బీ నగర్ సహా 30+ ప్రాంతాలలో తరగతులు జరుగుతాయి.',
      ],
      [
        'ముందుగా ఆన్‌లైన్‌లో కుండలిని మరియు చక్ర ధ్యానం ప్రయత్నించవచ్చా?',
        'అవును. మా Guided Meditation, Kundalini Meditation, Chakra Meditation పేజీలలో 10 నిమిషాల్లో ఉచితంగా ప్రయత్నించవచ్చు.',
      ],
    ],
    relatedTitle: 'ఉచిత మార్గదర్శులు',
    relatedLinks: [
      ['30+ ఉచిత తెలంగాణ కేంద్రాలను చూడండి', '/centers'],
      ['హైదరాబాద్‌లో ధ్యానం మార్గదర్శి', '/meditation-hyderabad'],
      ['10-నిమిషాల మార్గదర్శిత ధ్యానం', '/meditate'],
      ['కుండలిని ధ్యానం మార్గదర్శి', '/kundalini-meditation'],
      ['చక్ర ధ్యానం మార్గదర్శి', '/chakra-meditation'],
    ],
  },
} as const;

const WAY_ICONS = [FiCompass, FiMapPin, FiUsers];

export const metadata: Metadata = pageMetadata({
  title: 'Free Meditation Classes & Online Guided Practice',
  description:
    '100% free meditation in Hyderabad and online. Guided Self-Realization, Kundalini meditation, and 7-chakra balancing with zero fees or donations.',
  path: '/free-meditation',
  keywords: [
    'free meditation',
    'free meditation classes',
    'free meditation classes in hyderabad',
    'free guided meditation',
    'free online meditation',
    'free meditation near me',
    'kundalini meditation free',
    'chakra meditation free',
  ],
});

export default function FreeMeditationPage() {
  const locale = getRequestLocale();
  const copy = content[locale];
  const pageUrl = absoluteUrl('/free-meditation');

  return (
    <div className="bg-[color:var(--bg)]">
      <SeoJsonLd
        json={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: copy.seoTitle,
            description: copy.seoDesc,
            url: pageUrl,
            isAccessibleForFree: true,
            mainEntity: {
              '@type': 'Service',
              serviceType: 'Free Meditation Classes',
              name: 'Free Sahaja Yoga Meditation Classes in Hyderabad & Online',
              isAccessibleForFree: true,
              areaServed: ['Hyderabad', 'Telangana', 'India'],
              provider: { '@type': 'Organization', name: 'Sahaja Yoga Telangana', url: absoluteUrl('/') },
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'INR',
                availability: 'https://schema.org/InStock',
              },
            },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: copy.faqs.map(([question, answer]) => ({
              '@type': 'Question',
              name: question,
              acceptedAnswer: { '@type': 'Answer', text: answer },
            })),
          },
          {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: 'Free Meditation', item: pageUrl },
            ],
          },
        ]}
      />

      {/* HERO */}
      <section className="wash-dawn border-b border-[color:var(--border)]">
        <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-[var(--gutter)] py-10 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 lg:py-20">
          <div>
            <p className="eyebrow">{copy.eyebrow}</p>
            <h1 className="mt-3 font-display text-[clamp(26px,3.4vw,40px)] leading-[1.12] tracking-[-0.02em] text-[color:var(--ink)]">
              {copy.heroTitle}
            </h1>
            <p className="mt-4 max-w-xl text-[15.5px] leading-[1.75] text-[color:var(--muted)] md:text-[17px]">
              {copy.heroBody}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/centers" className="btn btn-primary btn-sm">
                <FiMapPin className="h-4 w-4" aria-hidden="true" />
                <span>{copy.ctaPrimary}</span>
              </Link>
              <Link href="/meditate" className="btn btn-secondary btn-sm">
                <span>{copy.ctaGuided}</span>
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <aside className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm sm:p-7">
            <p className="eyebrow">{copy.promiseEyebrow}</p>
            <h2 className="mt-2 font-display text-xl font-semibold text-[color:var(--ink)]">{copy.promiseTitle}</h2>
            <dl className="mt-5 divide-y divide-[color:var(--border)]">
              {copy.promiseFacts.map(([label, desc]) => (
                <div key={label} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <FiCheckCircle className="mt-1 h-4 w-4 shrink-0 text-[color:var(--accent)]" aria-hidden="true" />
                  <div>
                    <dt className="text-sm font-semibold text-[color:var(--ink)]">{label}</dt>
                    <dd className="mt-0.5 text-sm leading-relaxed text-[color:var(--muted)]">{desc}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>

      {/* THREE WAYS */}
      <section className="border-b border-[color:var(--border)] bg-[color:var(--bg)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.waysEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(24px,2.8vw,32px)] leading-[1.2] text-[color:var(--ink)]">
              {copy.waysTitle}
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.ways.map((way, idx) => {
              const Icon = WAY_ICONS[idx % WAY_ICONS.length];
              return (
                <article
                  key={way.title}
                  className="flex h-full flex-col rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold text-[color:var(--ink)]">{way.title}</h3>
                  <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-[color:var(--muted)]">{way.body}</p>
                  <div className="mt-5 pt-4 border-t border-[color:var(--border)]">
                    <Link href={way.href} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[color:var(--primary)] hover:underline">
                      <span>{way.cta}</span>
                      <FiArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-10 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface-2)] p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <FiHeart className="mt-1 h-5 w-5 shrink-0 text-[color:var(--accent)]" aria-hidden="true" />
              <div>
                <p className="eyebrow">{copy.whyEyebrow}</p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[color:var(--ink)]">{copy.whyTitle}</h2>
                <p className="mt-2.5 max-w-3xl text-[15.5px] leading-[1.8] text-[color:var(--muted)]">{copy.whyBody}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + RELATED */}
      <section className="bg-[color:var(--bg)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-[var(--gutter)] lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-12">
          <div>
            <p className="eyebrow">{copy.faqEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(24px,2.8vw,32px)] leading-[1.2] text-[color:var(--ink)]">
              {copy.faqTitle}
            </h2>
            <div className="mt-6 divide-y divide-[color:var(--border)] rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] px-6 py-2">
              {copy.faqs.map(([question, answer]) => (
                <div key={question} className="py-5">
                  <h3 className="text-base font-semibold text-[color:var(--ink)]">{question}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)] sm:text-[15px]">{answer}</p>
                </div>
              ))}
            </div>
          </div>

          <aside className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm sm:p-7">
            <h2 className="font-display text-2xl font-semibold text-[color:var(--ink)]">{copy.relatedTitle}</h2>
            <div className="mt-5 flex flex-col gap-3">
              {copy.relatedLinks.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--bg)] px-4 py-3 text-sm font-semibold text-[color:var(--ink)] transition-colors hover:border-[color:var(--primary)] hover:bg-[color:var(--surface-2)]"
                >
                  <span>{label}</span>
                  <FiArrowRight className="h-4 w-4 shrink-0 text-[color:var(--primary)]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
