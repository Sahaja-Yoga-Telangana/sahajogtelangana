import type { Metadata } from 'next';
import Link from 'next/link';
import { FiArrowRight, FiCheckCircle, FiClock, FiCompass, FiHeart, FiMapPin } from 'react-icons/fi';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import SeoJsonLd from '@/components/SeoJsonLd';
import { getRequestLocale } from '@/lib/serverLocale';

const content = {
  en: {
    seoName: 'Meditation in Hyderabad — Free Sahaja Yoga Classes',
    eyebrow: 'Hyderabad & Telangana',
    heroTitle: 'Meditation in Hyderabad',
    heroBody:
      'Sahaja Yoga Telangana offers free, beginner-friendly meditation classes across Hyderabad. Join a welcoming weekly session near your neighborhood to experience inner silence, stress relief, and Self-Realization.',
    ctaPrimary: 'Find a Hyderabad Center',
    ctaMeditate: 'Try 10-Min Guided Meditation',
    ctaSecondary: 'Contact Us',
    glanceEyebrow: 'At a Glance',
    glanceTitle: 'Free local sessions open to everyone',
    glanceFacts: [
      ['30+ Centers', 'Weekly in-person classes across Greater Hyderabad & Telangana'],
      ['100% Free', 'Always non-commercial — no fees, subscriptions, or donations required'],
      ['Flexible Timings', 'Morning (10:30 AM+) and Evening (5:00–7:00 PM) weekday & weekend batches'],
      ['No Prior Experience', 'Chair or floor seating; guided step by step for first-time visitors'],
    ],
    pillarsEyebrow: 'Why Attend In Person',
    pillarsTitle: 'Calm, practical, and supportive for beginners',
    cards: [
      [
        'Always Free Classes',
        'Sahaja Yoga is never charged for. Volunteers lead relaxed weekly sessions purely as community service for anyone seeking inner peace.',
      ],
      [
        '30+ Local Neighborhoods',
        'Attend convenient centers near Gachibowli, Secunderabad, Kukatpally, Miyapur, Nizampet, LB Nagar, and beyond.',
      ],
      [
        'Guided Self-Realization',
        'Learn how to settle your attention into thoughtless awareness, clear daily mental fatigue, and keep a simple 10-minute home practice.',
      ],
    ],
    expectEyebrow: 'What to Expect',
    expectTitle: 'Your first session in four easy steps',
    expectSteps: [
      ['Arrive calmly 5 minutes early', 'No special clothing or equipment needed—just sit comfortably in a chair or on the floor.'],
      ['Short introduction & Self-Realization', 'A volunteer gently guides your first experience of Kundalini awakening with eyes closed.'],
      ['Group silence & balancing', 'Notice how much easier it is to experience mental quiet when meditating together.'],
      ['Open Q&A & simple home tips', 'Ask any question openly and learn quick balancing techniques for mornings or after work.'],
    ],
    areasEyebrow: 'Popular Locations',
    areasTitle: 'Jump to centers by area',
    areasBody: 'Filter 30+ Telangana centers by neighborhood, day of the week, or morning/evening timing.',
    areas: ['Gachibowli', 'Secunderabad', 'Kukatpally', 'Miyapur', 'LB Nagar', 'Nizampet', 'Kondapur', 'BHEL'],
    browseAll: 'Browse all centers & timings',
    faqEyebrow: 'Common Questions',
    faqTitle: 'Frequently Asked Questions',
    exploreTitle: 'Plan your next step',
    exploreLinks: [
      ['Browse Hyderabad centers by day & time', '/centers'],
      ['Try the 10-minute meditation & Self-Realization guide', '/meditate'],
      ['Kundalini meditation & safe awakening guide', '/kundalini-meditation'],
      ['Chakra meditation & 7-chakra balance', '/chakra-meditation'],
      ['Why Sahaja Yoga is always 100% free', '/free-meditation'],
      ['See upcoming collective programs & events', '/events'],
      ['Request a session or ask a question', '/contact-us'],
    ],
    faqs: [
      ['Are Sahaja Yoga classes in Hyderabad free?', 'Yes. Sahaja Yoga meditation classes are offered 100% free of cost across Hyderabad and Telangana.'],
      ['Do I need prior meditation experience?', 'No. Every session is beginner-friendly and guided step by step from the basics.'],
      ['How do I find the nearest meditation center?', 'Visit the Centers page to filter all locations by neighborhood, day of week, and morning or evening time.'],
      ['Do I have to sit on the floor?', 'Not at all. Chair seating is available at centers and works equally well for meditation.'],
      ['How long is a typical session?', 'Most weekly sessions last 45 to 60 minutes, including guided meditation and open questions.'],
    ],
  },
  te: {
    seoName: 'హైదరాబాద్‌లో ధ్యానం — ఉచిత సహజ యోగ తరగతులు',
    eyebrow: 'హైదరాబాద్ & తెలంగాణ',
    heroTitle: 'హైదరాబాద్‌లో ధ్యానం',
    heroBody:
      'సహజ యోగ తెలంగాణ హైదరాబాద్ అంతటా ఉచిత, ప్రారంభికులకు అనుకూలమైన ధ్యాన తరగతులను అందిస్తోంది. అంతర నిశ్శబ్దం, ఒత్తిడి ఉపశమనం, స్వీయ సాక్షాత్కారాన్ని అనుభవించేందుకు మీ సమీప వారాంత సెషన్లలో చేరండి.',
    ctaPrimary: 'హైదరాబాద్ కేంద్రాలను కనుగొనండి',
    ctaMeditate: '10 నిమిషాల ధ్యానం ప్రయత్నించండి',
    ctaSecondary: 'మమ్మల్ని సంప్రదించండి',
    glanceEyebrow: 'ముఖ్యాంశాలు',
    glanceTitle: 'అందరికీ తెరిచి ఉండే ఉచిత స్థానిక సెషన్లు',
    glanceFacts: [
      ['30+ కేంద్రాలు', 'గ్రేటర్ హైదరాబాద్ మరియు తెలంగాణ అంతటా వారాంత ప్రత్యక్ష తరగతులు'],
      ['100% ఉచితం', 'వాణిజ్యరహితం — ఎటువంటి రుసుములు లేదా విరాళాలు లేవు'],
      ['అనువైన సమయాలు', 'ఉదయం (10:30 AM+) మరియు సాయంత్రం (5:00–7:00 PM) బ్యాచ్‌లు'],
      ['ముందస్తు అనుభవం అవసరం లేదు', 'కుర్చీ లేదా నేల ఆసనం; కొత్తవారికి దశలవారీ మార్గదర్శనం'],
    ],
    pillarsEyebrow: 'ప్రత్యక్ష సాధన ఎందుకు',
    pillarsTitle: 'ప్రారంభికులకు ప్రశాంతమైన, సులభమైన వాతావరణం',
    cards: [
      [
        'ఎల్లప్పుడూ ఉచిత తరగతులు',
        'సహజ యోగ ఎప్పుడూ ఉచితం. అంతర శాంతిని కోరే వారందరికీ సేవగా వాలంటీర్లు ప్రశాంతమైన సెషన్లను నిర్వహిస్తారు.',
      ],
      [
        '30+ స్థానిక ప్రాంతాలు',
        'గచ్చిబౌలి, సికింద్రాబాద్, కూకట్‌పల్లి, మియాపూర్, నిజాంపేట్, ఎల్‌బీ నగర్ వంటి అనేక ప్రాంతాల్లో కేంద్రాలు ఉన్నాయి.',
      ],
      [
        'మార్గదర్శిత స్వీయ సాక్షాత్కారం',
        'నిర్విచార స్థితిలో నిలవడం, రోజువారీ అలసటను తొలగించుకోవడం, ఇంట్లో 10 నిమిషాల సాధన చేయడం నేర్చుకోండి.',
      ],
    ],
    expectEyebrow: 'మీరు ఏమి ఆశించవచ్చు',
    expectTitle: 'నాలుగు సులభ దశల్లో మీ మొదటి సెషన్',
    expectSteps: [
      ['5 నిమిషాలు ముందుగా ప్రశాంతంగా చేరుకోండి', 'ప్రత్యేక దుస్తులు లేదా సామగ్రి అవసరం లేదు — కుర్చీలో లేదా నేలపై సౌకర్యవంతంగా కూర్చోండి.'],
      ['చిన్న పరిచయం & స్వీయ సాక్షాత్కారం', 'వాలంటీర్ కళ్లు మూసుకుని కుండలిని జాగృతి యొక్క మొదటి అనుభూతిని మృదువుగా మార్గదర్శనం చేస్తారు.'],
      ['సామూహిక నిశ్శబ్దం & సమతుల్యత', 'సమూహంలో కలిసి ధ్యానం చేయడం వల్ల మనస్సు ఎంత సులభంగా ప్రశాంతమవుతుందో అనుభవించండి.'],
      ['ప్రశ్నలు & ఇంటి చిట్కాలు', 'సందేహాలను అడిగి, ఉదయం లేదా సాయంత్రం ఇంట్లో చేయగల సులభ సమతుల్య పద్ధతులు నేర్చుకోండి.'],
    ],
    areasEyebrow: 'ప్రముఖ ప్రాంతాలు',
    areasTitle: 'ప్రాంతం వారీగా కేంద్రాలను చూడండి',
    areasBody: 'ప్రాంతం, రోజు లేదా ఉదయం/సాయంత్రం సమయాల ప్రకారం 30+ తెలంగాణ కేంద్రాలను ఫిల్టర్ చేయండి.',
    areas: ['Gachibowli', 'Secunderabad', 'Kukatpally', 'Miyapur', 'LB Nagar', 'Nizampet', 'Kondapur', 'BHEL'],
    browseAll: 'అన్ని కేంద్రాలు & సమయాలను చూడండి',
    faqEyebrow: 'సాధారణ ప్రశ్నలు',
    faqTitle: 'తరచుగా అడిగే ప్రశ్నలు',
    exploreTitle: 'మీ తదుపరి అడుగు',
    exploreLinks: [
      ['రోజు & సమయం వారీగా హైదరాబాద్ కేంద్రాలను చూడండి', '/centers'],
      ['10 నిమిషాల ధ్యానం & సాక్షాత్కార మార్గదర్శిని చూడండి', '/meditate'],
      ['కుండలిని ధ్యానం & సురక్షిత జాగృతి మార్గదర్శి', '/kundalini-meditation'],
      ['చక్ర ధ్యానం & 7 చక్రాల సమతుల్యత', '/chakra-meditation'],
      ['సహజ యోగ ఎందుకు ఎల్లప్పుడూ ఉచితం', '/free-meditation'],
      ['రాబోయే సామూహిక కార్యక్రమాలను చూడండి', '/events'],
      ['సెషన్ కోసం అభ్యర్థించండి లేదా సంప్రదించండి', '/contact-us'],
    ],
    faqs: [
      ['హైదరాబాద్‌లో సహజ యోగ తరగతులు ఉచితమేనా?', 'అవును. హైదరాబాద్ మరియు తెలంగాణ అంతటా సహజ యోగ తరగతులు పూర్తిగా ఉచితం.'],
      ['నాకు ముందస్తు అనుభవం అవసరమా?', 'లేదు. ప్రతి సెషన్ ప్రారంభికుల కోసం ప్రాథమిక స్థాయి నుండి మార్గదర్శనం చేయబడుతుంది.'],
      ['నా దగ్గరలోని ధ్యాన కేంద్రాన్ని ఎలా కనుగొనాలి?', 'ప్రాంతం, రోజు, సమయం ప్రకారం అన్ని స్థలాలను ఫిల్టర్ చేయడానికి Centers పేజీని చూడండి.'],
      ['నేలపైనే కూర్చోవాలా?', 'అవసరం లేదు. కేంద్రాలలో కుర్చీలు అందుబాటులో ఉంటాయి; కుర్చీలో కూర్చుని ధ్యానం చేయవచ్చు.'],
      ['సాధారణంగా సెషన్ ఎంతసేపు ఉంటుంది?', 'చాలా వారాంత సెషన్లు మార్గదర్శిత ధ్యానం మరియు ప్రశ్నలతో కలిపి 45–60 నిమిషాలు ఉంటాయి.'],
    ],
  },
} as const;

