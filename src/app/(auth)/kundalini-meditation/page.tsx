import type { Metadata } from 'next';
import Link from 'next/link';
import { FiArrowRight, FiCheckCircle, FiCompass, FiHeart, FiMapPin, FiShield } from 'react-icons/fi';
import SeoJsonLd from '@/components/SeoJsonLd';
import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { getRequestLocale } from '@/lib/serverLocale';

export const dynamic = 'force-dynamic';

const content = {
  en: {
    seoTitle: 'Kundalini Meditation & Awakening — Safe, Spontaneous Sahaja Yoga',
    seoDesc:
      'Learn what Kundalini meditation is and experience safe, spontaneous Kundalini awakening (Self-Realization) for free online or at 30+ Hyderabad and Telangana meditation centers.',
    eyebrow: 'Kundalini Meditation Guide',
    heroTitle: 'Kundalini Meditation & Spontaneous Self-Realization',
    heroBody:
      'Kundalini meditation in Sahaja Yoga awakens the gentle, dormant maternal energy within you without strain, forceful breathing, or fees—guiding your awareness effortlessly into mental silence and inner peace.',
    ctaPrimary: 'Try Guided Self-Realization',
    ctaCenters: 'Find a Free Center in Hyderabad',
    quickAnswerEyebrow: 'Direct Summary',
    quickAnswerTitle: 'What happens in Kundalini meditation?',
    quickAnswerFacts: [
      ['Dormant Inner Energy', 'Kundalini rests gently in the triangular sacrum bone at the base of the spine.'],
      ['Spontaneous & Safe', 'Awakened effortlessly through calm inner desire—no forced breathwork or strain.'],
      ['Verifiable Experience', 'Often felt as a cool or warm breeze on the palms and above the crown of the head.'],
      ['Always 100% Free', 'Practice at home in 10 minutes or attend free weekly classes across Telangana.'],
    ],
    whatEyebrow: 'Understanding Kundalini',
    whatTitle: 'A natural awakening born within every person',
    whatBody: [
      'In Sanskrit, "Sahaja" means spontaneous or born with you, and "Yoga" means union. Sahaja Yoga meditation was introduced by Shri Mataji Nirmala Devi in 1970 so anyone can experience Kundalini awakening naturally.',
      'Unlike aggressive exercises or paid retreats, true Kundalini is a nourishing, motherly spiritual energy. When awakened gently, it rises along the central subtle channel (Sushumna Nadi), clears stress across the seven chakras, and opens the crown center (Sahasrara) into Thoughtless Awareness.',
    ],
    whySafeEyebrow: 'Gentle by Design',
    whySafeTitle: 'Why Sahaja Yoga Kundalini meditation is gentle and safe',
    safetyCards: [
      [
        'Zero Force or Rigorous Strain',
        'No forceful pranayama, extreme postures, or intense concentration. The Kundalini rises only as comfortably as your subtle system allows.',
      ],
      [
        'Inner Stillness Over Hypnosis',
        'You stay completely alert, present, and your own master—observing thoughts subside naturally into quiet clarity.',
      ],
      [
        'Supported by Clinical Research',
        'EEG and MRI studies on Sahaja Yoga practitioners show increased activity in brain regions linked to attention, calm, and emotional balance.',
      ],
    ],
    howEyebrow: 'Try It Now',
    howTitle: 'Experience Kundalini awakening in 4 simple stages',
    howSteps: [
      ['1. Sit comfortably with open palms', 'Remove shoes if possible, rest your left hand palm-up on your lap, and close your eyes gently.'],
      ['2. Guide attention along the left channel', 'Use your right hand over your heart, abdomen, and forehead with simple inward affirmations of innocence and forgiveness.'],
      ['3. Open the Sahasrara (Crown)', 'Place the center of your right palm gently on top of your head, rotate the scalp clockwise 7 times, and ask for Self-Realization.'],
      ['4. Rest in quiet observation', 'Lower both palms upward onto your lap for 2–3 minutes and notice mental silence or a cool sensation above your head.'],
    ],
    fullGuideCta: 'Follow the full 7-step illustrated guide',
    faqEyebrow: 'Common Questions',
    faqTitle: 'Kundalini Meditation FAQs',
    faqs: [
      [
        'Is Kundalini meditation in Sahaja Yoga safe for beginners?',
        'Yes. Sahaja Yoga Kundalini awakening is completely gentle and spontaneous—never forced—so beginners of all ages can safely experience it from day one.',
      ],
      [
        'Can I practice Kundalini meditation at home without a teacher?',
        'Yes. You can follow our free 7-step Self-Realization guide at home in 10 minutes, and optionally join a local center in Hyderabad or Telangana for collective meditation.',
      ],
      [
        'What does Kundalini awakening feel like?',
        'Many newcomers feel calm mental silence (Thoughtless Awareness) along with a gentle cool or warm breeze on their palms or at the top of the head.',
      ],
      [
        'Are Kundalini meditation classes in Hyderabad free?',
        'Yes. All Sahaja Yoga sessions, courses, and local center meetings in Hyderabad and worldwide are 100% free with no hidden fees.',
      ],
    ],
    relatedTitle: 'Continue exploring',
    relatedLinks: [
      ['7-Step Guided Self-Realization', '/meditate'],
      ['Chakra Meditation & 7 Chakras Guide', '/chakra-meditation'],
      ['Free Meditation Classes in Hyderabad', '/meditation-hyderabad'],
      ['Why Sahaja Yoga Is Always Free', '/free-meditation'],
      ['Find Weekly Centers Near You', '/centers'],
    ],
  },
  te: {
    seoTitle: 'కుండలిని ధ్యానం & స్వీయ సాక్షాత్కారం — సురక్షిత సహజ యోగ మార్గదర్శి',
    seoDesc:
      'కుండలిని ధ్యానం అంటే ఏమిటో తెలుసుకోండి. ఎటువంటి రుసుము లేకుండా ఇంట్లోనే లేదా హైదరాబాద్ మరియు తెలంగాణలోని 30+ సహజ యోగ కేంద్రాలలో సురక్షితంగా స్వీయ సాక్షాత్కారాన్ని అనుభవించండి.',
    eyebrow: 'కుండలిని ధ్యాన మార్గదర్శి',
    heroTitle: 'కుండలిని ధ్యానం & సహజ స్వీయ సాక్షాత్కారం',
    heroBody:
      'సహజ యోగలో కుండలిని ధ్యానం బలవంతపు శ్వాస క్రియలు లేదా కఠిన నియమాలు లేకుండా మీ లోని మాతృశక్తిని సున్నితంగా మేల్కొలుపుతుంది—మనస్సును నిర్విచార శాంతిలోకి తీసుకెళ్తుంది.',
    ctaPrimary: 'మార్గదర్శిత స్వీయ సాక్షాత్కారం ప్రారంభించండి',
    ctaCenters: 'హైదరాబాద్‌లో ఉచిత కేంద్రాన్ని కనుగొనండి',
    quickAnswerEyebrow: 'సారాంశం',
    quickAnswerTitle: 'కుండలిని ధ్యానంలో ఏమి జరుగుతుంది?',
    quickAnswerFacts: [
      ['నిద్రావస్థలోని అంతర్గత శక్తి', 'వెన్నెముక అడుగు భాగంలోని త్రికోణాకార ఎముకలో కుండలిని శక్తి నిద్రావస్థలో ఉంటుంది.'],
      ['సహజం & సురక్షితం', 'ప్రశాంతమైన కోరికతో సహజంగా మేల్కొంటుంది—బలవంతపు పద్ధతులు ఉండవు.'],
      ['ప్రత్యక్ష అనుభూతి', 'చేతులపై మరియు తల పైభాగంలో చల్లని లేదా వెచ్చని గాలి తరంగాలుగా అనుభవమవుతుంది.'],
      ['ఎల్లప్పుడూ 100% ఉచితం', 'ఇంట్లో 10 నిమిషాలు సాధన చేయండి లేదా సమీప కేంద్రంలో ఉచితంగా పాల్గొనండి.'],
    ],
    whatEyebrow: 'కుండలిని పరిచయం',
    whatTitle: 'ప్రతి వ్యక్తిలో సహజంగా పుట్టిన మేల్కొలుపు',
    whatBody: [
      'సంస్కృతంలో "సహజ" అంటే మనతో పుట్టినది, "యోగ" అంటే ఐక్యం. 1970లో శ్రీ మాతాజీ నిర్మలా దేవి సహజ యోగ ధ్యానాన్ని పరిచయం చేశారు.',
      'కుండలిని ఒక కరుణామయమైన మాతృశక్తి. ఇది సుషుమ్న నాడి ద్వారా పైకి ఎదిగి ఏడు చక్రాలను సమతుల్యం చేసి నిర్విచార చైతన్య స్థితిని అందిస్తుంది.',
    ],
    whySafeEyebrow: 'సున్నితమైన విధానం',
    whySafeTitle: 'సహజ యోగ కుండలిని ధ్యానం ఎందుకు సురక్షితమైనది',
    safetyCards: [
      [
        'బలవంతపు క్రియలు లేవు',
        'కఠిన ఆసనాలు లేదా బలవంతపు ప్రాణాయామం అవసరం లేదు. శక్తి మీ స్థాయికి తగినట్లుగా మృదువుగా ప్రవహిస్తుంది.',
      ],
      [
        'సంపూర్ణ అవగాహన',
        'మీరు పూర్తిగా స్పృహలో ఉండి మీకు మీరే గురువుగా ఆలోచనల నిశ్శబ్దాన్ని అనుభవిస్తారు.',
      ],
      [
        'శాస్త్రీయ పరిశోధన మద్దతు',
        'సహజ యోగపై EEG మరియు MRI అధ్యయనాలు ఏకాగ్రత మరియు భావోద్వేగ సమతుల్యత మెరుగుపడటాన్ని చూపించాయి.',
      ],
    ],
    howEyebrow: 'ఇప్పుడే ప్రయత్నించండి',
    howTitle: '4 సులభ దశల్లో కుండలిని జాగృతి',
    howSteps: [
      ['1. సౌకర్యవంతంగా కూర్చోండి', 'పాదరక్షలు తీసి, ఎడమ అరచేయిని ఒడిలో తెరిచి ఉంచి కళ్లు మూసుకోండి.'],
      ['2. ఎడమ నాళం ద్వారా ధ్యాస నడపండి', 'కుడి చేయిని హృదయం, పొత్తికడుపు, నుదుటిపై ఉంచి శుద్ధ భావనలతో అడగండి.'],
      ['3. సహస్రారాన్ని తెరవండి', 'కుడి అరచేయిని తల పైభాగంలో ఉంచి గడియార దిశలో 7 సార్లు తిప్పండి.'],
      ['4. నిశ్శబ్దంగా విశ్రాంతి తీసుకోండి', 'రెండు అరచేతులను ఒడిలో ఉంచి 2–3 నిమిషాలు అంతర నిశ్శబ్దాన్ని గమనించండి.'],
    ],
    fullGuideCta: 'పూర్తి 7-దశల చిత్ర మార్గదర్శిని చూడండి',
    faqEyebrow: 'సాధారణ ప్రశ్నలు',
    faqTitle: 'కుండలిని ధ్యానం — తరచుగా అడిగే ప్రశ్నలు',
    faqs: [
      [
        'కొత్తవారికి సహజ యోగ కుండలిని ధ్యానం సురక్షితమేనా?',
        'అవును. ఇది పూర్తిగా సహజమైనది, సున్నితమైనది కాబట్టి అన్ని వయసుల కొత్తవారికీ సురక్షితంగా ఉంటుంది.',
      ],
      [
        'ఇంట్లోనే కుండలిని ధ్యానం చేయవచ్చా?',
        'అవును. మా 7-దశల మార్గదర్శితో ఇంట్లో 10 నిమిషాలు సాధన చేయవచ్చు మరియు సమీప కేంద్రంలోనూ పాల్గొనవచ్చు.',
      ],
      [
        'కుండలిని జాగృతి ఎలా అనిపిస్తుంది?',
        'మనస్సు నిశ్శబ్దంగా మారడంతో పాటు చేతులపై లేదా తల పైభాగంలో చల్లని గాలి అనుభూతి కలుగుతుంది.',
      ],
      [
        'హైదరాబాద్‌లో కుండలిని ధ్యాన తరగతులు ఉచితమేనా?',
        'అవును. హైదరాబాద్ మరియు తెలంగాణ అంతటా అన్ని తరగతులు 100% ఉచితం.',
      ],
    ],
    relatedTitle: 'తదుపరి మార్గదర్శులు',
    relatedLinks: [
      ['7-దశల మార్గదర్శిత స్వీయ సాక్షాత్కారం', '/meditate'],
      ['చక్ర ధ్యానం & 7 చక్రాల మార్గదర్శి', '/chakra-meditation'],
      ['హైదరాబాద్‌లో ఉచిత ధ్యాన తరగతులు', '/meditation-hyderabad'],
      ['సహజ యోగ ఎందుకు ఉచితం?', '/free-meditation'],
      ['సమీప కేంద్రాలను కనుగొనండి', '/centers'],
    ],
  },
} as const;

