'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import useSWR from 'swr';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiCheck, FiLock, FiSearch } from 'react-icons/fi';
import YogiDashboardShell from '@/components/YogiDashboardShell';
import CityPicker from '@/components/CityPicker';
import YuvaAvatar from './YuvaAvatar';
import YuvaCard from './YuvaCard';
import YuvaDetailSheet from './YuvaDetailSheet';
import TagSelector from './TagSelector';
import {
  OwnerYuvaProfile,
  YUVA_AGE_GROUPS,
  YUVA_HOBBY_OPTIONS,
  YUVA_LANGUAGE_OPTIONS,
  YUVA_LIMITS,
  YUVA_SKILLS_OPTIONS,
  YUVA_USERNAME_RE,
  normalizeUsername,
  resolveCityState,
} from '@/lib/yuva';

const fetcher = (url: string) => axios.get(url).then((res) => res.data);

const EMPTY_FORM: OwnerYuvaProfile = {
  fullName: '',
  username: '',
  avatarUrl: '',
  city: '',
  state: '',
  ageGroup: '',
  studyingOrProfession: '',
  educationOrInstitution: '',
  center: '',
  whatsappNumber: '',
  skills: [],
  hobbies: [],
  languages: [],
  bio: '',
  isPublic: false,
  isModeratedHidden: false,
};

