'use client';

import Image from 'next/image'
import Link from 'next/link'
import React from 'react'
import Reveal from '@/components/motion/Reveal'
import MaskedReveal from '@/components/motion/MaskedReveal'
import CountUp from '@/components/motion/CountUp'
import { useTranslations } from '@/app/provider/localeProvider';

const Guide = () => {
  const t = useTranslations();

  return (
    <section className="overflow-hidden py-10 sm:py-14 lg:py-[clamp(72px,9vh,104px)] bg-[color:var(--surface-2)]">
      <div className="mx-auto max-w-[1200px] px-[var(--gutter)]">
        {/* Shri Mataji */}
        <div className="grid items-center gap-7 sm:gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal variant="scale" className="relative order-2 lg:order-1">
            <div className="pointer-events-none hidden sm:block absolute -left-8 -top-8 h-40 w-40 rounded-full bg-[color:color-mix(in_srgb,var(--accent-200)_60%,transparent)] blur-3xl" />
            <div className="arch relative mx-auto h-[280px] w-[210px] sm:h-[360px] sm:w-[270px] overflow-hidden border border-[color:var(--border)] bg-[color:var(--surface)] shadow-panel md:h-[500px] md:w-[360px]">
              <Image
                src="/maaaa.jpg"
                alt="Shri Mataji"
                fill
                sizes="(max-width: 640px) 210px, (max-width: 768px) 270px, 360px"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[color:color-mix(in_srgb,var(--primary-700)_25%,transparent)] via-transparent to-transparent" />
            </div>
            <div className="mx-auto -mt-2 flex h-10 w-32 sm:h-12 sm:w-36 items-center justify-center rounded-b-[20px] border border-t-0 border-[color:var(--border)] bg-[color:var(--surface)] shadow-card">
              <p className="eyebrow !tracking-[0.24em] sm:!tracking-[0.28em]">Shri Mataji</p>
            </div>
          </Reveal>

          <div className="order-1 lg:order-2">
            <p className="eyebrow">{t('guide.our_mother')}</p>
            <MaskedReveal
              as="h2"
              delay={60}
              text={t('guide.shri_mataji')}
              className="mt-3 sm:mt-4 text-[clamp(26px,4vw,44px)] font-display leading-[1.1] tracking-[-0.015em] text-[color:var(--ink)]"
            />
            <p className="mt-4 sm:mt-6 max-w-xl text-[15.5px] sm:text-[17px] leading-[1.65] sm:leading-[1.75] text-[color:var(--muted)]">
              {t('guide.shri_mataji_body')}
            </p>
            <Link href="/shri-mataji" className="btn btn-primary btn-icon-shift mt-5 sm:mt-8">
              {t('guide.know_more')}
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5-5 5M6 12h12" />
              </svg>
            </Link>
          </div>
        </div>

        {/* Corporate */}
        <div className="relative mt-12 sm:mt-16 lg:mt-24 overflow-hidden rounded-[var(--radius-lg)] sm:rounded-[var(--radius-xl)]">
          <div className="relative h-[200px] sm:h-[300px] md:h-[380px]">
            <Image
              src="/corporate.jpg"
              alt="Corporate wellness and meditation"
              fill
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[color:color-mix(in_srgb,var(--primary-700)_85%,transparent)] via-[color:color-mix(in_srgb,var(--primary-700)_60%,transparent)] to-[color:color-mix(in_srgb,var(--primary-700)_35%,transparent)]" />
          </div>

          {/* Overlapping content card */}
          <Reveal delay={100} className="relative z-10 -mt-16 sm:-mt-24 mx-auto max-w-2xl px-3 md:-mt-32 md:px-0">
            <div className="rounded-[var(--radius-lg)] sm:rounded-[var(--radius-xl)] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 sm:p-7 shadow-pop md:p-10">
              <h2 className="text-[clamp(21px,2.6vw,30px)] font-display leading-[1.25] text-[color:var(--ink)]">
                {t('guide.corporate_title')}
              </h2>
              <p className="mt-2.5 sm:mt-3 text-[14.5px] sm:text-[15px] leading-[1.65] sm:leading-[1.7] text-[color:var(--muted)]">
                {t('guide.corporate_body')}
              </p>

              <div className="mt-5 sm:mt-7">
                <p className="eyebrow text-center">{t('guide.impact')}</p>
                <div className="mt-3 sm:mt-4 grid grid-cols-2 gap-3.5 sm:gap-5 sm:grid-cols-4">
                  {[
                    { label: t('guide.orgs'), value: 300, suffix: '+' },
                    { label: t('guide.employees'), value: 50, suffix: 'K+' },
                    { label: t('guide.countries'), value: 25, suffix: '+' },
                    { label: t('guide.years'), value: 30, suffix: '+' },
                  ].map((item) => (
                    <div key={item.label} className="text-center">
                      <CountUp
                        value={item.value}
                        suffix={item.suffix}
                        className="font-display text-[clamp(22px,2.6vw,32px)] font-medium text-[color:var(--ink)]"
                      />
                      <p className="mt-0.5 sm:mt-1 text-[12px] sm:text-[12.5px] leading-snug text-[color:var(--muted)]">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 sm:mt-8 flex justify-center">
                <Link href="/corporate-register" className="btn btn-primary">
                  {t('guide.corporate_cta')}
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export default Guide
