import type { Metadata } from 'next';
import Image from 'next/image';
import type { IconType } from 'react-icons';
import { FiArrowRight, FiBookOpen, FiHeadphones, FiSmartphone } from 'react-icons/fi';
import JourneyHubEntry from '@/components/JourneyHubEntry';
import SeoJsonLd from '@/components/SeoJsonLd';
import DailyTalkOfTheDay from '@/components/DailyTalkOfTheDay';
import MaskedReveal from '@/components/motion/MaskedReveal';
import Reveal from '@/components/motion/Reveal';
import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { getRequestLocale } from '@/lib/serverLocale';

const content = {
  en: {
    heroEyebrow: 'Beginner-friendly daily practice',
    heroTitle: 'A calm daily meditation practice that fits into 10 minutes.',
    heroBody:
      'Start with a simple Sahaja Yoga meditation routine, stay grounded with balancing guidance, and deepen your experience with guided sessions and the 21-day meditation path.',
    need: 'What you need: a quiet corner, a chair or floor cushion, and a few undisturbed minutes.',
    rhythm: 'Best rhythm: morning or evening. If you miss a day, continue gently the next day.',
    start: 'Start Meditation Steps',
    guide: 'Download Meditation Guide (PDF)',
    online: 'Guided Online Meditation',
    featureCards: [
      ['Download Meditation & Balancing Guide', 'Keep a simple reference with meditation steps and balancing techniques for home practice.', 'Download Guide'],
      ['Join Guided Online Meditation', 'Experience live and recorded guided meditations to deepen your practice.', 'Start Guided Meditation'],
      ['21 Days Meditation Path', 'Deepen your meditation experience through a structured 21-day journey in the We Meditate app.', ''],
    ],
    stepsHeader: ['Balancing Our Channels', 'Clear the subtle system through three guided balancing steps', 'Use these three simple balancing practices to settle the left, right, and central channels before meditation.'],
    stepsMatajiNote: 'Practice these balancing steps in front of Shri Mataji with gentle attention and sincerity.',
    steps: [
      ['Clearing the left channel', 'Cleaning the left channel helps remove the tendency to become over-emotional and dwell in the past.', '/meditation-steps/1.png', 'Keep the left hand on the lap, and the right hand on the earth. Keep your attention on the left palm.', 'Affirmation: Mother please clear my left channel and remove all negativities through Mother Earth.'],
      ['Clearing the right channel', 'Cleaning the right side helps reduce over-planning, mental strain, and stressed thoughts.', '/meditation-steps/2.png', 'Keep the right hand on the lap, and bend the left arm toward the sky. Keep your attention on the right palm.', 'Affirmation: Mother please clear my right channel and remove all negativities through Sky element.'],
      ['Clearing the central channel', 'Once both channels are cleansed, it becomes easier to remain in meditation and settle into the center.', '/meditation-steps/3.png', 'Keep both hands on the lap and place your attention on the top of the head, the Sahasrara.', 'Affirmation: Mother please give us the state of thoughtless awareness and let us be in joy.'],
    ],
    subtleHeader: ['Subtle Balance', 'Understand the subtle system', 'The subtle system image below shows the channels and chakras that support meditation, balance, and inner ascent.'],
    subtleChannels: [
      ['Left Channel', 'The left channel governs our emotions, desires, and our connection with the past. By balancing this channel we can remove any weight from our past which is holding us back, allowing us to feel motivated and to believe in ourselves.'],
      ['Right Channel', 'The right channel corresponds to all of our thoughts, actions and our connection with the future. By cleansing this channel we can calm down our thoughts and remove any worries about the future.'],
      ['Central Channel', 'The central channel is the path of balance and ascent. When we raise our Kundalini through this channel we are guided towards a higher awareness which facilitates our spiritual evolution and allows us to reach a blissful state which is beyond our mental understanding.'],
    ],
    resourcesHeader: ['Practice Resources', 'Continue with guided meditation and home practice', 'Use these resources to keep your meditation consistent, go deeper with guided sessions, and stay connected to the practice day by day.'],
    talkHeader: ['Talk of the Day', 'Meditate with today\'s talk', 'A new talk by Shri Mataji every day. Listen to today\'s talk and settle into thoughtless awareness.'],
    stores: ['Download on App Store', 'Get it on Google Play'],
  },
  te: {
    heroEyebrow: 'ప్రారంభికులకు అనువైన నిత్య సాధన',
    heroTitle: '10 నిమిషాల్లో సరిపోయే ప్రశాంతమైన నిత్య ధ్యాన సాధన.',
    heroBody: 'సరళమైన సహజ యోగ ధ్యానంతో ప్రారంభించి, సమతుల్యత మార్గదర్శకంతో స్థిరపడుతూ, మార్గదర్శిత సెషన్లు మరియు 21 రోజుల ధ్యాన మార్గంతో మీ అనుభవాన్ని మరింత లోతుగా చేసుకోండి.',
    need: 'మీకు కావలసింది: నిశ్శబ్దమైన మూల, కుర్చీ లేదా నేలపై కుషన్, మరియు కొద్దిసేపు అంతరాయం లేకుండా ఉండే సమయం.',
    rhythm: 'సరైన సమయం: ఉదయం లేదా సాయంత్రం. ఒక రోజు మిస్ అయితే, మరుసటి రోజు మృదువుగా తిరిగి ప్రారంభించండి.',
    start: 'ధ్యాన దశలను ప్రారంభించండి',
    guide: 'ధ్యాన మార్గదర్శిని డౌన్‌లోడ్ చేయండి (PDF)',
    online: 'ఆన్‌లైన్ మార్గదర్శిత ధ్యానం',
    featureCards: [
      ['ధ్యానం & బ్యాలెన్సింగ్ గైడ్ డౌన్‌లోడ్ చేయండి', 'ఇంటి వద్ద ధ్యానాన్ని స్థిరంగా కొనసాగించేందుకు సరళమైన మార్గదర్శిని ఉపయోగించండి.', 'గైడ్ డౌన్‌లోడ్ చేయండి'],
      ['ఆన్‌లైన్ మార్గదర్శిత ధ్యానంలో చేరండి', 'మార్గదర్శిత ధ్యాన సెషన్లతో మీ సాధనను మరింత లోతుగా చేసుకోండి.', 'మార్గదర్శిత ధ్యానం ప్రారంభించండి'],
      ['21 రోజుల ధ్యాన మార్గం', 'We Meditate యాప్‌తో ఇంటి సాధనను క్రమబద్ధంగా కొనసాగించండి.', ''],
    ],
    stepsHeader: ['మన నాళాల సమతుల్యత', 'మూడు మార్గదర్శిత దశలతో సూక్ష్మ వ్యవస్థను శుభ్రపరచండి', 'ధ్యానం ముందు ఎడమ, కుడి, మధ్య నాళాలను సమతుల్యం చేసేందుకు ఈ మూడు సులభమైన పద్ధతులను ఉపయోగించండి.'],
    stepsMatajiNote: 'ఈ బ్యాలెన్సింగ్ దశలను శ్రీమాతాజీ ముందు మృదువైన ధ్యాసతో, హృదయపూర్వకంగా ఆచరించండి.',
    steps: [
      ['ఎడమ నాళం శుభ్రపరచడం', 'ఎడమ నాళాన్ని శుభ్రపరచడం వల్ల అధిక భావోద్వేగం మరియు గతంలోనే ఉండిపోవడం తగ్గుతుంది.', '/meditation-steps/1.png', 'ఎడమ చేయిని ఒడిలో ఉంచి, కుడి చేయిని భూమి వైపు ఉంచండి. ఎడమ అరపై ధ్యాస ఉంచండి.', 'ఆఫర్మేషన్: మాతాజీ, దయచేసి నా ఎడమ నాళాన్ని శుభ్రపరచి మాతృభూమి ద్వారా అన్ని ప్రతికూలతలను తొలగించండి.'],
      ['కుడి నాళం శుభ్రపరచడం', 'కుడి వైపు శుభ్రపరచడం వల్ల అధిక ప్రణాళిక, ఒత్తిడిగల ఆలోచనలు తగ్గుతాయి.', '/meditation-steps/2.png', 'కుడి చేయిని ఒడిలో ఉంచి, ఎడమ చేయిని పైకి వంచి ఆకాశం వైపు ఉంచండి. కుడి అరపై ధ్యాస ఉంచండి.', 'ఆఫర్మేషన్: మాతాజీ, దయచేసి నా కుడి నాళాన్ని శుభ్రపరచి ఆకాశ తత్వం ద్వారా అన్ని ప్రతికూలతలను తొలగించండి.'],
      ['మధ్య నాళం శుభ్రపరచడం', 'ఈ రెండు నాళాలు శుభ్రమైన తర్వాత ధ్యాన స్థితిలో ఉండటం మరింత సులభమవుతుంది.', '/meditation-steps/3.png', 'రెండు చేతులను ఒడిలో ఉంచి, మీ ధ్యాసను తల పైభాగమైన సహస్రారంపై ఉంచండి.', 'ఆఫర్మేషన్: మాతాజీ, దయచేసి మాకు నిర్విచార చైతన్య స్థితిని ప్రసాదించి ఆనందంలో నిలిపించండి.'],
    ],
    subtleHeader: ['సూక్ష్మ సమతుల్యత', 'సూక్ష్మ వ్యవస్థను అర్థం చేసుకోండి', 'క్రింద ఉన్న సూక్ష్మ వ్యవస్థ చిత్రం ధ్యానం, సమతుల్యత, మరియు అంతరారూఢికి మద్దతు ఇచ్చే నాళాలు మరియు చక్రాలను చూపిస్తుంది.'],
    subtleChannels: [
      ['ఎడమ నాళం', 'ఎడమ నాళం మన భావోద్వేగాలు, కోరికలు, మరియు గతంతో ఉన్న అనుబంధాన్ని నియంత్రిస్తుంది. ఈ నాళాన్ని సమతుల్యం చేయడం ద్వారా మనల్ని వెనక్కి లాగుతున్న గతభారాన్ని తొలగించి, మళ్లీ ఉత్సాహంతో ముందుకు సాగేందుకు, మనపై నమ్మకం పెంచుకునేందుకు సహాయపడుతుంది.'],
      ['కుడి నాళం', 'కుడి నాళం మన ఆలోచనలు, చర్యలు, మరియు భవిష్యత్తుతో ఉన్న అనుబంధాన్ని సూచిస్తుంది. ఈ నాళాన్ని శుభ్రపరచడం ద్వారా ఆలోచనలను ప్రశాంతపరచి, భవిష్యత్తుపై ఉన్న ఆందోళనలను తగ్గించవచ్చు.'],
      ['మధ్య నాళం', 'మధ్య నాళం సమతుల్యత మరియు ఆరూఢి మార్గం. ఈ నాళం ద్వారా మన కుండలిని ఆరూఢి చెందినప్పుడు, అది మనల్ని ఉన్నతమైన చైతన్య స్థితికి నడిపిస్తుంది. అది ఆధ్యాత్మిక వికాసాన్ని సులభతరం చేసి, మనసుకు అతీతమైన ఆనంద స్థితికి చేరుస్తుంది.'],
    ],
    resourcesHeader: ['సాధన వనరులు', 'మార్గదర్శిత ధ్యానం మరియు ఇంటి సాధనతో కొనసాగండి', 'మీ ధ్యానాన్ని నియమితంగా కొనసాగించడానికి, మార్గదర్శిత సెషన్లతో లోతుగా అనుభవించడానికి, మరియు రోజువారీ సాధనతో అనుసంధానంగా ఉండడానికి ఈ వనరులను ఉపయోగించండి.'],
    talkHeader: ['నేటి ప్రసంగం', 'నేటి ప్రసంగంతో ధ్యానం చేయండి', 'ప్రతి రోజు శ్రీమాతాజీ కొత్త ప్రసంగం ఉంటుంది. నేటి ప్రసంగాన్ని విని నిర్విచార చైతన్య స్థితిలో నిలవండి.'],
    stores: ['యాప్ స్టోర్‌లో డౌన్‌లోడ్ చేయండి', 'గూగుల్ ప్లేలో పొందండి'],
  },
} as const;

