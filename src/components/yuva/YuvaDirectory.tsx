'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import useSWR from 'swr';
import axios from 'axios';
import { FiArrowLeft, FiLogIn, FiSearch, FiStar, FiX } from 'react-icons/fi';
import YogiDashboardShell from '@/components/YogiDashboardShell';
import YuvaCard, { YuvaCardSkeleton } from './YuvaCard';
import YuvaDetailSheet from './YuvaDetailSheet';
import {
  PublicYuvaProfile,
  YUVA_LANGUAGE_OPTIONS,
  YUVA_LIMITS,
  YUVA_SKILLS_OPTIONS,
} from '@/lib/yuva';

const fetcher = (url: string) => axios.get(url).then((res) => res.data);

export default function YuvaDirectory() {
  const { status } = useSession();
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [city, setCity] = useState('');
  const [skill, setSkill] = useState('');
  const [language, setLanguage] = useState('');
  const [page, setPage] = useState(1);
  const [selectedProfile, setSelectedProfile] = useState<PublicYuvaProfile | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = new URLSearchParams();
  queryParams.set('searchOnly', '1');
  if (debouncedQ) queryParams.set('q', debouncedQ);
  if (city) queryParams.set('city', city);
  if (skill) queryParams.set('skill', skill);
  if (language) queryParams.set('language', language);
  queryParams.set('page', String(page));

  const isAuthenticated = status === 'authenticated';

  const { data, error, isLoading, mutate } = useSWR(
    isAuthenticated ? `/api/yuva-shakti?${queryParams.toString()}` : null,
    fetcher
  );

  const { data: myProfileRes } = useSWR(
    isAuthenticated ? '/api/yuva-profile' : null,
    fetcher
  );

  if (status === 'loading') {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[color:var(--bg)]">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-[color:var(--primary)]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] bg-[color:var(--bg)] px-4 py-10">
        <div className="mx-auto max-w-md rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center shadow-sm">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[color:var(--accent-200)] text-[color:var(--primary-600)]">
            <FiSearch className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[color:var(--ink)]">
            Sign in to Find Yuva Shakti
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">
            Discover fellow yuvas across cities by skills and languages for mentorship &amp; Sahaja work.
          </p>
          <Link
            href="/login?callbackUrl=/yuva-shakti"
            className="admin-btn-primary mt-6 inline-flex w-full items-center justify-center gap-2 text-sm font-semibold"
          >
            <FiLogIn className="h-4 w-4" aria-hidden="true" />
            <span>Sign in</span>
          </Link>
        </div>
      </div>
    );
  }

  const items: PublicYuvaProfile[] = data?.items || [];
  const total: number = data?.total || 0;
  const totalPages: number = data?.totalPages || 1;
  const cities: string[] = data?.cities || [];
  const hasFilters = Boolean(debouncedQ || city || skill || language);
  const myIsPublic = Boolean(myProfileRes?.profile?.isPublic);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedQ('');
    setCity('');
    setSkill('');
    setLanguage('');
    setPage(1);
  };

  return (
    <YogiDashboardShell activeKey="yuva-directory">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/profile"
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[color:var(--muted)] hover:text-[color:var(--ink)]"
        >
          <FiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Profile</span>
        </Link>
        <h1 className="text-2xl font-bold text-[color:var(--ink)] lg:text-3xl">
          Find Yuva Shakti
        </h1>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          Search by skill, degree, center, city or language to seek guidance.
        </p>

        {/* Sticky search & filters */}
        <div className="sticky top-[72px] z-20 -mx-4 mt-3 bg-[color:var(--bg)]/95 px-4 pb-3 pt-2 backdrop-blur lg:mx-0 lg:px-0">
          <div className="relative">
            <FiSearch
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              maxLength={YUVA_LIMITS.searchQuery}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Tabla, BTech, center or city"
              className="admin-input !rounded-full !py-2.5 !pl-11 pr-4 text-sm"
            />
          </div>

          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            <select
              aria-label="Filter by city"
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium outline-none transition ${
                city
                  ? 'border-[color:var(--accent)] bg-[color:var(--accent-200)] font-semibold text-[color:var(--primary-600)]'
                  : 'border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--ink)]'
              }`}
            >
              <option value="">City</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by skill"
              value={skill}
              onChange={(e) => {
                setSkill(e.target.value);
                setPage(1);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium outline-none transition ${
                skill
                  ? 'border-[color:var(--accent)] bg-[color:var(--accent-200)] font-semibold text-[color:var(--primary-600)]'
                  : 'border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--ink)]'
              }`}
            >
              <option value="">Skill</option>
              {YUVA_SKILLS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by language"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setPage(1);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium outline-none transition ${
                language
                  ? 'border-[color:var(--accent)] bg-[color:var(--accent-200)] font-semibold text-[color:var(--primary-600)]'
                  : 'border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--ink)]'
              }`}
            >
              <option value="">Language</option>
              {YUVA_LANGUAGE_OPTIONS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-1.5 text-xs font-medium text-[color:var(--ink)] hover:bg-[color:var(--surface-2)]"
              >
                <FiX className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Private-profile nudge */}
        {myProfileRes && !myIsPublic ? (
          <div className="mb-4 flex items-center gap-3 rounded-[24px] border border-[color:var(--accent)] bg-[color:var(--accent-200)]/85 px-4 py-3 text-xs text-[color:var(--ink)]">
            <FiStar className="h-4 w-4 shrink-0 text-[color:var(--primary-600)]" aria-hidden="true" />
            <span className="flex-1">
              Your profile is private. Turn on visibility so other yuvas can find you.
            </span>
            <Link
              href="/profile/yuva-shakti"
              className="shrink-0 font-semibold text-[color:var(--primary-600)] underline"
            >
              Edit
            </Link>
          </div>
        ) : null}

        {/* Result count */}
        {!isLoading && !error && total > 0 ? (
          <p className="mb-3 text-xs text-[color:var(--muted)]">
            {total} yuva{total === 1 ? '' : 's'} found
          </p>
        ) : null}

        {/* Content states */}
        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <YuvaCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center shadow-sm">
            <p className="text-lg font-bold text-[color:var(--ink)]">
              We couldn&apos;t load the directory
            </p>
            <p className="mt-1 text-xs text-[color:var(--muted)]">
              Please check your connection and try again.
            </p>
            <button
              type="button"
              onClick={() => mutate()}
              className="admin-btn-primary mt-4 !py-2.5 text-sm"
            >
              Try again
            </button>
          </div>
        ) : !hasFilters ? (
          <div className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center shadow-sm">
            <p className="text-lg font-bold text-[color:var(--ink)]">
              Search to find a Yuva Shakti mentor
            </p>
            <p className="mt-1 text-xs text-[color:var(--muted)]">
              Profiles are hidden by default. Search a skill, hobby, degree (e.g. BTech), or center.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {['Tabla', 'Harmonium', 'BTech', 'Tech / IT', 'Singing', 'Event Support'].map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setSearchInput(topic);
                    setDebouncedQ(topic);
                    setPage(1);
                  }}
                  className="rounded-full border border-[color:var(--border)] bg-[color:var(--bg)] px-3.5 py-1.5 text-xs font-medium text-[color:var(--ink)] transition hover:border-[color:var(--accent)]"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center shadow-sm">
            <p className="text-lg font-bold text-[color:var(--ink)]">No yuvas found</p>
            <p className="mt-1 text-xs text-[color:var(--muted)]">
              Try another city, skill or language.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="admin-btn-secondary !py-2.5 text-sm"
                >
                  Clear filters
                </button>
              ) : null}
              <Link
                href="/profile/yuva-shakti"
                className="admin-btn-primary !py-2.5 text-sm font-semibold"
              >
                Complete my Yuva Shakti Profile
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <YuvaCard
                  key={item.username}
                  profile={item}
                  onClick={() => setSelectedProfile(item)}
                />
              ))}
            </div>

            {totalPages > 1 ? (
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="admin-btn-secondary !py-2 text-xs disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="numeric-font text-xs text-[color:var(--muted)]">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="admin-btn-secondary !py-2 text-xs disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>

      <YuvaDetailSheet
        profile={selectedProfile}
        onClose={() => setSelectedProfile(null)}
      />
    </YogiDashboardShell>
  );
}
