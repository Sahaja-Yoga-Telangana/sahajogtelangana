'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import useSWR from 'swr';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  FiCalendar,
  FiChevronRight,
  FiFileText,
  FiGlobe,
  FiHeart,
  FiLogIn,
  FiLogOut,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
  FiPlus,
  FiShield,
  FiUser,
} from 'react-icons/fi';
import YogiDashboardShell from '@/components/YogiDashboardShell';
import CityPicker from '@/components/CityPicker';
import { useLocale } from '@/app/provider/localeProvider';
import { hasFeatureAccess } from '@/lib/roles';
import { CustomUser } from '@/app/api/auth/[...nextauth]/options';

type DashboardPayload = {
  profile: {
    name: string;
    email: string;
    city: string;
    centerInterest: string;
    dateOfBirth?: string;
    age?: number | null;
    isYuvaByAge?: boolean;
    isYuvaShakti?: boolean;
    role: string;
    eventInterest: string[];
  };
  joinedCenters: Array<{
    _id: string;
    zone: string;
    city: string;
  }>;
  testimonials: Array<{
    _id: string;
  }>;
  eventHistory: Array<{
    receiptNumber: string;
    eventTitle: string;
  }>;
};

const fetcher = (url: string) => axios.get(url).then((res) => res.data);

function roleBadgeLabel(role?: string | null) {
  const normalized = String(role || 'User').trim().toLowerCase();
  if (normalized === 'admin') return 'Admin';
  if (normalized === 'volunteer') return 'Volunteer';
  if (normalized === 'yogi') return 'Yogi';
  return 'Sadhak';
}

function NavRow({
  href,
  icon,
  title,
  subtitle,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3.5 border-t border-[color:var(--border)] px-4 py-3.5 transition-colors first:border-t-0 hover:bg-[color:var(--surface-2)]/70"
    >
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[color:var(--ink)]">{title}</p>
        {subtitle ? (
          <p className="truncate text-xs text-[color:var(--muted)]">{subtitle}</p>
        ) : null}
      </div>
      <FiChevronRight className="h-4 w-4 shrink-0 text-[color:var(--muted)]" aria-hidden="true" />
    </Link>
  );
}