const heroButtonBase = 'inline-flex min-h-[52px] items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-sm font-semibold transition-all duration-300 ease-out shadow-sm';
const heroButtonVariants = {
  primary: `${heroButtonBase} bg-[color:var(--primary)] text-[color:var(--on-primary)] hover:-translate-y-0.5 hover:bg-[color:var(--primary-600)] hover:shadow-soft`,
  secondary: `${heroButtonBase} border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_92%,transparent)] text-[color:var(--ink)] hover:-translate-y-0.5 hover:bg-[color:var(--surface-2)] hover:shadow-soft`,
  tertiary: `${heroButtonBase} border border-[color:var(--focus)] bg-[color:color-mix(in_srgb,var(--surface-2)_72%,transparent)] text-[color:var(--ink)] hover:-translate-y-0.5 hover:bg-[color:color-mix(in_srgb,var(--surface)_92%,transparent)] hover:shadow-soft`,
};

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Simple Daily Sahaja Yoga Meditation',
  description: 'A beginner-friendly 10-minute Sahaja Yoga meditation routine with daily steps, balancing techniques, and guided online resources.',
  path: '/meditate',
  image: '/meditate-hero.png',
});

function SectionHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="max-w-3xl">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 font-display text-[clamp(24px,2.8vw,32px)] leading-[1.2] tracking-[-0.01em] text-[color:var(--ink)]">
        {title}
      </h2>
      <p className="mt-4 text-sm leading-7 text-[color:var(--muted)] md:text-base md:leading-8">{description}</p>
    </div>
  );
}

