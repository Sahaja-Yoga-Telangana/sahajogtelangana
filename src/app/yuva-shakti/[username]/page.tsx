'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import useSWR from 'swr';
import axios from 'axios';
import { FiArrowLeft, FiLogIn } from 'react-icons/fi';
import YogiDashboardShell from '@/components/YogiDashboardShell';
import YuvaProfileDetail from '@/components/yuva/YuvaProfileDetail';

const fetcher = (url: string) => axios.get(url).then((res) => res.data);

export default function YuvaDetailPage() {
  const { username } = useParams<{ username: string }>();
  const { status } = useSession();

  const { data, error, isLoading } = useSWR(
    status === 'authenticated' && username
      ? `/api/yuva-shakti/${encodeURIComponent(username)}`
      : null,
    fetcher
  );

  if (status === 'loading') {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[color:var(--bg)]">
        <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-[color:var(--primary)]" />
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <div className="min-h-[75vh] bg-[color:var(--bg)] px-4 py-10">
        <div className="mx-auto max-w-md rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[color:var(--ink)]">
            Sign in to view this Yuva Shakti profile
          </h1>
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(`/yuva-shakti/${username || ''}`)}`}
            className="admin-btn-primary mt-5 inline-flex items-center justify-center gap-2 text-sm font-semibold"
          >
            <FiLogIn className="h-4 w-4" aria-hidden="true" />
            <span>Sign in</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <YogiDashboardShell activeKey="yuva-directory">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/yuva-shakti"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-[color:var(--muted)] hover:text-[color:var(--ink)]"
        >
          <FiArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Find Yuva Shakti</span>
        </Link>

        {isLoading ? (
          <div className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-b-2 border-t-2 border-[color:var(--primary)]" />
          </div>
        ) : error || !data?.profile ? (
          <div className="rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-[color:var(--ink)]">
              This profile isn&apos;t available
            </h1>
            <p className="mt-1.5 text-sm text-[color:var(--muted)]">
              It may be private or no longer active.
            </p>
            <Link
              href="/yuva-shakti"
              className="admin-btn-primary mt-5 inline-flex text-sm font-semibold"
            >
              Find Yuva Shakti
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[32px] border border-[color:var(--border)] bg-[color:var(--surface)] shadow-sm">
            <YuvaProfileDetail profile={data.profile} />
          </div>
        )}
      </div>
    </YogiDashboardShell>
  );
}
