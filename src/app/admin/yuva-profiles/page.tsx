'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { YUVA_AGE_GROUPS } from '@/lib/yuva';

type AdminYuvaProfile = {
  _id: string;
  fullName: string;
  username?: string;
  city?: string;
  state?: string;
  ageGroup?: string;
  studyingOrProfession?: string;
  skills?: string[];
  languages?: string[];
  bio?: string;
  isPublic: boolean;
  isModeratedHidden?: boolean;
  moderationNote?: string;
  updatedAt?: string;
};

export default function AdminYuvaProfilesPage() {
  const [profiles, setProfiles] = useState<AdminYuvaProfile[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (city) params.set('city', city);
      if (ageGroup) params.set('ageGroup', ageGroup);
      if (visibility && visibility !== 'all') params.set('visibility', visibility);

      const res = await fetch(`/api/auth/admin/yuva-profiles?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'Failed to load Yuva profiles');
      }
      const list: AdminYuvaProfile[] = json.data || [];
      setProfiles(list);
      setCities(json.cities || []);
      const initialNotes: Record<string, string> = {};
      for (const item of list) {
        initialNotes[item._id] = item.moderationNote || '';
      }
      setNotesDraft(initialNotes);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to load Yuva profiles');
    } finally {
      setLoading(false);
    }
  }, [q, city, ageGroup, visibility]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProfiles();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchProfiles]);

  const updateModeration = async (
    id: string,
    payload: { isModeratedHidden?: boolean; isPublic?: boolean; moderationNote?: string }
  ) => {
    setSavingId(id);
    try {
      const res = await fetch(`/api/auth/admin/yuva-profiles/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'Failed to update moderation status');
      }
      setProfiles((prev) =>
        prev.map((item) => (item._id === id ? { ...item, ...json.data } : item))
      );
      toast.success('Moderation updated');
    } catch (err: any) {
      toast.error(err?.message || 'Update failed');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="admin-card p-6 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted)]">
          Yuva Shakti
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--ink)] md:text-4xl">
          Yuva Shakti moderation
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[color:var(--muted)]">
          Review Yuva Shakti profiles, filter by city, age group, or visibility, and pause directory listing when needed.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, @username, skill..."
            className="admin-input !py-2.5 text-sm"
          />

          <select
            aria-label="Filter by city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="admin-input !py-2.5 text-sm"
          >
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by age group"
            value={ageGroup}
            onChange={(e) => setAgeGroup(e.target.value)}
            className="admin-input !py-2.5 text-sm"
          >
            <option value="">All age groups</option>
            {YUVA_AGE_GROUPS.filter(Boolean).map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by visibility"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value)}
            className="admin-input !py-2.5 text-sm"
          >
            <option value="all">All visibility states</option>
            <option value="public">Public</option>
            <option value="private">Private</option>
            <option value="hidden">Hidden by admin</option>
          </select>
        </div>
      </section>

      <section className="admin-card p-6 md:p-8">
        {loading ? (
          <p className="text-sm text-[color:var(--muted)]">Loading Yuva profiles...</p>
        ) : profiles.length === 0 ? (
          <p className="text-sm text-[color:var(--muted)]">No matching Yuva profiles found.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {profiles.map((profile) => {
              const hidden = Boolean(profile.isModeratedHidden);
              const badge = hidden
                ? { text: 'Hidden by admin', cls: 'admin-badge-red' }
                : profile.isPublic
                  ? { text: 'Public', cls: 'admin-badge-green' }
                  : { text: 'Private', cls: 'admin-badge-yellow' };

              return (
                <article
                  key={profile._id}
                  className="flex flex-col justify-between rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface-2)]/65 p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="truncate text-lg font-semibold text-[color:var(--ink)]">
                          {profile.fullName}
                        </h2>
                        <p className="mt-0.5 text-xs text-[color:var(--muted)]">
                          {profile.username ? `@${profile.username}` : 'No username'} ·{' '}
                          {profile.city || 'No city'}
                          {profile.ageGroup ? ` · ${profile.ageGroup}` : ''}
                        </p>
                      </div>
                      <span className={`admin-badge shrink-0 ${badge.cls}`}>{badge.text}</span>
                    </div>

                    {profile.studyingOrProfession ? (
                      <p className="mt-2 text-xs font-medium text-[color:var(--ink)]">
                        {profile.studyingOrProfession}
                      </p>
                    ) : null}

                    {profile.bio ? (
                      <p className="mt-2 text-xs leading-relaxed text-[color:var(--muted)]">
                        {profile.bio}
                      </p>
                    ) : null}

                    {profile.skills && profile.skills.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {profile.skills.map((s) => (
                          <span
                            key={s}
                            className="rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[color:var(--ink)]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 space-y-3 border-t border-[color:var(--border)] pt-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">
                        Moderation note
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={200}
                          value={notesDraft[profile._id] ?? ''}
                          onChange={(e) =>
                            setNotesDraft((prev) => ({ ...prev, [profile._id]: e.target.value }))
                          }
                          placeholder="Internal reason for hiding/review..."
                          className="admin-input !py-2 text-xs"
                        />
                        <button
                          type="button"
                          disabled={savingId === profile._id}
                          onClick={() =>
                            updateModeration(profile._id, {
                              moderationNote: notesDraft[profile._id] ?? '',
                            })
                          }
                          className="admin-btn-secondary shrink-0 !px-4 !py-2 text-xs"
                        >
                          Save note
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {hidden ? (
                        <>
                          <button
                            type="button"
                            disabled={savingId === profile._id}
                            onClick={() =>
                              updateModeration(profile._id, {
                                isModeratedHidden: false,
                                isPublic: true,
                                moderationNote: notesDraft[profile._id] ?? '',
                              })
                            }
                            className="admin-btn-primary !px-4 !py-2 text-xs font-semibold"
                          >
                            Restore as Public
                          </button>
                          <button
                            type="button"
                            disabled={savingId === profile._id}
                            onClick={() =>
                              updateModeration(profile._id, {
                                isModeratedHidden: false,
                                isPublic: false,
                                moderationNote: notesDraft[profile._id] ?? '',
                              })
                            }
                            className="admin-btn-secondary !px-4 !py-2 text-xs font-semibold"
                          >
                            Un-hide (keep private)
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={savingId === profile._id}
                          onClick={() =>
                            updateModeration(profile._id, {
                              isModeratedHidden: true,
                              moderationNote: notesDraft[profile._id] ?? '',
                            })
                          }
                          className="admin-btn-secondary !px-4 !py-2 text-xs font-semibold text-[#8f2e2e]"
                        >
                          Hide from directory
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