function FeatureCard({ title, description, href, label, icon: Icon, stores }: { title: string; description: string; href?: string; label?: string; icon: IconType; stores?: Array<{ href: string; label: string }>; }) {
  return <article className="group h-full rounded-[28px] border border-[color:var(--border)] bg-[linear-gradient(135deg,_color-mix(in_srgb,var(--surface)_94%,transparent),_color-mix(in_srgb,var(--surface-2)_72%,transparent))] p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-soft md:p-8"><div className="flex h-full flex-col"><div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[color:var(--border)] bg-[linear-gradient(135deg,_color-mix(in_srgb,var(--surface)_96%,transparent),_color-mix(in_srgb,var(--surface-2)_88%,transparent))] text-[color:var(--primary)] shadow-sm dark:text-[color:var(--accent)] md:h-12 md:w-12"><Icon className="h-5 w-5" aria-hidden="true" /></div><h3 className="mt-5 text-lg font-semibold leading-7 text-[color:var(--ink)] md:mt-6 md:text-2xl">{title}</h3><p className="mt-3 text-sm leading-7 text-[color:var(--muted)] md:text-base">{description}</p><div className="mt-6">{stores ? <div className="flex flex-col gap-3">{stores.map((store) => <a key={store.label} href={store.href} target="_blank" rel="noopener noreferrer" className={`${heroButtonVariants.secondary} w-full px-4 text-center text-sm md:text-base`}>{store.label}</a>)}</div> : <div className="flex"><a href={href} target="_blank" rel="noopener noreferrer" className={`${heroButtonVariants.primary} w-full px-4 text-center text-sm md:text-base`}><span>{label}</span><FiArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></a></div>}</div></div></article>;
}

