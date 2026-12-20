'use client';

import React, { useState } from 'react';
import Link from 'next/link';

const CATEGORIES = ['Feature Idea', 'App Feedback', 'Improvement', 'Bug or Issue'] as const;

export default function SeminarFeedbackPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    category: 'Feature Idea',
    title: '',
    description: '',
    useCase: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedAtIst, setSubmittedAtIst] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = form.title.trim();
    const cleanDescription = form.description.trim();
    if (cleanTitle.length < 3) {
      setError('Short Title must be at least 3 characters.');
      return;
    }
    if (cleanDescription.length < 5) {
      setError('Your Suggestion / Details must be at least 5 characters.');
      return;
    }
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/seminar-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || 'Could not submit your feedback. Please try again.');
      }
      setSuccessMsg(data.message);
      setSubmittedAtIst(data.submittedAtIst || '');
      setForm({
        name: '',
        email: '',
        category: 'Feature Idea',
        title: '',
        description: '',
        useCase: '',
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
            Sadhak App Suggestions
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[color:var(--ink)] sm:text-3xl">
            Feedback &amp; Feature Requests
          </h1>
          <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
            Have an idea that would help Yuva Shaktis or make daily follow-up easier at your center?
            Share it with us here.
          </p>
        </div>

        {successMsg ? (
          <div className="rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface)] p-6 shadow-soft sm:p-8">
            <div className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              Submitted
            </div>
            <h2 className="mt-3 font-display text-xl font-bold text-[color:var(--ink)]">
              Thank you for helping shape Sadhak!
            </h2>
            <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">{successMsg}</p>
            {submittedAtIst && (
              <p className="mt-3 rounded-xl bg-[color:var(--surface-2)] px-3 py-2 text-xs text-[color:var(--muted)]">
                Recorded timestamp: <strong className="text-[color:var(--ink)]">{submittedAtIst}</strong>
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setSuccessMsg('');
                  setSubmittedAtIst('');
                }}
                className="rounded-xl bg-[#CC7A2E] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Share another idea
              </button>
              <Link
                href="/yuva-seminar"
                className="rounded-xl border border-[color:var(--border)] px-5 py-2.5 text-sm font-semibold text-[color:var(--ink)] transition hover:bg-[color:var(--surface-2)]"
              >
                Yuva Onboarding Form
              </Link>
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
                <label className="mb-2 block text-sm font-semibold text-[color:var(--ink)]">
                  Type of Input
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => {
                    const active = form.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, category: cat }))}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'bg-[#CC7A2E] text-white'
                            : 'border border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--muted)]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                  Short Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Offline bhajan lyrics or city Yuva meetup alerts"
                  className="admin-input w-full"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                  Your Suggestion / Details *
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="What would you like us to build or improve, and how would it help?"
                  className="admin-input w-full"
                />
                <p className="mt-1 text-xs text-[color:var(--muted)]">
                  Minimum 5 characters ({form.description.trim().length}/2000)
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                    Your Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Optional"
                    className="admin-input w-full"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[color:var(--ink)]">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="Optional"
                    className="admin-input w-full"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full rounded-xl bg-[#CC7A2E] px-6 py-3.5 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? 'Submitting...' : 'Submit Feedback / Idea'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
