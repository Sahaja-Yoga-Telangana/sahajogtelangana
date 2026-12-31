'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

type WindowStatus = {
  windowActive: boolean;
  windowLabel: string;
  serverTimeIst: string;
};

type SubmitResult = {
  autoApproved: boolean;
  submittedAtIst: string;
  message: string;
};

export default function YuvaSeminarPage() {
  const [windowStatus, setWindowStatus] = useState<WindowStatus | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    center: '',
    dateOfBirth: '',
    interests: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<SubmitResult | null>(null);

  useEffect(() => {
    fetch('/api/yuva-seminar')
      .then((res) => res.json())
      .then((data) => {
        if (typeof data?.windowActive === 'boolean') {
          setWindowStatus(data);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/yuva-seminar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Could not submit your details. Please check and try again.');
      }
      setResult({
        autoApproved: Boolean(data.autoApproved),
        submittedAtIst: data.submittedAtIst || '',
        message: data.message,
      });
      setForm({
        name: '',
        email: '',
        phone: '',
        city: '',
        center: '',
        dateOfBirth: '',
        interests: '',
      });
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[color:var(--bg)] px-4 py-10 text-[color:var(--ink)]">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-soft sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#CC7A2E]">
            Sadhak · Yuva Shakti Seminar
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[color:var(--ink)] sm:text-3xl">
            Join Yuva Connect
          </h1>
          <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
            Fill in your details below so we can welcome you into the Sadhak Yuva Shakti community.
          </p>

          {windowStatus && (
            <div
              className={`mt-4 rounded-2xl border px-4 py-3 text-xs leading-5 sm:text-sm ${
                windowStatus.windowActive
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}
            >
              {windowStatus.windowActive ? (
                <>
                  <strong>Direct seminar access active ({windowStatus.windowLabel}):</strong>{' '}
                  Submissions during this period grant immediate Yuva Shakti &amp; Volunteer access.
                </>
              ) : (
                <>
                  <strong>Team review mode:</strong> Direct seminar window is{' '}
                  {windowStatus.windowLabel}. Submissions right now are saved with their exact
                  timestamp for our team to review and onboard.
                </>
              )}
            </div>
          )}
        </div>

        {result ? (
          <div className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-soft sm:p-8">
            <div
              className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                result.autoApproved
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {result.autoApproved ? 'Yuva Shakti & Volunteer Active' : 'Recorded for Review'}
            </div>
            <h2 className="mt-3 font-display text-xl font-bold text-[color:var(--ink)]">
              {result.autoApproved ? 'Welcome to Yuva Connect!' : 'Details Received'}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">{result.message}</p>
            {result.submittedAtIst && (
              <p className="mt-3 rounded-xl bg-[color:var(--surface-2)] px-3 py-2 text-xs text-[color:var(--muted)]">
                Recorded timestamp: <strong className="text-[color:var(--ink)]">{result.submittedAtIst}</strong>
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/feedback"
                className="rounded-xl bg-[#CC7A2E] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Share Feedback / Ideas
              </Link>
              <button
                type="button"
                onClick={() => setResult(null)}
                className="rounded-xl border border-[color:var(--border)] px-5 py-2.5 text-sm font-semibold text-[color:var(--ink)] transition hover:bg-[color:var(--surface-2)]"
              >
                Submit another response
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-soft sm:p-8"
          >
            {error && (
              <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Your full name"
                  className="admin-input w-full"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="Used in Sadhak app"
                    className="admin-input w-full"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                    WhatsApp / Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="10-digit mobile number"
                    className="admin-input w-full"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                    City / District *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    placeholder="e.g. Hyderabad, Pune, Bhubaneswar"
                    className="admin-input w-full"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                    Date of Birth (Optional)
                  </label>
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
                    className="admin-input w-full"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                  Sahaja Yoga Center (Optional)
                </label>
                <input
                  type="text"
                  value={form.center}
                  onChange={(e) => setForm((f) => ({ ...f, center: e.target.value }))}
                  placeholder="Your regular meditation center"
                  className="admin-input w-full"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                  What would you like to learn or share? (Optional)
                </label>
                <textarea
                  rows={3}
                  value={form.interests}
                  onChange={(e) => setForm((f) => ({ ...f, interests: e.target.value }))}
                  placeholder="e.g. Tabla, Harmonium, Languages, BTech guidance, Design..."
                  className="admin-input w-full"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full rounded-xl bg-[#CC7A2E] px-6 py-3.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit & Join Yuva Shakti'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