export default function MeditatePage() {
  const locale = getRequestLocale();
  const copy = content[locale];
  const featureCards = [
    { title: copy.featureCards[0][0], description: copy.featureCards[0][1], href: '/Meditation-and-Balancing-Guide.pdf', label: copy.featureCards[0][2], icon: FiBookOpen },
    { title: copy.featureCards[1][0], description: copy.featureCards[1][1], href: 'https://wemeditate.com/meditations', label: copy.featureCards[1][2], icon: FiHeadphones },
    { title: copy.featureCards[2][0], description: copy.featureCards[2][1], icon: FiSmartphone, stores: [{ href: 'https://apps.apple.com/in/app/we-meditate/id6465684494', label: copy.stores[0] }, { href: 'https://play.google.com/store/apps/details?id=co.wemeditate.sahajaapp&pcampaignid=web_share', label: copy.stores[1] }] },
  ];

  return (
    <main className="bg-[color:var(--bg)]">
      <SeoJsonLd json={[{ '@context': 'https://schema.org', '@type': 'WebPage', name: copy.heroTitle, url: absoluteUrl('/meditate'), description: copy.heroBody }]} />
      <section className="relative overflow-hidden"><div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_color-mix(in_srgb,var(--accent-200)_55%,transparent),_transparent_42%),linear-gradient(180deg,_color-mix(in_srgb,var(--surface-2)_76%,transparent),_var(--bg)_58%,_var(--bg))]" /><div className="relative mx-auto grid max-w-6xl items-center gap-7 sm:gap-12 px-[var(--gutter)] py-8 sm:py-14 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-24"><div><p className="eyebrow">{copy.heroEyebrow}</p><MaskedReveal as="h1" delay={60} text={copy.heroTitle} className="mt-3 sm:mt-5 text-[clamp(26px,4vw,46px)] font-display leading-[1.1] tracking-[-0.02em] text-[color:var(--ink)]" /><p className="mt-4 sm:mt-6 max-w-2xl text-[15.5px] leading-7 text-[color:var(--muted)] md:text-lg md:leading-8">{copy.heroBody}</p><div className="mt-5 sm:mt-8 grid gap-2.5 sm:gap-3 text-sm text-[color:var(--muted)] sm:grid-cols-2"><div className="rounded-2xl border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_80%,transparent)] px-4 py-3 sm:py-4 backdrop-blur-sm">{copy.need}</div><div className="rounded-2xl border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_80%,transparent)] px-4 py-3 sm:py-4 backdrop-blur-sm">{copy.rhythm}</div></div></div><div className="relative mx-auto w-full max-w-[320px] sm:max-w-[460px]"><div className="absolute inset-6 rounded-[32px] bg-[radial-gradient(circle_at_top,_color-mix(in_srgb,var(--accent)_28%,transparent),_transparent_58%)] blur-2xl" /><div className="relative overflow-hidden rounded-[24px] sm:rounded-[32px] border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_76%,transparent)] p-2.5 sm:p-3 shadow-soft backdrop-blur-sm"><Image src="/meditate-hero.png" alt="Calm meditation illustration" width={1200} height={850} className="h-auto w-full rounded-[18px] sm:rounded-[24px] object-cover" priority /></div></div></div></section>
      <section className="pb-4">
        <JourneyHubEntry sourcePage="meditate" autoOpen />
      </section>
      <DailyTalkOfTheDay eyebrow={copy.talkHeader[0]} title={copy.talkHeader[1]} description={copy.talkHeader[2]} />
      <section className="py-16"><div className="mx-auto max-w-6xl px-6 lg:px-8"><div className="rounded-[32px] border border-[color:var(--border)] bg-[linear-gradient(135deg,_color-mix(in_srgb,var(--surface)_94%,transparent),_color-mix(in_srgb,var(--surface-2)_90%,transparent))] p-6 shadow-sm md:p-8"><div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-start"><div><SectionHeader eyebrow={copy.subtleHeader[0]} title={copy.subtleHeader[1]} description={copy.subtleHeader[2]} /><div className="mt-8 space-y-6">{copy.subtleChannels.map((channel) => <div key={channel[0]} className="border-t border-[color:var(--border)] pt-6 first:border-t-0 first:pt-0"><h3 className="font-display text-[22px] font-medium text-[color:var(--ink)]">{channel[0]}</h3><p className="mt-3 text-sm leading-7 text-[color:var(--muted)] md:text-base">{channel[1]}</p></div>)}</div></div><div className="overflow-hidden rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-soft md:p-5"><Image src="/subtle-system.png" alt="Nadis and chakras subtle system diagram" width={1800} height={1800} className="h-auto w-full rounded-[24px] bg-[color:color-mix(in_srgb,var(--surface)_80%,transparent)]" /></div></div></div></div></section>
            <section id="daily-steps" className="scroll-mt-24 py-[clamp(56px,7vh,80px)]">
        <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
          <div className="rounded-[var(--radius-xl)] border border-[color:var(--border)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--surface)_90%,transparent),color-mix(in_srgb,var(--surface-2)_96%,transparent))] p-6 shadow-card md:p-10">
            <Reveal>
              <div className="grid items-center gap-6 lg:grid-cols-[1fr_290px] xl:grid-cols-[1fr_340px]">
                <div>
                  <SectionHeader eyebrow={copy.stepsHeader[0]} title={copy.stepsHeader[1]} description={copy.stepsHeader[2]} />
                  <p className="mt-5 max-w-2xl rounded-[var(--radius-md)] border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_86%,transparent)] px-4 py-3 text-[14.5px] leading-7 text-[color:var(--muted)]">
                    {copy.stepsMatajiNote}
                  </p>
                </div>
                <div className="mx-auto w-full max-w-[220px] sm:max-w-[240px] lg:max-w-[280px] xl:max-w-[320px]">
                  <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--border)] bg-[color:var(--surface)] p-2 shadow-soft">
                    <Image src="/maaa-with-hand.jpg" alt="Shri Mataji portrait for meditation practice" width={900} height={1200} className="h-auto w-full rounded-[var(--radius-md)] object-cover" />
                  </div>
                </div>
              </div>
            </Reveal>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {copy.steps.map((step, index) => (
                <Reveal key={step[0]} delay={index * 90}>
                  <article className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_92%,transparent)] shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-panel">
                    <div className="border-b border-[color:var(--border)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--surface-2)_94%,transparent),color-mix(in_srgb,var(--surface)_96%,transparent))] p-4">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[color:var(--primary)] font-display text-sm font-medium text-[color:var(--on-primary)] shadow-soft">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <h3 className="font-display text-xl font-medium leading-snug text-[color:var(--ink)]">{step[0]}</h3>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-4 md:p-5">
                      <div className="relative overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface-2)_72%,transparent)] p-3">
                        <div className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[color:color-mix(in_srgb,var(--accent)_40%,transparent)] bg-[color:var(--surface)] font-display text-[13px] font-medium text-[color:var(--accent)] shadow-card transition-transform duration-300 group-hover:scale-110">
                          {index + 1}
                        </div>
                        <Image src={step[2]} alt={step[0]} width={900} height={900} className="h-auto w-full rounded-[var(--radius-md)] object-contain transition-transform duration-500 group-hover:scale-[1.04]" />
                      </div>
                      <p className="mt-5 text-[14.5px] leading-[1.75] text-[color:var(--muted)]">{step[1]}</p>
                      <div className="mt-5 flex-1 rounded-[var(--radius-md)] border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface-2)_70%,transparent)] p-4">
                        <p className="text-[14.5px] leading-7 text-[color:var(--ink)]">{step[3]}</p>
                        <p className="mt-4 rounded-[var(--radius-sm)] bg-[color:var(--primary)] px-4 py-3 text-sm font-medium leading-7 text-[color:var(--on-primary)] shadow-card transition-colors duration-300 group-hover:bg-[color:var(--primary-600)]">
                          {step[4]}
                        </p>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="py-16"><div className="mx-auto max-w-6xl px-6 lg:px-8"><div className="rounded-[32px] border border-[color:var(--border)] bg-[linear-gradient(180deg,_color-mix(in_srgb,var(--surface)_88%,transparent),_color-mix(in_srgb,var(--surface-2)_95%,transparent))] p-6 shadow-sm md:p-10"><SectionHeader eyebrow={copy.resourcesHeader[0]} title={copy.resourcesHeader[1]} description={copy.resourcesHeader[2]} /><div className="mt-10 grid gap-6 lg:grid-cols-3">{featureCards.map((card) => <FeatureCard key={card.title} {...card} />)}</div></div></div></section>
    </main>
  );
}