const SAFETY_ICONS = [FiShield, FiCompass, FiHeart];

export const metadata: Metadata = pageMetadata({
  title: 'Kundalini Meditation & Awakening — Safe, Free Sahaja Yoga',
  description:
    'Safe, spontaneous Kundalini meditation & Self-Realization. Practice our free 10-minute guided method at home or join weekly Hyderabad meditation classes.',
  path: '/kundalini-meditation',
  keywords: [
    'kundalini meditation',
    'kundalini awakening meditation',
    'safe kundalini meditation',
    'kundalini meditation hyderabad',
    'spontaneous kundalini awakening',
    'sahaja yoga kundalini',
    'self realization meditation',
    'free meditation',
  ],
});

export default function KundaliniMeditationPage() {
  const locale = getRequestLocale();
  const copy = content[locale];
  const pageUrl = absoluteUrl('/kundalini-meditation');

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
            about: ['Kundalini meditation', 'Self-Realization', 'Sahaja Yoga', 'Thoughtless Awareness'],
            author: { '@type': 'Organization', name: 'Sahaja Yoga Telangana', url: absoluteUrl('/') },
            publisher: { '@type': 'Organization', name: 'Sahaja Yoga Telangana', url: absoluteUrl('/') },
          },
          {
            '@context': 'https://schema.org',
            '@type': 'HowTo',
            name: 'How to Experience Kundalini Awakening (Self-Realization) in 10 Minutes',
            description: copy.heroBody,
            totalTime: 'PT10M',
            isAccessibleForFree: true,
            step: copy.howSteps.map(([name, text], index) => ({
              '@type': 'HowToStep',
              position: index + 1,
              name,
              text,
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
              { '@type': 'ListItem', position: 3, name: 'Kundalini Meditation', item: pageUrl },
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
            <p className="eyebrow">{copy.quickAnswerEyebrow}</p>
            <h2 className="mt-2 font-display text-xl font-semibold text-[color:var(--ink)]">{copy.quickAnswerTitle}</h2>
            <dl className="mt-5 divide-y divide-[color:var(--border)]">
              {copy.quickAnswerFacts.map(([label, desc]) => (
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

      {/* UNDERSTANDING */}
      <section className="border-b border-[color:var(--border)] bg-[color:var(--bg)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="max-w-3xl">
            <p className="eyebrow">{copy.whatEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(24px,2.8vw,32px)] leading-[1.2] text-[color:var(--ink)]">
              {copy.whatTitle}
            </h2>
            <div className="mt-4 space-y-4 text-[15.5px] leading-[1.8] text-[color:var(--muted)] md:text-base">
              {copy.whatBody.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>

          <div className="mt-12">
            <p className="eyebrow">{copy.whySafeEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(22px,2.5vw,28px)] leading-[1.2] text-[color:var(--ink)]">
              {copy.whySafeTitle}
            </h2>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {copy.safetyCards.map(([title, body], idx) => {
                const Icon = SAFETY_ICONS[idx % SAFETY_ICONS.length];
                return (
                  <article
                    key={title}
                    className="flex h-full flex-col rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface)] p-6 shadow-sm"
                  >
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-display text-xl font-semibold text-[color:var(--ink)]">{title}</h3>
                    <p className="mt-2.5 text-[15px] leading-relaxed text-[color:var(--muted)]">{body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* HOW TO */}
      <section className="border-b border-[color:var(--border)] bg-[color:var(--surface-2)] py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="max-w-2xl">
            <p className="eyebrow">{copy.howEyebrow}</p>
            <h2 className="mt-3 font-display text-[clamp(24px,2.8vw,32px)] leading-[1.2] text-[color:var(--ink)]">
              {copy.howTitle}
            </h2>
          </div>

          <ol className="mt-8 grid gap-5 md:grid-cols-2">
            {copy.howSteps.map(([title, body], index) => (
              <li
                key={title}
                className="flex gap-4 rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-sm"
              >
                <span className="numeric-font inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface-2)] text-xs font-bold text-[color:var(--primary)]">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-[color:var(--ink)]">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[color:var(--muted)]">{body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-7">
            <Link href="/meditate" className="btn btn-primary btn-sm">
              <span>{copy.fullGuideCta}</span>
              <FiArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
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