export default function ProfileHub() {
  const { data: session, status, update } = useSession();
  const { locale, setLocale } = useLocale();
  const [editingDetails, setEditingDetails] = useState(false);
  const [detailForm, setDetailForm] = useState({ name: '', city: '', dateOfBirth: '' });
  const [savingDetails, setSavingDetails] = useState(false);

  const isAuthenticated = status === 'authenticated' && Boolean(session?.user);

  const {
    data: dashRes,
    mutate: mutateDash,
    isLoading: dashLoading,
  } = useSWR(isAuthenticated ? '/api/yogi-dashboard' : null, fetcher);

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
            <FiUser className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[color:var(--ink)]">
            Sign in to your Sadhak account
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[color:var(--muted)]">
            Track event registrations, join centers, and manage your Sadhak account.
          </p>
          <Link
            href="/login?callbackUrl=/profile"
            className="admin-btn-primary mt-6 inline-flex w-full items-center justify-center gap-2 text-sm font-semibold"
          >
            <FiLogIn className="h-4 w-4" aria-hidden="true" />
            <span>Sign in</span>
          </Link>
        </div>
      </div>
    );
  }

  const dashData = dashRes?.data as DashboardPayload | undefined;

  const sessionUser = session?.user as CustomUser | undefined;
  const displayName = dashData?.profile?.name || sessionUser?.name || 'Sadhak';
  const displayEmail = dashData?.profile?.email || sessionUser?.email || '';
  const displayCity = dashData?.profile?.city || '';
  const displayDob = dashData?.profile?.dateOfBirth || '';
  const displayAge = dashData?.profile?.age ?? null;
  const isYuvaMember = Boolean(dashData?.profile?.isYuvaShakti ?? sessionUser?.isYuvaShakti);
  const role = dashData?.profile?.role || sessionUser?.role || 'User';
  const canManageSeekers = hasFeatureAccess(role);
  const isAdmin = String(role).trim().toLowerCase() === 'admin';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'S';

  const startEditDetails = () => {
    setDetailForm({ name: displayName, city: displayCity, dateOfBirth: displayDob });
    setEditingDetails(true);
  };

  const savePersonalDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailForm.name.trim()) {
      toast.error('Name is required.');
      return;
    }
    setSavingDetails(true);
    try {
      await axios.patch('/api/me', detailForm);
      toast.success('Profile updated.');
      setEditingDetails(false);
      await mutateDash();
      await update?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to save details.');
    } finally {
      setSavingDetails(false);
    }
  };

  const registrationsCount = dashData?.eventHistory?.length ?? 0;
  const joinedCentersSummary =
    dashData?.joinedCenters && dashData.joinedCenters.length > 0
      ? dashData.joinedCenters
          .slice(0, 2)
          .map((c) => c.zone || c.city)
          .join(', ')
      : 'Browse centers near you';
  const testimonialsCount = dashData?.testimonials?.length ?? 0;

  return (
    <YogiDashboardShell
      memberName={displayName}
      activeKey="profile"
      userRole={role}
    >
      <div className="mx-auto max-w-3xl space-y-5">
        {/* Profile Header */}
        <section className="flex items-center gap-4 rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm">
          {sessionUser?.avatar || session?.user?.image ? (
            <img
              src={sessionUser?.avatar || session?.user?.image || ''}
              alt={displayName}
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[color:var(--primary)] text-xl font-bold text-[color:var(--on-primary)]">
              {initials}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold text-[color:var(--ink)] md:text-2xl">
              {displayName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[color:var(--accent-200)] px-2.5 py-0.5 text-xs font-semibold text-[color:var(--primary-600)]">
                {roleBadgeLabel(role)}
              </span>
              {isYuvaMember ? (
                <span className="inline-flex items-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface-2)] px-2.5 py-0.5 text-xs font-semibold text-[color:var(--primary)]">
                  Yuva Shakti{displayAge !== null ? ` · ${displayAge} yrs` : ''}
                </span>
              ) : null}
              {displayCity ? (
                <span className="inline-flex items-center gap-1 text-xs text-[color:var(--muted)]">
                  <FiMapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {displayCity}
                </span>
              ) : null}
            </div>
          </div>
        </section>

        {/* Add seekers (available to every signed-in user regardless of role) */}
        <section>
          <h2 className="mb-2 px-1 text-base font-bold text-[color:var(--ink)]">
            Add seekers
          </h2>
          <div className="overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
            <NavRow
              href="/add-seeker"
              icon={<FiPlus className="h-4 w-4" />}
              title="Add a seeker"
              subtitle="Enter seeker details manually"
            />
            <NavRow
              href="/add-seeker/upload"
              icon={<FiFileText className="h-4 w-4" />}
              title="Upload / scan"
              subtitle="Import CSV, PDF, or camera scan"
            />
          </div>
        </section>

        {/* Seeker management shortcuts (Volunteer/Admin follow-ups) */}
        {canManageSeekers ? (
          <section>
            <h2 className="mb-2 px-1 text-base font-bold text-[color:var(--ink)]">
              Seeker follow-up
            </h2>
            <div className="overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
              <NavRow
                href="/seekers"
                icon={<FiUser className="h-4 w-4" />}
                title="Seekers hub"
                subtitle="Overview, capture, and follow-up tools"
              />
              <NavRow
                href="/dashboard/seeker-followups"
                icon={<FiPhone className="h-4 w-4" />}
                title="Seeker follow-up"
                subtitle="Claim a batch, call, and save notes"
              />
            </div>
          </section>
        ) : null}

        {/* Personal details */}
        <section>
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-[color:var(--ink)]">Personal details</h2>
            {!editingDetails ? (
              <button
                type="button"
                onClick={startEditDetails}
                className="text-xs font-medium text-[color:var(--primary-600)] underline"
              >
                Edit
              </button>
            ) : null}
          </div>

          <div className="overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
            {editingDetails ? (
              <form onSubmit={savePersonalDetails} className="space-y-3 p-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">
                    Name
                  </label>
                  <input
                    className="admin-input !py-2.5 text-sm"
                    value={detailForm.name}
                    onChange={(e) =>
                      setDetailForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">
                    City
                  </label>
                  <CityPicker
                    value={detailForm.city}
                    onChange={(city) => setDetailForm((prev) => ({ ...prev, city }))}
                    className="admin-input !py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[color:var(--muted)]">
                    Date of Birth <span className="font-normal">(ages 12–28 qualify as Yuva Shakti)</span>
                  </label>
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    min="1900-01-01"
                    className="admin-input !py-2.5 text-sm"
                    value={detailForm.dateOfBirth}
                    onChange={(e) =>
                      setDetailForm((prev) => ({ ...prev, dateOfBirth: e.target.value }))
                    }
                  />
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingDetails(false)}
                    className="admin-btn-secondary !py-2 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingDetails}
                    className="admin-btn-primary !py-2 text-xs disabled:opacity-60"
                  >
                    {savingDetails ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="flex items-center gap-3.5 px-4 py-3.5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                    <FiUser className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[color:var(--muted)]">Name</p>
                    <p className="truncate text-sm font-medium text-[color:var(--ink)]">
                      {displayName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 border-t border-[color:var(--border)] px-4 py-3.5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                    <FiMapPin className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[color:var(--muted)]">City</p>
                    <p className="truncate text-sm font-medium text-[color:var(--ink)]">
                      {displayCity || 'Not set'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 border-t border-[color:var(--border)] px-4 py-3.5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                    <FiCalendar className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[color:var(--muted)]">Date of Birth</p>
                    <p className="truncate text-sm font-medium text-[color:var(--ink)]">
                      {displayDob
                        ? `${displayDob}${displayAge !== null ? ` (${displayAge} yrs${dashData?.profile?.isYuvaByAge ? ' · Yuva 12–28' : ''})` : ''}`
                        : 'Not set · Add for Yuva (12–28)'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 border-t border-[color:var(--border)] px-4 py-3.5">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                    <FiMail className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-[color:var(--muted)]">Email · private</p>
                    <p className="truncate text-sm font-medium text-[color:var(--ink)]">
                      {displayEmail}
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* My activity */}
        <section>
          <h2 className="mb-2 px-1 text-base font-bold text-[color:var(--ink)]">My activity</h2>
          <div className="overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
            <NavRow
              href="/dashboard/event-registrations"
              icon={<FiCalendar className="h-4 w-4" />}
              title="Event registrations"
              subtitle={
                dashLoading
                  ? 'Loading...'
                  : `${registrationsCount} registration${registrationsCount === 1 ? '' : 's'}`
              }
            />
            <NavRow
              href="/centers"
              icon={<FiMapPin className="h-4 w-4" />}
              title="Joined centers"
              subtitle={dashLoading ? 'Loading...' : joinedCentersSummary}
            />
            <NavRow
              href="/share-your-experience"
              icon={<FiMessageSquare className="h-4 w-4" />}
              title="My experiences"
              subtitle={
                dashLoading
                  ? 'Loading...'
                  : `${testimonialsCount} shared`
              }
            />
          </div>
        </section>

        {/* Volunteering */}
        <section>
          <h2 className="mb-2 px-1 text-base font-bold text-[color:var(--ink)]">Volunteering</h2>
          <div className="overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
            <NavRow
              href="/volunteer"
              icon={<FiHeart className="h-4 w-4" />}
              title={canManageSeekers ? 'Volunteer tools' : 'Volunteer with us'}
              subtitle={
                canManageSeekers
                  ? 'Invite link · referrals'
                  : 'Offer your time for collective support'
              }
            />
          </div>
        </section>

        {/* Settings */}
        <section>
          <h2 className="mb-2 px-1 text-base font-bold text-[color:var(--ink)]">Settings</h2>
          <div className="overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
            <div className="flex items-center gap-3.5 px-4 py-3.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                <FiGlobe className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="flex-1 text-sm font-semibold text-[color:var(--ink)]">Language</p>
              <div className="inline-flex rounded-full border border-[color:var(--border)] bg-[color:var(--surface-2)] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setLocale('en')}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    locale === 'en'
                      ? 'bg-[color:var(--primary)] text-white'
                      : 'text-[color:var(--muted)]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('te')}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    locale === 'te'
                      ? 'bg-[color:var(--primary)] text-white'
                      : 'text-[color:var(--muted)]'
                  }`}
                >
                  తె
                </button>
              </div>
            </div>

            {isAdmin ? (
              <NavRow
                href="/admin/dashboard"
                icon={<FiShield className="h-4 w-4" />}
                title="Admin dashboard"
                subtitle="Manage events, users, volunteers and seekers"
              />
            ) : null}

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/' })}
              className="flex w-full items-center gap-3.5 border-t border-[color:var(--border)] px-4 py-3.5 text-left transition-colors hover:bg-[color:var(--surface-2)]/70"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[#9A3B2E]">
                <FiLogOut className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="flex-1 text-sm font-semibold text-[#9A3B2E]">Sign out</span>
            </button>
          </div>
        </section>
      </div>
    </YogiDashboardShell>
  );
}
