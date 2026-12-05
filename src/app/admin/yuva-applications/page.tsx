'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiCheck, FiUsers, FiX } from 'react-icons/fi';
import EmptyState from '@/components/EmptyState';

type YuvaAppItem = {
  _id: string;
  name: string;
  email: string;
  city: string;
  center?: string;
  whatsappNumber?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  answers: { questionId: string; question: string; answer: string }[];
  createdAt?: string;
};

export default function AdminYuvaApplicationsPage() {
  const [items, setItems] = useState<YuvaAppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('Pending');

  const fetchApps = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/admin/yuva-applications');
      const json = await res.json();
      setItems(Array.isArray(json.data) ? json.data : []);
    } catch {
      toast.error('Failed to load Yuva Shakti applications');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
  }, []);

  const handleAction = async (applicationId: string, action: 'approve' | 'reject') => {
    setBusyId(applicationId);
    try {
      const res = await fetch('/api/auth/admin/yuva-applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId, action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Action failed');
      toast.success(
        action === 'approve'
          ? 'Approved — user now has Yuva Shakti access'
          : 'Application declined'
      );
      fetchApps();
    } catch (err: any) {
      toast.error(err?.message || 'Could not update application');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = statusFilter ? items.filter((i) => i.status === statusFilter) : items;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="admin-card p-6 md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted)]">
              Yuva Shakti
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--ink)] md:text-4xl">
              Yuva Shakti Applications
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-[color:var(--muted)]">
              Open-ended applications from seekers and yogis wishing to join Peer Mentorship. Approving grants independent Yuva Shakti access without changing Volunteer permissions.
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="admin-input max-w-[220px]"
          >
            <option value="">All statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </section>

      {loading ? (
        <div className="admin-card p-8 text-sm text-[color:var(--muted)]">Loading applications...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FiUsers className="w-7 h-7 text-[color:var(--muted)]" />}
          title="No applications"
          message="Submitted Yuva Shakti applications will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((app) => (
            <article key={app._id} className="admin-card p-6 space-y-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[color:var(--ink)]">{app.name}</h2>
                  <p className="text-xs text-[color:var(--muted)]">
                    {app.email} · {app.city}
                    {app.center ? ` · ${app.center}` : ''}
                    {app.whatsappNumber ? ` · WhatsApp: ${app.whatsappNumber}` : ''}
                  </p>
                </div>
                {app.status === 'Pending' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === app._id}
                      onClick={() => handleAction(app._id, 'approve')}
                      className="admin-btn-primary inline-flex items-center gap-1.5 !py-2 text-xs"
                    >
                      <FiCheck className="h-3.5 w-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === app._id}
                      onClick={() => handleAction(app._id, 'reject')}
                      className="admin-btn-secondary inline-flex items-center gap-1.5 !py-2 text-xs"
                    >
                      <FiX className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                ) : (
                  <span className="rounded-full border border-[color:var(--border)] px-3 py-1 text-xs font-semibold text-[color:var(--ink)]">
                    {app.status}
                  </span>
                )}
              </div>

              <div className="space-y-3 border-t border-[color:var(--border)] pt-4">
                {app.answers.map((ans) => (
                  <div key={ans.questionId} className="rounded-2xl bg-[color:var(--surface-2)] p-3.5">
                    <p className="text-xs font-semibold text-[color:var(--muted)]">{ans.question}</p>
                    <p className="mt-1 text-sm text-[color:var(--ink)]">{ans.answer}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
