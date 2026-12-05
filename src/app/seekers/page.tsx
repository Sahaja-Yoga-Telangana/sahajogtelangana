'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  FiCamera,
  FiChevronRight,
  FiFileText,
  FiLock,
  FiPhone,
  FiPlus,
  FiUsers,
} from 'react-icons/fi';
import YogiDashboardShell from '@/components/YogiDashboardShell';
import { CustomUser } from '@/app/api/auth/[...nextauth]/options';
import { hasFeatureAccess } from '@/lib/roles';

type AssignedSeeker = {
  _id: string;
  name: string;
  city: string;
  preferredLanguage?: string;
  followUpStatus?: string;
};

export default function SeekersHubPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [assigned, setAssigned] = useState<AssignedSeeker[]>([]);
  const [loadingBatch, setLoadingBatch] = useState(true);

  const user = session?.user as CustomUser | undefined;
  const role = user?.role || null;
  const authorized = hasFeatureAccess(role);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login?error=Please login first to access this route');
    } else if (status === 'authenticated' && !authorized) {
      router.replace('/centers');
    }
  }, [status, authorized, router]);

  useEffect(() => {
    if (status !== 'authenticated' || !authorized) return;

    fetch('/api/yogi-seeker-followups')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data && Array.isArray(json.data)) {
          setAssigned(json.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingBatch(false));
  }, [status, authorized]);

  if (status === 'loading' || (status === 'authenticated' && !authorized)) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[color:var(--bg)]">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-[color:var(--primary)]" />
      </div>
    );
  }

  const awaitingCount = assigned.filter(
    (s) => !s.followUpStatus || s.followUpStatus === 'New'
  ).length;

  return (
    <YogiDashboardShell
      memberName={user?.name || undefined}
      activeKey="seekers"
      userRole={role}
    >
      <div className="mx-auto max-w-4xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-[color:var(--ink)] md:text-3xl">
            Seekers
          </h1>
          <p className="mt-1 text-sm text-[color:var(--muted)]">
            Capture and follow up with seekers from programs.
          </p>
        </div>

        {/* Stat tiles */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 text-center shadow-sm">
            <p className="numeric-font text-2xl font-bold text-[color:var(--primary)]">
              {loadingBatch ? '—' : awaitingCount}
            </p>
            <p className="mt-1 text-xs leading-tight text-[color:var(--muted)]">
              Awaiting follow-up
            </p>
          </div>
          <div className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 text-center shadow-sm">
            <p className="numeric-font text-2xl font-bold text-[color:var(--primary)]">
              {loadingBatch ? '—' : assigned.length}
            </p>
            <p className="mt-1 text-xs leading-tight text-[color:var(--muted)]">
              Claimed by you
            </p>
          </div>
          <div className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 text-center shadow-sm">
            <p className="text-2xl font-bold text-[color:var(--primary)]">4</p>
            <p className="mt-1 text-xs leading-tight text-[color:var(--muted)]">
              Capture modes
            </p>
          </div>
        </div>

        {/* Action cards */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Link
            href="/add-seeker"
            className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm transition hover:shadow-md"
          >
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
              <FiPlus className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-base font-bold text-[color:var(--ink)]">Add a seeker</p>
            <p className="mt-1 text-xs text-[color:var(--muted)]">
              Enter seeker details by hand
            </p>
          </Link>

          <Link
            href="/add-seeker/upload"
            className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm transition hover:shadow-md"
          >
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
              <FiFileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-base font-bold text-[color:var(--ink)]">Upload CSV / PDF</p>
            <p className="mt-1 text-xs text-[color:var(--muted)]">
              Import seeker sheets in bulk
            </p>
          </Link>

          <Link
            href="/dashboard/seeker-followups"
            className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm transition hover:shadow-md"
          >
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
              <FiPhone className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-base font-bold text-[color:var(--ink)]">Seeker follow-up</p>
            <p className="mt-1 text-xs text-[color:var(--muted)]">
              Claim a batch, call, save notes
            </p>
          </Link>
        </div>

        {/* Camera scan quick row */}
        <div className="overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
          <Link
            href="/add-seeker/scan"
            className="flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-[color:var(--surface-2)]/70"
          >
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
              <FiCamera className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[color:var(--ink)]">Scan a form with camera</p>
              <p className="text-xs text-[color:var(--muted)]">
                Extract seeker details from a paper registration sheet
              </p>
            </div>
            <FiChevronRight className="h-4 w-4 shrink-0 text-[color:var(--muted)]" aria-hidden="true" />
          </Link>
        </div>

        {/* Assigned follow-up queue preview */}
        <div>
          <div className="mb-2 flex items-center justify-between px-1">
            <h2 className="text-base font-bold text-[color:var(--ink)]">Active follow-up queue</h2>
            <Link
              href="/dashboard/seeker-followups"
              className="text-xs font-medium text-[color:var(--primary-600)] underline"
            >
              Open queue
            </Link>
          </div>
          <div className="overflow-hidden rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
            {assigned.length === 0 ? (
              <Link
                href="/dashboard/seeker-followups"
                className="flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-[color:var(--surface-2)]/70"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                  <FiUsers className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-[color:var(--ink)]">
                    View or claim a follow-up batch
                  </p>
                  <p className="text-xs text-[color:var(--muted)]">
                    Open seeker follow-up to claim unassigned seekers
                  </p>
                </div>
                <FiChevronRight className="h-4 w-4 text-[color:var(--muted)]" aria-hidden="true" />
              </Link>
            ) : (
              assigned.slice(0, 4).map((seeker) => (
                <Link
                  key={seeker._id}
                  href="/dashboard/seeker-followups"
                  className="flex items-center gap-3.5 border-t border-[color:var(--border)] px-4 py-3.5 transition-colors first:border-t-0 hover:bg-[color:var(--surface-2)]/70"
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[color:var(--surface-2)] text-[color:var(--primary)]">
                    <FiPhone className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[color:var(--ink)]">
                      {seeker.name}
                    </p>
                    <p className="truncate text-xs text-[color:var(--muted)]">
                      {[seeker.preferredLanguage || 'English', seeker.city, seeker.followUpStatus || 'New']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <FiChevronRight className="h-4 w-4 shrink-0 text-[color:var(--muted)]" aria-hidden="true" />
                </Link>
              ))
            )}
          </div>
        </div>

        <p className="flex items-center gap-2 px-1 text-xs text-[color:var(--muted)]">
          <FiLock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Seeker details are private and only visible to volunteers and admins.</span>
        </p>

        {/* Mobile floating add seeker button */}
        <Link
          href="/add-seeker"
          className="admin-btn-primary fixed bottom-24 right-4 z-40 inline-flex items-center gap-1.5 !py-3 text-sm font-semibold shadow-lg lg:hidden"
        >
          <FiPlus className="h-4 w-4" aria-hidden="true" />
          <span>Add seeker</span>
        </Link>
      </div>
    </YogiDashboardShell>
  );
}