const PILLAR_ICONS = [FiHeart, FiMapPin, FiCompass];

export const metadata: Metadata = pageMetadata({
  title: 'Meditation Classes in Hyderabad — 30+ Free Centers',
  description:
    'Join 100% free meditation classes in Hyderabad & Telangana. Filter 30+ weekly centers by area, day & time, or try guided Kundalini & chakra meditation.',
  path: '/meditation-hyderabad',
  keywords: [
    'meditation classes in Hyderabad',
    'free meditation classes in Hyderabad',
    'meditation in Hyderabad',
    'free meditation Hyderabad',
    'kundalini meditation Hyderabad',
    'chakra meditation Hyderabad',
    'Sahaja Yoga Hyderabad',
    'meditation centers in Hyderabad',
  ],
});

export default function MeditationHyderabadPage() {
  const locale = getRequestLocale();
  const copy = content[locale];

  return (
    <div className="bg-[color:var(--bg)]">
      <SeoJsonLd
        json={[
          {
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            name: copy.seoName,
            url: absoluteUrl('/meditation-hyderabad'),
            isAccessibleForFree: true,
            about: { '@type': 'Thing', name: 'Sahaja Yoga Meditation' },
            mainEntity: {
              '@type': 'Service',
              serviceType: 'Free Meditation Classes',
              name: copy.seoName,
              isAccessibleForFree: true,
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'INR',
                availability: 'https://schema.org/InStock',
              },
              areaServed: ['Hyderabad', 'Telangana'],
              provider: { '@type': 'Organization', name: 'Sahaja Yoga Telangana', url: absoluteUrl('/') },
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
              { '@type': 'ListItem', position: 2, name: 'Meditation in Hyderabad', item: absoluteUrl('/meditation-hyderabad') },
            ],
          },
          {
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: 'Sahaja Yoga Telangana',
            url: absoluteUrl('/'),
            priceRange: 'Free',
            areaServed: ['Hyderabad', 'Telangana'],
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Hyderabad',
              addressRegion: 'Telangana',
              addressCountry: 'IN',
            },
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
                <span>{copy.ctaPrimary}</span>
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/meditate" className="btn btn-secondary btn-sm">
                {copy.ctaMeditate}
              </Link>
              <Link
                href="/contact-us"
                className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-[color:var(--primary)] hover:underline"
              >
                {copy.ctaSecondary}
              </Link>
            </div>
          </div>

          <aside className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm sm:p-7">
            <p className="eyebrow">{copy.glanceEyebrow}</p>
            <h2 className="mt-2 font-display text-xl font-semibold text-[color:var(--ink)]">{copy.glanceTitle}</h2>
            <dl className="mt-5 divide-y divide-[color:var(--border)]">
              {copy.glanceFacts.map(([label, desc]) => (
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

      {/* PILLARS */}
      <section className="bg-[color:var(--bg)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.pillarsEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(24px,3vw,34px)] leading-[1.18] text-[color:var(--ink)]">
              {copy.pillarsTitle}
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.cards.map(([title, body], idx) => {
              const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
              return (
                <div
                  key={title}
                  className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm"
                >
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-xl font-semibold text-[color:var(--ink)]">{title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[color:var(--muted)]">{body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHAT TO EXPECT + POPULAR AREAS */}
      <section className="border-y border-[color:var(--border)] bg-[color:var(--surface-2)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-[var(--gutter)] lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div>
            <p className="eyebrow">{copy.expectEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(24px,3vw,34px)] leading-[1.18] text-[color:var(--ink)]">
              {copy.expectTitle}
            </h2>
            <ol className="mt-6 space-y-4">
              {copy.expectSteps.map(([title, body], idx) => (
                <li key={title} className="flex gap-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--surface)] font-display text-sm font-semibold text-[color:var(--primary)] border border-[color:var(--border)]">
                    {idx + 1}
                  </span>
                  <div>
                    <p className="text-[15.5px] font-semibold text-[color:var(--ink)]">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[color:var(--muted)]">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm sm:p-8 flex flex-col justify-between">
            <div>
              <p className="eyebrow">{copy.areasEyebrow}</p>
              <h3 className="mt-2 font-display text-2xl font-semibold text-[color:var(--ink)]">{copy.areasTitle}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">{copy.areasBody}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {copy.areas.map((area) => (
                  <Link
                    key={area}
                    href={`/centers?city=${encodeURIComponent(area)}`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[color:var(--border)] bg-[color:var(--surface-2)] px-4 py-1.5 text-sm font-medium text-[color:var(--ink)] transition-colors hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                  >
                    <FiMapPin className="h-3.5 w-3.5 text-[color:var(--accent)]" aria-hidden="true" />
                    <span>{area}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-8 border-t border-[color:var(--border)] pt-5">
              <Link href="/centers" className="btn btn-primary btn-sm w-full sm:w-auto">
                <FiClock className="h-4 w-4" aria-hidden="true" />
                <span>{copy.browseAll}</span>
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + EXPLORE NEXT */}
      <section className="bg-[color:var(--bg)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-12">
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

            <div className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm sm:p-7">
              <h2 className="font-display text-2xl font-semibold text-[color:var(--ink)]">{copy.exploreTitle}</h2>
              <div className="mt-5 flex flex-col gap-3">
                {copy.exploreLinks.map(([label, href]) => (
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
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
