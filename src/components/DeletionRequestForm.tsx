'use client';

import React, { useState } from 'react';
import Link from 'next/link';

const DATA_CATEGORIES = [
  'Account Profile & Demographics (Name, Email, Phone, DOB, City, Language)',
  'Volunteer Credentials & Seeker Follow-up Assignments',
  'Yuva Connect Profile & Mentorship Requests',
  'Event Registrations & Attendance Records',
  'Mobile Session Tokens & Push Notification Tokens',
];

type DeletionRequestFormProps = {
  defaultType?: 'account' | 'data';
};

export default function DeletionRequestForm({
  defaultType = 'account',
}: DeletionRequestFormProps) {
  const [requestType, setRequestType] = useState<'account' | 'data'>(defaultType);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    DATA_CATEGORIES[0],
  ]);
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);

  const toggleCategory = (category: string) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (requestType === 'data' && selectedCategories.length === 0) {
      setError('Please select at least one data category to delete.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType,
          name,
          contact,
          dataCategories: requestType === 'data' ? selectedCategories : [],
          reason,
        }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.ok) {
        setError(
          data?.error ||
            'Unable to submit your request right now. Please email sahajogtelangana@gmail.com.'
        );
        return;
      }

      setSubmittedTicketId(data.ticketId || 'RECEIVED');
    } catch {
      setError(
        'Network error while submitting your request. Please try again or email sahajogtelangana@gmail.com.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedTicketId) {
    return (
      <div className="p-6 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl space-y-3 text-center">
        <div className="w-10 h-10 bg-emerald-600 text-white rounded-full flex items-center justify-center mx-auto text-lg font-bold">
          ✓
        </div>
        <h3 className="text-base font-semibold">Deletion Request Received</h3>
        <p className="text-xs font-mono bg-white/80 inline-block px-3 py-1 rounded border border-emerald-200">
          Reference ID: {submittedTicketId}
        </p>
        <p className="text-xs font-light leading-relaxed text-emerald-800">
          Your{' '}
          <strong className="font-semibold">
            {requestType === 'account' ? 'account & data deletion' : 'partial data deletion'}
          </strong>{' '}
          request for the <strong className="font-semibold">Sadhak</strong> app (account{' '}
          <strong className="font-semibold">{contact}</strong>) has been logged. Our
          administration team for Pranav Vallabhaneni / Sahaja Yoga Telangana Trust will process
          it within 48 hours (and complete permanent erasure within 30 days).
        </p>
        <Link
          href="/"
          className="inline-block text-xs font-bold uppercase tracking-wider px-5 py-2.5 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition-colors mt-2"
        >
          Return to Home
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--muted)] font-semibold mb-1.5">
          Deletion Request Type *
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRequestType('account')}
            className={`text-left p-3 rounded-lg border text-xs transition-colors ${
              requestType === 'account'
                ? 'border-orange-600 bg-orange-50 text-orange-950 font-semibold'
                : 'border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--ink)]'
            }`}
          >
            <div>Delete Entire Account</div>
            <div className="text-[10px] font-normal text-[color:var(--muted)] mt-0.5">
              Closes Sadhak account &amp; purges all personal data
            </div>
          </button>
          <button
            type="button"
            onClick={() => setRequestType('data')}
            className={`text-left p-3 rounded-lg border text-xs transition-colors ${
              requestType === 'data'
                ? 'border-orange-600 bg-orange-50 text-orange-950 font-semibold'
                : 'border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--ink)]'
            }`}
          >
            <div>Delete Specific Data Only</div>
            <div className="text-[10px] font-normal text-[color:var(--muted)] mt-0.5">
              Remove selected data while keeping your Sadhak account
            </div>
          </button>
        </div>
      </div>

      {requestType === 'data' && (
        <div>
          <label className="block text-[10px] uppercase tracking-widest text-[color:var(--muted)] font-semibold mb-1.5">
            Select Data Categories to Delete *
          </label>
          <div className="space-y-1.5 bg-[color:var(--surface)] border border-[color:var(--border)] rounded-lg p-3">
            {DATA_CATEGORIES.map((category) => {
              const checked = selectedCategories.includes(category);
              return (
                <label
                  key={category}
                  className="flex items-start gap-2 text-xs text-[color:var(--ink)] cursor-pointer py-0.5"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCategory(category)}
                    className="mt-0.5 accent-orange-600"
                  />
                  <span>{category}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--muted)] font-semibold mb-1">
          Your Full Name *
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          minLength={2}
          className="w-full text-xs p-3 border border-[color:var(--border)] focus:border-orange-500 focus:outline-none rounded-md bg-[color:var(--surface)]"
          placeholder="Enter your name"
        />
      </div>

      <div>
        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--muted)] font-semibold mb-1">
          Registered Email or Phone Number *
        </label>
        <input
          type="text"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          required
          minLength={5}
          className="w-full text-xs p-3 border border-[color:var(--border)] focus:border-orange-500 focus:outline-none rounded-md bg-[color:var(--surface)]"
          placeholder="e.g. +91 9876543210 or email@example.com"
        />
      </div>

      <div>
        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--muted)] font-semibold mb-1">
          Additional Details (Optional)
        </label>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          className="w-full text-xs p-3 border border-[color:var(--border)] focus:border-orange-500 focus:outline-none rounded-md bg-[color:var(--surface)]"
          placeholder="Optional details about your Sadhak account or data deletion request..."
        />
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="pt-1">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full text-xs font-bold tracking-wider uppercase py-3.5 bg-red-600 text-white hover:bg-red-700 transition-colors rounded-md shadow-sm disabled:bg-gray-300"
        >
          {isSubmitting
            ? 'SUBMITTING REQUEST...'
            : requestType === 'account'
            ? 'SUBMIT ACCOUNT & DATA DELETION REQUEST'
            : 'SUBMIT PARTIAL DATA DELETION REQUEST'}
        </button>
      </div>
    </form>
  );
}