export default function YuvaProfileForm() {
  const { status } = useSession();
  const router = useRouter();
  const [form, setForm] = useState<OwnerYuvaProfile>(EMPTY_FORM);
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login?callbackUrl=/profile/yuva-shakti');
    }
  }, [status, router]);

  const { data, isLoading, mutate } = useSWR(
    status === 'authenticated' ? '/api/yuva-profile' : null,
    fetcher
  );

  useEffect(() => {
    if (data?.profile && !initialized) {
      setForm({
        ...EMPTY_FORM,
        ...data.profile,
      });
      setInitialized(true);
    }
  }, [data, initialized]);

  // Debounced username availability check
  useEffect(() => {
    if (!initialized || status !== 'authenticated') return;
    const u = normalizeUsername(form.username);
    if (!u) {
      setUsernameStatus('idle');
      return;
    }
    if (!YUVA_USERNAME_RE.test(u)) {
      setUsernameStatus('invalid');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`/api/yuva-profile/username-available?u=${encodeURIComponent(u)}`);
        setUsernameStatus(res.data?.available ? 'available' : 'taken');
      } catch {
        setUsernameStatus('idle');
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [form.username, initialized, status]);

  const isMinor = form.ageGroup === '13-17';
  const visibilityLocked = isMinor || Boolean(form.isModeratedHidden);
  const effectiveIsPublic = visibilityLocked ? false : form.isPublic;

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!form.fullName.trim()) {
      toast.error('Please add your name');
      return;
    }

    const cleanUsername = normalizeUsername(form.username);
    if (effectiveIsPublic && !cleanUsername) {
      toast.error('Choose a username to appear in Find Yuva Shakti');
      return;
    }

    if (cleanUsername && !YUVA_USERNAME_RE.test(cleanUsername)) {
      toast.error('Use 3-30 lowercase letters, numbers, dot or underscore for username.');
      return;
    }

    setSaving(true);
    try {
      const payload: OwnerYuvaProfile = {
        ...form,
        fullName: form.fullName.trim(),
        username: cleanUsername,
        state: resolveCityState(form.city, form.state),
        isPublic: effectiveIsPublic,
      };
      const res = await axios.put('/api/yuva-profile', payload);
      if (res.data?.profile) {
        setForm({ ...EMPTY_FORM, ...res.data.profile });
      }
      await mutate();
      toast.success(res.data?.message || 'Profile saved. Jai Shri Mataji');
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Couldn't save right now. Please try again.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading' || (status === 'authenticated' && isLoading && !initialized)) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[color:var(--bg)]">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-[color:var(--primary)]" />
      </div>
    );
  }

  return (
    <YogiDashboardShell memberName={form.fullName || undefined} activeKey="yuva-profile">
      <form onSubmit={handleSave} className="mx-auto max-w-5xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link
              href="/profile"
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[color:var(--muted)] hover:text-[color:var(--ink)]"
            >
              <FiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Profile</span>
            </Link>
            <h1 className="text-2xl font-bold text-[color:var(--ink)] lg:text-3xl">
              Yuva Shakti Profile
            </h1>
            <p className="mt-1 text-sm text-[color:var(--muted)]">
              Share a little about yourself so other yuvas can find you for collective work &amp; mentorship.
            </p>
          </div>
          <Link
            href="/yuva-shakti"
            className="admin-btn-secondary mt-5 hidden shrink-0 items-center gap-2 !py-2.5 text-sm sm:inline-flex"
          >
            <FiSearch className="h-4 w-4" aria-hidden="true" />
            <span>Find Yuva Shakti</span>
          </Link>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {/* Identity */}
            <section className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-[color:var(--ink)]">Identity</h2>

              <div className="mb-4 flex items-center gap-4">
                <YuvaAvatar
                  name={form.fullName}
                  avatarUrl={form.avatarUrl}
                  sizeClass="h-20 w-20 text-2xl"
                />
                <div>
                  <p className="text-sm font-semibold text-[color:var(--ink)]">Profile avatar</p>
                  <p className="mt-0.5 text-xs text-[color:var(--muted)]">
                    Displays your initials cleanly across Find Yuva Shakti.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-[color:var(--ink)]">
                    Name
                  </label>
                  <input
                    className="admin-input !py-2.5 text-sm"
                    value={form.fullName}
                    maxLength={YUVA_LIMITS.fullName}
                    onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                    placeholder="Your full name"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-[color:var(--ink)]">
                    Username {effectiveIsPublic ? <span className="text-xs font-normal text-[color:var(--muted)]">(required when public)</span> : null}
                  </label>
                  <input
                    className="admin-input !py-2.5 text-sm"
                    value={form.username}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, username: e.target.value.toLowerCase() }))
                    }
                    placeholder="e.g. meera.s"
                  />
                  <p className="mt-1 text-xs text-[color:var(--muted)]">
                    {usernameStatus === 'invalid' ? (
                      <span className="text-red-600">
                        Use 3-30 lowercase letters, numbers, dot or underscore.
                      </span>
                    ) : usernameStatus === 'taken' ? (
                      <span className="text-red-600">This username is taken. Try another.</span>
                    ) : usernameStatus === 'available' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <FiCheck className="h-3 w-3" aria-hidden="true" />
                        Username available
                      </span>
                    ) : (
                      '3-30 chars: a-z, 0-9, . _'
                    )}
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-[color:var(--ink)]">
                    City
                  </label>
                  <CityPicker
                    value={form.city}
                    onChange={(city) =>
                      setForm((prev) => ({
                        ...prev,
                        city,
                        state: resolveCityState(city, prev.state),
                      }))
                    }
                    className="admin-input !py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-[color:var(--ink)]">
                    Age group
                  </label>
                  <select
                    className="admin-input !py-2.5 text-sm"
                    value={form.ageGroup}
                    onChange={(e) => {
                      const nextAgeGroup = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        ageGroup: nextAgeGroup,
                        isPublic: nextAgeGroup === '13-17' ? false : prev.isPublic,
                      }));
                    }}
                  >
                    {YUVA_AGE_GROUPS.map((group) => (
                      <option key={group || 'none'} value={group}>
                        {group || 'Prefer not to say'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-semibold text-[color:var(--ink)]">
                    Sahaja Yoga center
                  </label>
                  <input
                    className="admin-input !py-2.5 text-sm"
                    value={form.center}
                    maxLength={YUVA_LIMITS.center}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, center: e.target.value }))
                    }
                    placeholder="e.g. Banjara Hills Center, Secunderabad"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-semibold text-[color:var(--ink)]">
                    WhatsApp number <span className="text-xs font-normal text-[color:var(--muted)]">(shared only with accepted mentors/mentees)</span>
                  </label>
                  <input
                    type="tel"
                    className="admin-input !py-2.5 text-sm"
                    value={form.whatsappNumber}
                    maxLength={YUVA_LIMITS.whatsappNumber}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                    }
                    placeholder="e.g. +91 9876543210"
                  />
                </div>
              </div>
            </section>

            {/* Studies & work */}
            <section className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-[color:var(--ink)]">Studies &amp; work</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-[color:var(--ink)]">
                    Studying or profession
                  </label>
                  <input
                    className="admin-input !py-2.5 text-sm"
                    value={form.studyingOrProfession}
                    maxLength={YUVA_LIMITS.studyingOrProfession}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, studyingOrProfession: e.target.value }))
                    }
                    placeholder="e.g. Student, Designer"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-[color:var(--ink)]">
                    Education / institution
                  </label>
                  <input
                    className="admin-input !py-2.5 text-sm"
                    value={form.educationOrInstitution}
                    maxLength={YUVA_LIMITS.educationOrInstitution}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, educationOrInstitution: e.target.value }))
                    }
                    placeholder="e.g. B.Com, Osmania University"
                  />
                </div>
              </div>
            </section>

            {/* Skills & interests */}
            <section className="space-y-5 rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
              <h2 className="text-lg font-bold text-[color:var(--ink)]">Skills &amp; interests</h2>
              <TagSelector
                label="Skills & expertise"
                options={YUVA_SKILLS_OPTIONS}
                value={form.skills}
                max={YUVA_LIMITS.skills}
                onChange={(skills) => setForm((prev) => ({ ...prev, skills }))}
              />
              <TagSelector
                label="Hobbies"
                options={YUVA_HOBBY_OPTIONS}
                value={form.hobbies}
                max={YUVA_LIMITS.hobbies}
                onChange={(hobbies) => setForm((prev) => ({ ...prev, hobbies }))}
              />
              <TagSelector
                label="Languages"
                options={YUVA_LANGUAGE_OPTIONS}
                value={form.languages}
                max={YUVA_LIMITS.languages}
                onChange={(languages) => setForm((prev) => ({ ...prev, languages }))}
              />
            </section>

            {/* About you */}
            <section className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
              <h2 className="mb-3 text-lg font-bold text-[color:var(--ink)]">About you</h2>
              <textarea
                rows={3}
                maxLength={YUVA_LIMITS.bio}
                value={form.bio}
                onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                placeholder="e.g. Happy to help with bhajans and tech support on weekends."
                className="admin-input !py-2.5 text-sm"
              />
              <div className="mt-1.5 flex items-center justify-between text-xs text-[color:var(--muted)]">
                <span>Keep it simple and from the heart.</span>
                <span className="numeric-font">
                  {form.bio.length}/{YUVA_LIMITS.bio}
                </span>
              </div>
            </section>

            {/* Visibility */}
            <section className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-[color:var(--ink)]">
                    Show me in Find Yuva Shakti
                  </h2>
                  <p className="mt-0.5 text-xs text-[color:var(--muted)]">
                    {isMinor
                      ? 'Profiles for ages 13-17 stay private for safety.'
                      : form.isModeratedHidden
                        ? 'Visibility is paused by an admin.'
                        : effectiveIsPublic
                          ? 'Other signed-in yuvas can see your profile.'
                          : 'Off · your profile is private.'}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={effectiveIsPublic}
                  aria-label="Show me in Find Yuva Shakti"
                  disabled={visibilityLocked}
                  onClick={() => setForm((prev) => ({ ...prev, isPublic: !prev.isPublic }))}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                    effectiveIsPublic ? 'bg-[color:var(--primary)]' : 'bg-[#D8CFC3]'
                  }`}
                >
                  <span
                    className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-transform ${
                      effectiveIsPublic ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>

              <div className="mt-3 flex items-start gap-2.5 rounded-[20px] bg-[color:var(--surface-2)] p-3 text-xs leading-relaxed text-[color:var(--ink)]">
                <FiLock className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--primary)]" aria-hidden="true" />
                <span>
                  Your phone number and email are never shown. Only the fields above appear on your profile.
                </span>
              </div>
            </section>
          </div>

          {/* Sticky preview column on desktop */}
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                Preview
              </p>
              <YuvaCard profile={form} />
              <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[color:var(--muted)]">
                {effectiveIsPublic ? (
                  <>
                    <FiCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Listed in Find Yuva Shakti</span>
                  </>
                ) : (
                  <>
                    <FiLock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Not listed (private)</span>
                  </>
                )}
              </p>
            </div>
          </aside>
        </div>

        {/* Sticky/fixed save bar above bottom nav on mobile, inline on desktop */}
        <div className="fixed inset-x-0 bottom-[60px] z-40 flex gap-3 border-t border-[color:var(--border)] bg-[color:var(--surface)]/95 px-4 py-3 backdrop-blur lg:static lg:mt-5 lg:justify-end lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="admin-btn-secondary flex-1 !py-2.5 text-sm lg:flex-none"
          >
            Preview
          </button>
          <button
            type="submit"
            disabled={saving}
            className="admin-btn-primary flex-[2] !py-2.5 text-sm font-semibold disabled:opacity-60 lg:flex-none"
          >
            {saving ? 'Saving...' : 'Save profile'}
          </button>
        </div>
        <div className="h-20 lg:hidden" />
      </form>

      <YuvaDetailSheet
        profile={previewOpen ? form : null}
        isPreview
        onClose={() => setPreviewOpen(false)}
      />
    </YogiDashboardShell>
  );
}
