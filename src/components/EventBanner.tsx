'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Slider from 'react-slick';
import { FiArrowRight, FiCalendar, FiClock, FiMapPin } from 'react-icons/fi';
import { AppEvent, getEventDateLabel, getEventExcerpt } from '@/lib/events';
import { useTranslations } from '@/app/provider/localeProvider';
export default function EventBanner({ initialEvents = [] }: { initialEvents?: AppEvent[] }) {
  const t = useTranslations();
  const [events, setEvents] = useState<AppEvent[]>(initialEvents);
  const [loading, setLoading] = useState(initialEvents.length === 0);

  useEffect(() => {
    if (initialEvents.length > 0) {
      setEvents(initialEvents);
      setLoading(false);
      return;
    }

    const fetchEvents = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/events?limit=8&state=Telangana');
        const data = await response.json();
        if (data?.status === 200 && data?.data?.length > 0) {
          setEvents(data.data);
        }
      } catch (error) {
        console.error('Error fetching events:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [initialEvents]);

  const sliderSettings = {
    dots: true,
    infinite: events.length > 1,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: events.length > 1,
    autoplaySpeed: 3800,
    arrows: false,
    adaptiveHeight: true,
    swipe: events.length > 1,
    swipeToSlide: events.length > 1,
    draggable: events.length > 1,
    touchMove: events.length > 1,
    pauseOnHover: true,
  };

  if (loading) {
    return null;
  }

  if (events.length === 0) return null;

  return (
    <section id="events" className="bg-[linear-gradient(180deg,_color-mix(in_srgb,var(--surface-2)_92%,transparent),_color-mix(in_srgb,var(--bg)_92%,transparent))] py-6 sm:py-10 md:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-5 md:mb-8 flex flex-col gap-2 md:gap-3 text-center md:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[color:var(--muted)]">{t('event_banner.eyebrow')}</p>
          <div className="flex flex-col gap-2 md:gap-3 md:flex-row md:items-end md:justify-between">
            <h2 className="text-2xl font-semibold tracking-tight text-[color:var(--ink)] md:text-4xl">{t('event_banner.upcoming_events')}</h2>
            <p className="max-w-2xl text-sm leading-6 sm:leading-7 text-[color:var(--muted)] md:text-base">
              {t('event_banner.desc')}
            </p>
          </div>
        </div>

        <Slider {...sliderSettings}>
          {events.map((event) => (
            <div key={event._id} className="px-1 sm:px-2 pb-4">
              <HomeEventCard event={event} />
            </div>
          ))}
        </Slider>
      </div>
    </section>
  );
}

function HomeEventCard({ event }: { event: AppEvent }) {
  const t = useTranslations();
  const hasRemoteImage = !!event.image && /^https?:\/\//.test(event.image);
  const isFreeEntry =
    (event.priceBelow12 ?? 1000) === 0 &&
    (event.price12To24 ?? 1800) === 0 &&
    (event.price25AndAbove ?? 2600) === 0;

  return (
    <Link
      href={`/register-event/${event._id}`}
      className="group block overflow-hidden rounded-[24px] sm:rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(16,16,16,0.12)]"
    >
      <div className="grid gap-0 md:grid-cols-[0.95fr_1.05fr]">
        <div className="relative min-h-[190px] sm:min-h-[240px] md:min-h-[260px] overflow-hidden bg-[linear-gradient(160deg,_color-mix(in_srgb,var(--accent-200)_72%,transparent),_color-mix(in_srgb,var(--surface-2)_86%,transparent),_color-mix(in_srgb,var(--surface)_88%,transparent))]">
          {event.image ? (
            <Image
              src={event.image}
              alt={event.title}
              width={960}
              height={720}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              unoptimized={hasRemoteImage}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 sm:p-8">
              <div className="rounded-full border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_84%,transparent)] px-5 py-3 text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-[color:var(--primary)]">
                {t('event_banner.default_badge')}
              </div>
            </div>
          )}

          {/* {isFreeEntry ? (
            <div className="absolute left-4 top-4 z-10 inline-flex items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_96%,transparent)] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--primary)] shadow-[0_10px_24px_rgba(0,0,0,0.18)] backdrop-blur-sm">
              Free Entry
            </div>
          ) : null} */}

          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/10 to-transparent md:hidden" />
        </div>

        <div className="flex flex-col p-4 sm:p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm text-[color:var(--muted)]">
            <span className="inline-flex items-center gap-2 rounded-full bg-[color:var(--surface-2)] px-3 py-1">
              <FiCalendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span className="numeric-font">{getEventDateLabel(event.date, event.endDate)}</span>
            </span>
            <span className="numeric-font inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] px-3 py-1">
              <FiClock className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              {event.time}
            </span>
          </div>

          <h3 className="mt-3 sm:mt-5 text-xl sm:text-2xl font-semibold tracking-tight text-[color:var(--ink)] md:text-3xl">{event.title}</h3>
          <p className="mt-2 sm:mt-4 text-sm leading-6 sm:leading-7 text-[color:var(--muted)] md:text-base">
            {getEventExcerpt(event.description, 160)}
          </p>

          <div className="mt-3 sm:mt-5 flex items-start gap-2 text-sm leading-6 sm:leading-7 text-[color:var(--muted)] md:text-base">
            <FiMapPin className="mt-1 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{event.location}</span>
          </div>

          <div className="mt-5 sm:mt-8 flex items-center justify-between">
            <span className="inline-flex items-center justify-center whitespace-nowrap rounded-full bg-[color:var(--primary)] px-5 py-2.5 text-sm font-semibold text-[color:var(--on-primary)] transition-colors duration-300 group-hover:bg-[color:var(--primary-600)]">
              {t('event_banner.register_now')}
            </span>
            <FiArrowRight className="h-5 w-5 text-[color:var(--primary)] transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
          </div>
        </div>
      </div>
    </Link>
  );
}
