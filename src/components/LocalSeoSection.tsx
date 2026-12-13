'use client';

import Link from 'next/link';
import { FiArrowRight, FiClock, FiMapPin } from 'react-icons/fi';
import { useLocale, useTranslations } from '@/app/provider/localeProvider';
import Marquee from '@/components/motion/Marquee';
import { INDIAN_CITIES } from '@/data/indian-districts';

const TELANGANA_CITIES = INDIAN_CITIES.filter((c) => c.state === 'Telangana').map((c) => c.name);

const panelCopy = {
  en: {
    cardEyebrow: 'Free Local Sessions',
    cardTitle: 'Weekly meditation across Hyderabad & Telangana',
    highlights: [
      '30+ community centers across Hyderabad & nearby districts',
      'Morning (10:30 AM+) and Evening (5:00–7:00 PM) sessions',
      'Chair or floor seating · Zero fees · Beginner-friendly',
    ],
    areasLabel: 'Explore hubs:',
    hubs: ['Hyderabad', 'Gachibowli', 'Secunderabad', 'Kukatpally', 'Miyapur', 'LB Nagar'],
    guidesLabel: 'Meditation guides:',
    guides: [
      ['Free Meditation', '/free-meditation'],
      ['Kundalini Meditation', '/kundalini-meditation'],
      ['Chakra Meditation', '/chakra-meditation'],
      ['10-Min Guided Practice', '/meditate'],
    ],
  },
  te: {
    cardEyebrow: 'ఉచిత స్థానిక సెషన్లు',
    cardTitle: 'హైదరాబాద్ మరియు తెలంగాణ అంతటా వారాంత ధ్యానం',
    highlights: [
      'హైదరాబాద్ మరియు సమీప జిల్లాలలో 30+ ధ్యాన కేంద్రాలు',
      'ఉదయం (10:30 AM+) మరియు సాయంత్రం (5:00–7:00 PM) సెషన్లు',
      'కుర్చీ లేదా నేల ఆసనం · పూర్తిగా ఉచితం · ప్రారంభికులకు అనుకూలం',
    ],
    areasLabel: 'ప్రధాన ప్రాంతాలు:',
    hubs: ['Hyderabad', 'Gachibowli', 'Secunderabad', 'Kukatpally', 'Miyapur', 'LB Nagar'],
    guidesLabel: 'ధ్యాన మార్గదర్శులు:',
    guides: [
      ['ఉచిత ధ్యానం', '/free-meditation'],
      ['కుండలిని ధ్యానం', '/kundalini-meditation'],
      ['చక్ర ధ్యానం', '/chakra-meditation'],
      ['10-నిమిషాల ధ్యానం', '/meditate'],
    ],
  },
} as const;

export default function LocalSeoSection() {
  const t = useTranslations();
  const { locale } = useLocale();
  const panel = panelCopy[locale === 'te' ? 'te' : 'en'];

  const cities = TELANGANA_CITIES.length > 0 ? TELANGANA_CITIES : ['Hyderabad', 'Secunderabad', 'Warangal'];

  return (
    <section className="bg-[color:var(--surface)] overflow-hidden">
      {/* City marquee */}
      <div className="border-y border-[color:var(--border)] py-3 sm:py-4">
        <Marquee
          items={cities.map((city) => (
            <span key={city} className="flex items-center gap-6">
              <span className="text-[13.5px] sm:text-[15px] font-medium tracking-[0.14em] uppercase text-[color:var(--muted)]">
                {city}
              </span>
              <span className="h-1.5 w-1.5 rotate-45 bg-[color:var(--accent)]" aria-hidden />
            </span>
          ))}
          speed="36s"
        />
      </div>

      <div className="mx-auto max-w-[1200px] px-[var(--gutter)] py-12 sm:py-16 lg:py-20">
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div>
            <p className="eyebrow">{t('local_seo.eyebrow')}</p>
            <h2 className="mt-3 text-[clamp(24px,2.8vw,34px)] font-display leading-[1.18] tracking-[-0.02em] text-[color:var(--ink)]">
              {t('local_seo.title')}
            </h2>
            <p className="mt-4 max-w-2xl text-[15.5px] sm:text-[17px] leading-[1.7] text-[color:var(--muted)]">
              {t('local_seo.body')}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/meditation-hyderabad" className="btn btn-primary btn-sm">
                <span>{t('local_seo.cta_primary')}</span>
                <FiArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/centers" className="btn btn-secondary btn-sm">
                <FiMapPin className="h-4 w-4" aria-hidden="true" />
                <span>{t('local_seo.cta_secondary')}</span>
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-[color:var(--muted)]">
              <span className="uppercase tracking-[0.14em]">{panel.guidesLabel}</span>
              {panel.guides.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="text-[13px] font-semibold text-[color:var(--primary)] hover:underline"
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <aside className="rounded-2xl border border-[color:var(--border)] border-t-2 border-t-[color:var(--accent)] bg-[color:var(--surface-2)] p-6 shadow-sm sm:p-7">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
              <FiClock className="h-3.5 w-3.5 text-[color:var(--accent)]" aria-hidden="true" />
              <span>{panel.cardEyebrow}</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[color:var(--ink)] sm:text-xl">
              {panel.cardTitle}
            </h3>

            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[color:var(--muted)]">
              {panel.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-[8px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[color:var(--accent)]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-[color:var(--border)] pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                {panel.areasLabel}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {panel.hubs.map((hub) => (
                  <Link
                    key={hub}
                    href={`/centers?city=${encodeURIComponent(hub)}`}
                    className="rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-1 text-xs font-medium text-[color:var(--ink)] transition-colors hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                  >
                    {hub}
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
