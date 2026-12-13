"use client";

import React, { useEffect, useMemo, useState } from "react";
import useSWR, { mutate } from "swr";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useLocale } from "@/app/provider/localeProvider";
import type { PublicCenter } from "@/lib/centers";
import {
  CENTER_WEEKDAYS,
  centerMatchesDay,
  centerMatchesTime,
  centerSlug,
  extractCenterDays,
  formatCenterTime,
  getTimePeriod,
  parseCenterStartHour,
} from "@/lib/centers";

type Connection = {
  centerId: string;
  connectionType: "joined";
};

const languageCopy = {
  en: {
    title: "Centers",
    finder: "Find a center near you",
    welcome: "All sessions are always free. It would be our honour to have you visit our meditation centers.",
    address: "Address",
    day: "Day",
    time: "Time",
    contact: "Contact",
    join: "Follow",
    joined: "Following",
    updates: "Updates",
    announcements: "Announcements",
    search: "Search by zone, city, or address",
    always_free: "All sessions are always free",
    outside: "Looking for centers outside Telangana? Find them",
    here: "here",
    loading: "Loading centers",
    load_error: "Failed to load centers.",
    default_city: "Hyderabad",
    view_details: "View details",
    centers_count: "centers",
    showing_prefix: "Showing",
    of: "of",
    all: "All",
    all_areas: "All areas",
    all_days: "All days",
    weekends: "Weekends",
    weekdays: "Weekdays",
    all_times: "All times",
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    exact_time: "Exact time",
    filter_day: "Day",
    filter_time: "Time",
    filter_area: "Area",
    more_areas: "more areas",
    fewer_areas: "Show fewer",
    clear_filters: "Clear filters",
    no_results: "No centers match your selected filters — try another day, time, or clear filters.",
    day_labels: {
      Sunday: "Sunday",
      Monday: "Monday",
      Tuesday: "Tuesday",
      Wednesday: "Wednesday",
      Thursday: "Thursday",
      Friday: "Friday",
      Saturday: "Saturday",
    },
  },
  te: {
    title: "కేంద్రాలు",
    finder: "మీకు దగ్గరలోని కేంద్రాన్ని కనుగొనండి",
    welcome: "అన్ని సెషన్లు ఎప్పుడూ ఉచితం. మా ధ్యాన కేంద్రాలను సందర్శించడం మాకు గౌరవంగా ఉంటుంది.",
    address: "చిరునామా",
    day: "రోజు",
    time: "సమయం",
    contact: "సంప్రదింపు",
    join: "ఫాలో అవ్వండి",
    joined: "ఫాలో అవుతున్నారు",
    updates: "అప్‌డేట్లు",
    announcements: "ప్రకటనలు",
    search: "జోన్, నగరం లేదా చిరునామా ద్వారా వెతకండి",
    always_free: "అన్ని సెషన్లు ఎప్పుడూ ఉచితం",
    outside: "తెలంగాణ వెలుపల కేంద్రాలను కనుగొనాలంటే",
    here: "ఇక్కడ",
    loading: "కేంద్రాలు లోడ్ అవుతున్నాయి",
    load_error: "కేంద్రాలను లోడ్ చేయలేకపోయాం.",
    default_city: "హైదరాబాద్",
    view_details: "వివరాలు చూడండి",
    centers_count: "కేంద్రాలు",
    showing_prefix: "చూపిస్తున్నవి",
    of: "లో",
    all: "అన్నీ",
    all_areas: "అన్ని ప్రాంతాలు",
    all_days: "అన్ని రోజులు",
    weekends: "వారాంతం",
    weekdays: "వారపు రోజులు",
    all_times: "అన్ని సమయాలు",
    morning: "ఉదయం",
    afternoon: "మధ్యాహ్నం",
    evening: "సాయంత్రం",
    exact_time: "నిర్దిష్ట సమయం",
    filter_day: "రోజు",
    filter_time: "సమయం",
    filter_area: "ప్రాంతం",
    more_areas: "మరిన్ని ప్రాంతాలు",
    fewer_areas: "తక్కువ చూపించు",
    clear_filters: "ఫిల్టర్లు క్లియర్ చేయండి",
    no_results: "మీ ఫిల్టర్లకు సరిపోయే కేంద్రాలు లేవు — వేరే రోజు లేదా సమయం ప్రయత్నించండి.",
    day_labels: {
      Sunday: "ఆదివారం",
      Monday: "సోమవారం",
      Tuesday: "మంగళవారం",
      Wednesday: "బుధవారం",
      Thursday: "గురువారం",
      Friday: "శుక్రవారం",
      Saturday: "శనివారం",
    },
  },
} as const;

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Request failed with status ${res.status}`);
  }
  return res.json();
};

const normalizeConnection = (item: any): Connection => ({
  centerId: String(item.centerId),
  connectionType: "joined",
});

export default function CentersClient({ initialCenters }: { initialCenters: PublicCenter[] }) {
  const { status } = useSession();
  const { locale } = useLocale();
  const {
    data: centers = initialCenters,
    error,
    isLoading,
  } = useSWR<PublicCenter[]>("/api/auth/centers", fetcher, {
    fallbackData: initialCenters,
    dedupingInterval: 60000,
    revalidateIfStale: false,
    revalidateOnFocus: false,
  });
  const { data: connectionsResponse } = useSWR(status === "authenticated" ? "/api/center-connections" : null, fetcher);
  const [query, setQuery] = useState("");
  const [zoneFilter, setZoneFilter] = useState("all");
  const [dayFilter, setDayFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("all");
  const [showAllZones, setShowAllZones] = useState(false);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const cityParam = params.get("city") || params.get("q");
    const zoneParam = params.get("zone");
    const dayParam = params.get("day");
    const timeParam = params.get("time");
    if (cityParam) setQuery(cityParam);
    if (zoneParam) setZoneFilter(zoneParam);
    if (dayParam) setDayFilter(dayParam);
    if (timeParam) setTimeFilter(timeParam);
  }, []);
  const connections = ((connectionsResponse?.data || []) as any[]).map(normalizeConnection);
  const copy = languageCopy[locale as keyof typeof languageCopy] || languageCopy.en;

  const allZones = useMemo(() => {
    const zoneSet = new Set(centers.map((c) => c.zone).filter(Boolean));
    return Array.from(zoneSet).sort();
  }, [centers]);

  const availableDays = useMemo(() => {
    const present = new Set<string>();
    centers.forEach((c) => {
      extractCenterDays(c.day || "").forEach((d) => present.add(d));
    });
    return CENTER_WEEKDAYS.filter((day) => present.has(day));
  }, [centers]);

  const availablePeriods = useMemo(() => {
    const periods = new Set<string>();
    centers.forEach((c) => {
      const p = getTimePeriod(c.time || "");
      if (p) periods.add(p);
    });
    return (["morning", "afternoon", "evening"] as const).filter((p) => periods.has(p));
  }, [centers]);

  const availableTimes = useMemo(() => {
    const seen = new Map<string, number>();
    centers.forEach((c) => {
      if (!c.time?.trim()) return;
      const formatted = formatCenterTime(c.time);
      const hour = parseCenterStartHour(c.time) ?? 99;
      if (!seen.has(formatted)) {
        seen.set(formatted, hour);
      }
    });
    return Array.from(seen.entries())
      .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]))
      .map(([formatted]) => formatted);
  }, [centers]);

  const hasActiveFilters =
    query.trim() !== "" || zoneFilter !== "all" || dayFilter !== "all" || timeFilter !== "all";

  const clearAllFilters = () => {
    setQuery("");
    setZoneFilter("all");
    setDayFilter("all");
    setTimeFilter("all");
  };

  const filteredCenters = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return centers.filter((center) => {
      if (zoneFilter !== "all" && center.zone.toLowerCase() !== zoneFilter.toLowerCase()) {
        return false;
      }
      if (!centerMatchesDay(center.day || "", dayFilter)) {
        return false;
      }
      if (!centerMatchesTime(center.time || "", timeFilter)) {
        return false;
      }
      if (!normalized) {
        return true;
      }

      return [center.zone, center.city, center.address, center.day, formatCenterTime(center.time || "")]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(normalized));
    });
  }, [centers, query, zoneFilter, dayFilter, timeFilter]);

  const isFollowing = (centerId: string) =>
    connections.some((item) => item.centerId === String(centerId) && item.connectionType === "joined");

  const toggleConnection = async (centerId: string) => {
    const normalizedCenterId = String(centerId);
    const exists = isFollowing(normalizedCenterId);
    const connectionType = "joined";
    const url = `/api/center-connections?centerId=${encodeURIComponent(normalizedCenterId)}&connectionType=${connectionType}`;
    const key = `${normalizedCenterId}-${connectionType}`;

    setPendingKey(key);

    const optimistic = exists
      ? connections.filter((item) => !(item.centerId === normalizedCenterId && item.connectionType === "joined"))
      : [...connections, { centerId: normalizedCenterId, connectionType }];

    mutate("/api/center-connections", { status: 200, data: optimistic }, false);

    try {
      const response = await fetch(url, {
        method: exists ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: exists ? undefined : JSON.stringify({ centerId: normalizedCenterId, connectionType }),
      });

      if (!response.ok) {
        throw new Error("Unable to update center preference.");
      }

      await mutate("/api/center-connections");
    } catch (toggleError) {
      console.error(toggleError);
      await mutate("/api/center-connections");
    } finally {
      setPendingKey(null);
    }
  };

  if (error) return <div className="mt-4 text-center text-red-600">{copy.load_error}</div>;
  if (isLoading && centers.length === 0) return <div className="mt-4 text-center">{copy.loading}</div>;

  const visibleZones = showAllZones || zoneFilter !== "all" ? allZones : allZones.slice(0, 10);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-4 pt-4 sm:pt-6 lg:px-6 lg:pt-8">
      <div className="relative overflow-hidden rounded-[var(--radius-lg)] sm:rounded-[var(--radius-xl)] border border-[color:var(--border)] bg-[radial-gradient(70%_120%_at_12%_0%,color-mix(in_srgb,var(--accent)_9%,transparent),transparent_55%),linear-gradient(135deg,color-mix(in_srgb,var(--surface)_94%,transparent),color-mix(in_srgb,var(--surface-2)_86%,transparent))] px-4 py-5 sm:px-6 sm:py-8 shadow-card md:px-10 md:py-10">
        <div aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rotate-45 border border-[color:color-mix(in_srgb,var(--accent)_25%,transparent)]" />
        <p className="eyebrow">{copy.finder}</p>
        <h1 className="mt-2 sm:mt-3 font-display text-[clamp(26px,3.4vw,40px)] leading-[1.15] tracking-[-0.015em] text-[color:var(--ink)]">
          {copy.title}
        </h1>
        <p className="mt-2 max-w-2xl text-[14.5px] sm:text-base leading-relaxed text-[color:var(--muted)]">
          {copy.welcome}
        </p>
        <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[color:color-mix(in_srgb,var(--accent)_40%,transparent)] bg-[color:color-mix(in_srgb,var(--accent)_10%,transparent)] px-3.5 py-1.5 text-[12.5px] sm:text-[13px] font-semibold text-[color:var(--accent)]">
            <span className="h-1.5 w-1.5 rotate-45 bg-[color:var(--accent)]" aria-hidden />
            {copy.always_free}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--surface)_80%,transparent)] px-3.5 py-1.5 text-[12.5px] sm:text-[13px] font-medium text-[color:var(--muted)]">
            {hasActiveFilters ? `${filteredCenters.length} / ` : ""}{centers.length} {copy.centers_count}
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="mb-5 mt-4 sm:mb-7 sm:mt-6 rounded-[var(--radius-lg)] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 sm:p-5 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-center">
          <div className="relative">
            <svg
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[color:var(--muted)]"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="admin-input admin-input-with-icon w-full pr-10"
              placeholder={copy.search}
              aria-label={copy.search}
            />
            {query.trim() ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={copy.clear_filters}
                className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-sm text-[color:var(--muted)] hover:bg-[color:var(--surface-2)] hover:text-[color:var(--ink)]"
              >
                ×
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2.5 md:flex md:items-center">
            <label className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                {copy.filter_day}
              </span>
              <select
                value={dayFilter}
                onChange={(e) => setDayFilter(e.target.value)}
                aria-label={copy.filter_day}
                className="admin-input min-h-[42px] py-2 pr-8 text-sm md:w-40"
              >
                <option value="all">{copy.all_days}</option>
                <option value="weekends">{copy.weekends}</option>
                <option value="weekdays">{copy.weekdays}</option>
                {availableDays.map((day) => (
                  <option key={day} value={day}>
                    {copy.day_labels[day]}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 md:flex-row md:items-center md:gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                {copy.filter_time}
              </span>
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                aria-label={copy.filter_time}
                className="admin-input min-h-[42px] py-2 pr-8 text-sm md:w-40"
              >
                <option value="all">{copy.all_times}</option>
                {availablePeriods.map((period) => (
                  <option key={period} value={period}>
                    {copy[period]}
                  </option>
                ))}
                {availableTimes.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Quick Day & Time pills + Area chips */}
        <div className="mt-3.5 space-y-2.5 border-t border-[color:var(--border)] pt-3.5">
          <div className="hide-scrollbar flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            <span className="mr-1 shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
              {copy.filter_day}:
            </span>
            {[
              { id: "all", label: copy.all },
              { id: "Sunday", label: copy.day_labels.Sunday },
              { id: "Saturday", label: copy.day_labels.Saturday },
              { id: "weekdays", label: copy.weekdays },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDayFilter(item.id)}
                className={`shrink-0 min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  dayFilter === item.id
                    ? "bg-[color:var(--primary)] text-[color:var(--on-primary)]"
                    : "border border-[color:var(--border)] bg-[color:var(--bg)] text-[color:var(--muted)] hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                }`}
              >
                {item.label}
              </button>
            ))}

            <span className="mx-1.5 hidden h-4 w-px bg-[color:var(--border)] sm:inline-block" aria-hidden />
            <span className="mr-1 shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
              {copy.filter_time}:
            </span>
            {[
              { id: "all", label: copy.all },
              ...availablePeriods.map((p) => ({ id: p, label: copy[p] })),
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTimeFilter(item.id)}
                className={`shrink-0 min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  timeFilter === item.id
                    ? "bg-[color:var(--primary)] text-[color:var(--on-primary)]"
                    : "border border-[color:var(--border)] bg-[color:var(--bg)] text-[color:var(--muted)] hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {allZones.length > 0 && (
            <div className="hide-scrollbar flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
              <span className="mr-1 shrink-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                {copy.filter_area}:
              </span>
              <button
                type="button"
                onClick={() => setZoneFilter("all")}
                className={`shrink-0 min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  zoneFilter === "all"
                    ? "bg-[color:var(--primary)] text-[color:var(--on-primary)]"
                    : "border border-[color:var(--border)] bg-[color:var(--bg)] text-[color:var(--muted)] hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                }`}
              >
                {copy.all_areas}
              </button>
              {visibleZones.map((zone) => (
                <button
                  key={zone}
                  type="button"
                  onClick={() => setZoneFilter(zoneFilter === zone ? "all" : zone)}
                  className={`shrink-0 min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    zoneFilter.toLowerCase() === zone.toLowerCase()
                      ? "bg-[color:var(--primary)] text-[color:var(--on-primary)]"
                      : "border border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--muted)] hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                  }`}
                >
                  {zone}
                </button>
              ))}
              {allZones.length > 10 && zoneFilter === "all" && (
                <button
                  type="button"
                  onClick={() => setShowAllZones((v) => !v)}
                  className="shrink-0 min-h-[36px] rounded-full border border-dashed border-[color:var(--border-strong)] px-3.5 py-1.5 text-xs font-semibold text-[color:var(--primary)] hover:bg-[color:var(--surface-2)]"
                >
                  {showAllZones ? copy.fewer_areas : `+${allZones.length - 10} ${copy.more_areas}`}
                </button>
              )}
            </div>
          )}
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--border)] pt-3 text-xs text-[color:var(--muted)]">
            <span>
              {copy.showing_prefix} <strong className="text-[color:var(--ink)]">{filteredCenters.length}</strong>{" "}
              {copy.of} {centers.length} {copy.centers_count}
            </span>
            <button
              type="button"
              onClick={clearAllFilters}
              className="font-semibold text-[color:var(--primary)] underline underline-offset-2 hover:text-[color:var(--primary-600)]"
            >
              {copy.clear_filters}
            </button>
          </div>
        )}
      </div>

      {filteredCenters.length === 0 ? (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--border)] py-16 px-4 text-center">
          <span className="mx-auto block h-2.5 w-2.5 rotate-45 bg-[color:color-mix(in_srgb,var(--accent)_60%,transparent)]" aria-hidden />
          <p className="mt-4 text-[color:var(--muted)]">{copy.no_results}</p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="btn btn-secondary btn-sm mt-5"
          >
            {copy.clear_filters}
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredCenters.map((center) => {
            const joined = isFollowing(center._id);

            return (
              <article
                key={center._id}
                className="flex h-full flex-col rounded-[var(--radius-lg)] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-panel"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/centers/${centerSlug(center)}`}
                      className="font-display text-lg font-medium leading-snug text-[color:var(--ink)] transition-colors hover:text-[color:var(--primary)]"
                    >
                      {center.zone}
                    </Link>
                    <p className="mt-0.5 text-sm text-[color:var(--muted)]">{center.city || copy.default_city}</p>
                  </div>
                  {status === "authenticated" ? (
                    <button
                      type="button"
                      onClick={() => toggleConnection(center._id)}
                      disabled={pendingKey === `${center._id}-joined`}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 ${
                        joined
                          ? "bg-[color:var(--primary)] text-[color:var(--on-primary)]"
                          : "border border-[color:var(--border)] text-[color:var(--ink)] hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                      }`}
                    >
                      {pendingKey === `${center._id}-joined` ? "..." : joined ? copy.joined : copy.join}
                    </button>
                  ) : null}
                </div>

                <div className="mt-4 flex-1 space-y-2.5 text-sm text-[color:var(--muted)]">
                  <div className="flex gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                      <span className="h-1 w-1 rotate-45 bg-[color:var(--accent)]" aria-hidden />
                    </span>
                    <span className="shrink-0 font-medium text-[color:var(--ink)]">{copy.day}</span>
                    <span>{center.day}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                      <span className="h-1 w-1 rotate-45 bg-[color:var(--accent)]" aria-hidden />
                    </span>
                    <span className="shrink-0 font-medium text-[color:var(--ink)]">{copy.time}</span>
                    <span className="numeric-font">{formatCenterTime(center.time)}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                      <span className="h-1 w-1 rotate-45 bg-[color:var(--accent)]" aria-hidden />
                    </span>
                    <span className="shrink-0 font-medium text-[color:var(--ink)]">{copy.contact}</span>
                    <span className="numeric-font">{center.contactNumbers}</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-[color:var(--border)]">
                    <p className="leading-relaxed">
                      <span className="font-medium text-[color:var(--ink)]">{copy.address}: </span>
                      {center.address}
                    </p>
                  </div>

                  {center.weeklyUpdate ? (
                    <p className="pt-3 text-sm leading-relaxed text-[color:var(--muted)]">
                      <span className="font-medium text-[color:var(--ink)]">{copy.updates}: </span>
                      {center.weeklyUpdate}
                    </p>
                  ) : null}

                  {center.announcement ? (
                    <p className="text-sm leading-relaxed text-[color:var(--ink)]">
                      <span className="font-medium">{copy.announcements}: </span>
                      {center.announcement}
                    </p>
                  ) : null}
                </div>

                <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                  <Link
                    href={`/centers/${centerSlug(center)}`}
                    className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 text-sm font-medium text-[color:var(--primary)] transition-colors hover:underline"
                  >
                    {copy.view_details}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                  </Link>
                  {center.link ? (
                    <a
                      href={center.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-[color:var(--border)] px-3 py-1.5 text-xs font-medium text-[color:var(--muted)] transition-colors hover:border-[color:var(--primary)] hover:text-[color:var(--primary)]"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      Open Maps
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="my-12 text-center">
        <p className="text-sm text-[color:var(--muted)]">
          {copy.outside}{" "}
          <a
            href="https://sycenters.org/centers"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[color:var(--primary)] underline"
          >
            {copy.here}
          </a>
        </p>
      </div>
    </div>
  );
}
