import type { Metadata } from 'next';
import Link from 'next/link';
import { FiArrowRight, FiCheckCircle, FiMapPin } from 'react-icons/fi';
import SeoJsonLd from '@/components/SeoJsonLd';
import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { getRequestLocale } from '@/lib/serverLocale';

export const dynamic = 'force-dynamic';

type ChakraRow = {
  num: string;
  name: string;
  sanskrit: string;
  location: string;
  qualities: string;
  balancing: string;
};

const content = {
  en: {
    seoTitle: 'Chakra Meditation & 7 Chakras Guide — Natural Subtle System Balance',
    seoDesc:
      'Learn chakra meditation in Sahaja Yoga: understand all 7 chakras and 3 energy channels (Ida, Pingala, Sushumna) and balance your subtle system for free.',
    eyebrow: '7 Chakras & Subtle System',
    heroTitle: 'Chakra Meditation & Natural Balancing Guide',
    heroBody:
      'Discover how chakra meditation works from within. Rather than forcing visualizations, Sahaja Yoga awakens the gentle Kundalini energy to cleanse, nourish, and integrate all seven chakras along your spine automatically.',
    ctaPrimary: 'Start Guided Chakra Meditation',
    ctaCenters: 'Join a Free Center in Hyderabad',
    glanceEyebrow: 'Direct Summary',
    glanceTitle: 'How the 7 chakras balance effortlessly',
    glanceFacts: [
      ['7 Energy Centers', 'From Mooladhara at the base to Sahasrara at the crown of the head.'],
      ['3 Subtle Channels', 'Left (Ida / emotions), Right (Pingala / action), and Central (Sushumna / balance).'],
      ['Natural Elements', 'Cleared simply using Earth, Sky/Ether, and warm saltwater footsoak at home.'],
      ['Fingertip Feedback', 'Each chakra corresponds to a specific finger—you can feel imbalances directly.'],
    ],
    chakrasEyebrow: 'Complete Reference',
    chakrasTitle: 'The 7 Main Chakras & Their Qualities',
    chakrasIntro:
      'As the Kundalini rises gently through the central channel, it illuminates and restores these seven inner energy centers:',
    tableHeaders: ['Chakra', 'Location', 'Innate Qualities', 'Simple Balancing Cue'],
    chakras: [
      {
        num: '01',
        name: 'Mooladhara Chakra',
        sanskrit: 'Root · Earth Element',
        location: 'Base of spine / Pelvis',
        qualities: 'Innocence, childlike joy, purity, inner wisdom, and sense of direction.',
        balancing: 'Sit near Mother Earth, keep attention humble, and let go of guilt.',
      },
      {
        num: '02',
        name: 'Swadhisthana Chakra',
        sanskrit: 'Sacral · Fire Element',
        location: 'Lower abdomen / Kidneys & liver level',
        qualities: 'Pure creativity, aesthetic appreciation, and steady attention.',
        balancing: 'Release overthinking and excessive planning; relax right side into the Sky.',
      },
      {
        num: '03',
        name: 'Nabhi & Void',
        sanskrit: 'Solar Plexus · Water Element',
        location: 'Navel center & surrounding ocean',
        qualities: 'Inner peace, contentment, generosity, balance, and self-mastery.',
        balancing: 'Practice evening saltwater footsoak (10 mins) and cultivate satisfaction.',
      },
      {
        num: '04',
        name: 'Anahata (Heart) Chakra',
        sanskrit: 'Heart · Air Element',
        location: 'Center of chest (sternum)',
        qualities: 'Fearlessness, unconditional love, compassion, and emotional security.',
        balancing: 'Place right hand over left heart and affirm: “I am the Spirit.”',
      },
      {
        num: '05',
        name: 'Vishuddhi Chakra',
        sanskrit: 'Throat · Ether Element',
        location: 'Throat / Neck base',
        qualities: 'Detached witness state, sweet diplomacy, collectivity, and self-respect.',
        balancing: 'Look gently skyward for a moment, release blame, and observe calmly.',
      },
      {
        num: '06',
        name: 'Agnya Chakra',
        sanskrit: 'Third Eye · Light Element',
        location: 'Center of forehead / Optic chiasma',
        qualities: 'Forgiveness, humility, mental clarity, and Thoughtless Awareness.',
        balancing: 'Place right hand across forehead and say gently: “I forgive everyone.”',
      },
      {
        num: '07',
        name: 'Sahasrara Chakra',
        sanskrit: 'Crown · Integration',
        location: 'Top / Fontanelle area of the head',
        qualities: 'Total integration of all seven chakras, silence, bliss, and Self-Realization.',
        balancing: 'Place attention softly above the top of the head in quiet meditation.',
      },
    ] satisfies ChakraRow[],
    channelsEyebrow: 'Three Nadis',
    channelsTitle: 'Balancing Left, Right, and Central Channels First',
    channels: [
      ['Left Channel (Ida Nadi — Moon / Past)', 'Governs emotions, longing, and past memories. Clear lethargy or sadness by holding your right hand toward the Earth while resting your left palm open on your lap.'],
      ['Right Channel (Pingala Nadi — Sun / Future)', 'Governs action, planning, and overdrive. Calm mental stress by raising your left forearm upward palm-behind to release heat into the Sky.'],
      ['Central Channel (Sushumna Nadi — Balance)', 'When both channels settle, your attention rises smoothly up the spine into the quiet present moment (Nirvichara Samadhi).'],
    ],
    faqEyebrow: 'Common Questions',
    faqTitle: 'Chakra Meditation FAQs',
    faqs: [
      [
        'How is Sahaja Yoga chakra meditation different from visualization?',
        'Instead of imagining colors or forcing breath, you awaken your inner Kundalini energy which naturally diagnoses and balances each chakra in real time.',
      ],
      [
        'How long does daily chakra balancing meditation take?',
        'Just 10 minutes morning and evening keeps your left, right, and central channels settled. An optional 10-minute warm saltwater footsoak before sleep clears stubborn fatigue.',
      ],
      [
        'Can I attend free chakra meditation classes in Hyderabad?',
        'Yes. Every weekly Sahaja Yoga center across Hyderabad and Telangana teaches practical chakra balancing and Self-Realization completely free of charge.',
      ],
    ],
    relatedTitle: 'Helpful next guides',
    relatedLinks: [
      ['Follow the 10-Min Guided Meditation', '/meditate'],
      ['Kundalini Meditation & Awakening', '/kundalini-meditation'],
      ['Free Meditation Classes in Hyderabad', '/meditation-hyderabad'],
      ['Always Free Meditation Promise', '/free-meditation'],
      ['Browse 30+ Telangana Centers', '/centers'],
    ],
  },
  te: {
    seoTitle: 'చక్ర ధ్యానం & 7 చక్రాల మార్గదర్శి — సహజ యోగ సమతుల్యత',
    seoDesc:
      'సహజ యోగలో చక్ర ధ్యానం ఎలా చేయాలో తెలుసుకోండి. 7 చక్రాలు మరియు 3 నాళాలను సహజంగా, ఉచితంగా సమతుల్యం చేసుకునే విధానం.',
    eyebrow: '7 చక్రాలు & సూక్ష్మ వ్యవస్థ',
    heroTitle: 'చక్ర ధ్యానం & సహజ సమతుల్యత మార్గదర్శి',
    heroBody:
      'సహజ యోగలో చక్ర ధ్యానం లోపలి నుండి సహజంగా జరుగుతుంది. మీలో మేల్కొన్న కుండలిని శక్తి వెన్నెముక వెంబడి ఉన్న ఏడు చక్రాలను శుభ్రపరచి ప్రశాంతతను అందిస్తుంది.',
    ctaPrimary: 'మార్గదర్శిత చక్ర ధ్యానం ప్రారంభించండి',
    ctaCenters: 'హైదరాబాద్‌లో ఉచిత కేంద్రంలో చేరండి',
    glanceEyebrow: 'సారాంశం',
    glanceTitle: '7 చక్రాలు సహజంగా ఎలా సమతుల్యమవుతాయి',
    glanceFacts: [
      ['7 శక్తి కేంద్రాలు', 'మూలాధారం నుండి తల పైభాగంలోని సహస్రారం వరకు ఏడు ప్రధాన చక్రాలు.'],
      ['3 సూక్ష్మ నాళాలు', 'ఎడమ (ఇడా / భావోద్వేగం), కుడి (పింగళా / కార్యాచరణ), మధ్య (సుషుమ్న / సమతుల్యత).'],
      ['పంచభూత సహాయం', 'భూమి, ఆకాశం మరియు ఇంట్లో ఉప్పు నీటి ఫుట్‌సోక్‌తో సులభంగా శుభ్రం చేయవచ్చు.'],
      ['చేతివేళ్లపై అనుభూతి', 'ప్రతి చక్రం ఒక వేలితో అనుసంధానమై ఉంటుంది—సమతుల్యతను మీరు స్వయంగా గుర్తించవచ్చు.'],
    ],
    chakrasEyebrow: 'సంపూర్ణ వివరణ',
    chakrasTitle: '7 ప్రధాన చక్రాలు & వాటి గుణాలు',
    chakrasIntro: 'కుండలిని మధ్య నాళంలో పైకి ఎదిగినప్పుడు ఈ ఏడు అంతర్గత కేంద్రాలు వికసిస్తాయి:',
    tableHeaders: ['చక్రం', 'స్థానం', 'సహజ గుణాలు', 'సులభ సమతుల్యత'],
    chakras: [
      {
        num: '01',
        name: 'మూలాధార చక్రం',
        sanskrit: 'భూ తత్వం',
        location: 'వెన్నెముక అడుగు భాగం',
        qualities: 'నిష్కళంకత, స్వచ్ఛత, అంతర్గత వివేకం మరియు సరియైన దిశ.',
        balancing: 'భూమాతపై ప్రశాంతంగా కూర్చుని అపరాధ భావనను వదిలేయండి.',
      },
      {
        num: '02',
        name: 'స్వాధిష్ఠాన చక్రం',
        sanskrit: 'అగ్ని తత్వం',
        location: 'పొత్తికడుపు క్రింది భాగం',
        qualities: 'సృజనాత్మకత, కళాత్మక దృష్టి మరియు స్థిరమైన ధ్యాస.',
        balancing: 'అధిక ఆలోచనలను తగ్గించి కుడి నాళాన్ని ఆకాశంలోకి వదిలివేయండి.',
      },
      {
        num: '03',
        name: 'నాభి చక్రం & భవసాగర్',
        sanskrit: 'జల తత్వం',
        location: 'నాభి స్థానం',
        qualities: 'అంతర శాంతి, సంతృప్తి, ఉదారత మరియు స్వయం నియంత్రణ.',
        balancing: 'రాత్రి వేళ ఉప్పు నీటి ఫుట్‌సోక్ చేసి సంతృప్తితో ఉండండి.',
      },
      {
        num: '04',
        name: 'అనాహత (హృదయ) చక్రం',
        sanskrit: 'వాయు తత్వం',
        location: 'ఛాతీ మధ్య భాగం',
        qualities: 'నిర్భయత్వం, నిస్వార్థ ప్రేమ, కరుణ మరియు భద్రతా భావం.',
        balancing: 'కుడి చేయిని ఎడమ హృదయంపై ఉంచి “నేను శుద్ధ ఆత్మస్వరూపుడను” అని చెప్పండి.',
      },
      {
        num: '05',
        name: 'విశుద్ధి చక్రం',
        sanskrit: 'ఆకాశ తత్వం',
        location: 'గొంతు భాగం',
        qualities: 'సాక్షి భావం, మధుర సంభాషణ, సమష్టి భావన మరియు ఆత్మగౌరవం.',
        balancing: 'ఇతరులను నిందించడం మాని ప్రశాంతంగా సాక్షిగా గమనించండి.',
      },
      {
        num: '06',
        name: 'ఆజ్ఞా చక్రం',
        sanskrit: 'తేజో తత్వం',
        location: 'నుదుటి మధ్య భాగం',
        qualities: 'క్షమాగుణం, వినయం, ఆలోచనా స్పష్టత మరియు నిర్విచార స్థితి.',
        balancing: 'కుడి చేయిని నుదుటిపై ఉంచి “నేను అందరినీ క్షమిస్తున్నాను” అని హృదయపూర్వకంగా చెప్పండి.',
      },
      {
        num: '07',
        name: 'సహస్రార చక్రం',
        sanskrit: 'సంపూర్ణ ఐక్యం',
        location: 'తల పైభాగం (బ్రహ్మరంధ్రం)',
        qualities: 'అన్ని చక్రాల సమన్వయం, అంతర నిశ్శబ్దం మరియు స్వీయ సాక్షాత్కారం.',
        balancing: 'తల పైభాగంలో ప్రశాంతంగా ధ్యాస ఉంచి నిశ్శబ్దంగా ధ్యానం చేయండి.',
      },
    ] satisfies ChakraRow[],
    channelsEyebrow: 'మూడు నాళాలు',
    channelsTitle: 'ఎడమ, కుడి మరియు మధ్య నాళాల సమతుల్యత',
    channels: [
      ['ఎడమ నాళం (ఇడా నాడి — చంద్ర / గతం)', 'భావోద్వేగాలు మరియు గత స్మృతులను నియంత్రిస్తుంది. ఎడమ అరచేయిని ఒడిలో ఉంచి కుడి చేయిని భూమి వైపు చూపండి.'],
      ['కుడి నాళం (పింగళా నాడి — సూర్య / భవిష్యత్తు)', 'అధిక ఆలోచనలు మరియు ఒత్తిడిని తగ్గించడానికి ఎడమ చేయిని పైకి వంచి ఆకాశంలోకి వదలండి.'],
      ['మధ్య నాళం (సుషుమ్న నాడి — సమతుల్యత)', 'రెండు నాళాలు ప్రశాంతమైన తర్వాత ధ్యాస వర్తమాన క్షణంలోని నిర్విచార స్థితిలోకి చేరుతుంది.'],
    ],
    faqEyebrow: 'సాధారణ ప్రశ్నలు',
    faqTitle: 'చక్ర ధ్యానం — తరచుగా అడిగే ప్రశ్నలు',
    faqs: [
      [
        'సహజ యోగ చక్ర ధ్యానం ఇతర పద్ధతుల కంటే ఎలా భిన్నమైనది?',
        'రంగులను ఊహించాల్సిన అవసరం లేకుండా, మేల్కొన్న కుండలిని శక్తే ప్రతి చక్రాన్ని సహజంగా సమతుల్యం చేస్తుంది.',
      ],
      [
        'రోజుకు ఎంత సమయం చక్ర ధ్యానం చేయాలి?',
        'ఉదయం మరియు సాయంత్రం 10 నిమిషాలు సాధన చేస్తే చాలు. రాత్రిపూట ఉప్పు నీటి ఫుట్‌సోక్ అదనపు ప్రశాంతతనిస్తుంది.',
      ],
      [
        'హైదరాబాద్‌లో ఉచిత చక్ర ధ్యాన తరగతులకు హాజరు కాగలనా?',
        'అవును. హైదరాబాద్ మరియు తెలంగాణలోని అన్ని సహజ యోగ కేంద్రాలలో పూర్తిగా ఉచితంగా నేర్చుకోవచ్చు.',
      ],
    ],
    relatedTitle: 'ఉపయోగకరమైన మార్గదర్శులు',
    relatedLinks: [
      ['10 నిమిషాల మార్గదర్శిత ధ్యానం', '/meditate'],
      ['కుండలిని ధ్యానం & స్వీయ సాక్షాత్కారం', '/kundalini-meditation'],
      ['హైదరాబాద్‌లో ఉచిత ధ్యాన తరగతులు', '/meditation-hyderabad'],
      ['ఎల్లప్పుడూ ఉచిత ధ్యానం', '/free-meditation'],
      ['30+ తెలంగాణ కేంద్రాలను చూడండి', '/centers'],
    ],
  },
} as const;

export const metadata: Metadata = pageMetadata({
  title: 'Chakra Meditation & 7 Chakras Guide — Free Balance Practice',
  description:
    'Complete guide to chakra meditation and balancing all 7 chakras (Mooladhara to Sahasrara) and 3 subtle channels through spontaneous Sahaja Yoga meditation.',
  path: '/chakra-meditation',
  keywords: [
    'chakra meditation',
    '7 chakras meditation',
    'chakra balancing meditation',
    'chakra meditation hyderabad',
    'subtle system meditation',
    'ida pingala sushumna',
    'kundalini chakra meditation',
    'free meditation',
  ],
});

export default function ChakraMeditationPage() {
  const locale = getRequestLocale();
  const copy = content[locale];
  const pageUrl = absoluteUrl('/chakra-meditation');

  return (
    <div className="bg-[color:var(--bg)]">
      <SeoJsonLd
        json={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: copy.seoTitle,
            description: copy.seoDesc,
            mainEntityOfPage: pageUrl,
            url: pageUrl,
            about: ['Chakra meditation', '7 Chakras', 'Subtle system', 'Kundalini meditation', 'Sahaja Yoga'],
            author: { '@type': 'Organization', name: 'Sahaja Yoga Telangana', url: absoluteUrl('/') },
            publisher: { '@type': 'Organization', name: 'Sahaja Yoga Telangana', url: absoluteUrl('/') },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'HowTo',
            name: 'How to Balance Your 7 Chakras Through Sahaja Yoga Meditation',
            description: copy.heroBody,
            totalTime: 'PT10M',
            isAccessibleForFree: true,
            step: copy.chakras.map((c, idx) => ({
              '@type': 'HowToStep',
              position: idx + 1,
              name: c.name,
              text: `${c.qualities} ${c.balancing}`,
            })),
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
              { '@type': 'ListItem', position: 2, name: 'Meditation', item: absoluteUrl('/meditate') },
              { '@type': 'ListItem', position: 3, name: 'Chakra Meditation', item: pageUrl },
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
              <Link href="/meditate" className="btn btn-primary btn-sm">
                <span>{copy.ctaPrimary}</span>
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/centers" className="btn btn-secondary btn-sm">
                <FiMapPin className="h-4 w-4" aria-hidden="true" />
                <span>{copy.ctaCenters}</span>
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

      {/* 7 CHAKRAS */}
      <section className="border-b border-[color:var(--border)] bg-[color:var(--bg)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.chakrasEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(24px,2.8vw,32px)] leading-[1.2] text-[color:var(--ink)]">
              {copy.chakrasTitle}
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.75] text-[color:var(--muted)] md:text-base">{copy.chakrasIntro}</p>
          </div>

          {/* Mobile/tablet cards */}
          <div className="mt-8 grid gap-4 lg:hidden">
            {copy.chakras.map((c) => (
              <article
                key={c.num}
                className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="numeric-font text-xs font-bold tracking-[0.16em] text-[color:var(--accent)]">
                    CHAKRA {c.num}
                  </span>
                  <span className="text-xs font-medium text-[color:var(--muted)]">{c.sanskrit}</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-[color:var(--ink)]">{c.name}</h3>
                <p className="mt-1 text-xs font-medium text-[color:var(--primary)]">{c.location}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--muted)]">{c.qualities}</p>
                <p className="mt-2.5 border-t border-[color:var(--border)] pt-2.5 text-xs leading-relaxed text-[color:var(--ink-soft)]">
                  {c.balancing}
                </p>
              </article>
            ))}
          </div>

          {/* Desktop structured reference table */}
          <div className="mt-8 hidden overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm lg:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[color:var(--border)] bg-[color:var(--surface-2)]">
                  {copy.tableHeaders.map((header) => (
                    <th key={header} className="px-5 py-4 text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[color:var(--border)]">
                {copy.chakras.map((c) => (
                  <tr key={c.num} className="align-top transition-colors hover:bg-[color:var(--surface-2)]/50">
                    <td className="px-5 py-4">
                      <span className="numeric-font block text-[11px] font-bold tracking-[0.14em] text-[color:var(--accent)]">
                        {c.num} · {c.sanskrit}
                      </span>
                      <span className="mt-1 block font-display text-base font-semibold text-[color:var(--ink)]">{c.name}</span>
                    </td>
                    <td className="px-5 py-4 text-sm text-[color:var(--muted)]">{c.location}</td>
                    <td className="px-5 py-4 text-sm leading-relaxed text-[color:var(--ink)]">{c.qualities}</td>
                    <td className="px-5 py-4 text-sm leading-relaxed text-[color:var(--muted)]">{c.balancing}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* THREE CHANNELS */}
      <section className="border-b border-[color:var(--border)] bg-[color:var(--surface-2)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.channelsEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(24px,2.8vw,32px)] leading-[1.2] text-[color:var(--ink)]">
              {copy.channelsTitle}
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {copy.channels.map(([title, body]) => (
              <article
                key={title}
                className="rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-sm"
              >
                <h3 className="font-display text-lg font-semibold text-[color:var(--ink)]">{title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[color:var(--muted)]">{body}</p>
              </article>
            ))}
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
