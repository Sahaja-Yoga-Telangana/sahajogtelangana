'use client';

import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { formatPaise, paymentStatusLabel } from '@/lib/upi';
import { readAsDataUrl } from '@/lib/scanClient';

type Row = {
  id: string;
  code: string;
  status: string;
  eventTitle: string;
  receiptNumber: string;
  payerName: string;
  payerEmail: string;
  participants: number;
  baseAmountPaise: number;
  amountPaise: number;
  utr: string;
  utrSource: string;
  hasScreenshot: boolean;
  upiId: string;
  ownAccount: boolean;
  confirmSource: string;
  reviewedBy: string;
  reviewNote: string;
  createdAt: string;
  proofSubmittedAt: string | null;
  confirmedAt: string | null;
};

const VIEWS = [
  { key: 'to-check', label: 'To check' },
  { key: 'awaiting', label: 'Awaiting payment' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'rejected', label: 'Not received' },
  { key: 'expired', label: 'Expired' },
];

const UTR_SOURCE: Record<string, string> = {
  'upi-app': 'from UPI app',
  typed: 'typed by payer',
  bank: 'from bank',
  reviewer: 'added by reviewer',
};

const CONFIRM_SOURCE: Record<string, string> = {
  'bank-statement': 'bank statement',
  'bank-email': 'bank alert email',
  'bank-sms': 'bank SMS',
  reviewer: 'checked by hand',
};

function when(value?: string | null) {
  return value ? format(new Date(value), 'dd MMM, h:mm a') : '';
}

/**
 * Payments for Admins (all events) and Volunteers (their own events): check the ones the bank
 * hasn't confirmed, confirm or reject by hand, and (Admins) upload statements and set the UPI ID.
 */
export default function PaymentsManager() {
  const [view, setView] = useState('to-check');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [screenshot, setScreenshot] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.get('/api/payments', { params: { status: view, q: query || undefined } });
      setRows(res.data.data);
      setCounts(res.data.counts || {});
      setIsAdmin(!!res.data.canManageSettings);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not load payments.');
    } finally {
      setLoading(false);
    }
  }, [view, query]);

  useEffect(() => {
    const timer = setTimeout(load, query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  const review = async (row: Row, action: 'confirm' | 'reject') => {
    let note = '';
    let utr = '';
    if (action === 'reject') {
      note = window.prompt(`Why is ${row.code} being marked as not received?`) || '';
      if (!note.trim()) return;
    } else {
      if (!row.utr) {
        utr = window.prompt('Transaction ID from the bank (optional, 12 digits):') || '';
      }
      note = window.prompt('Note (optional), e.g. "Seen in bank app":') || '';
      if (!window.confirm(`Confirm ${formatPaise(row.amountPaise)} from ${row.payerName || row.payerEmail}? Their receipt will be emailed.`)) return;
    }
    setBusyId(row.id);
    try {
      await axios.post(`/api/payments/${row.id}/review`, { action, note, utr: utr || undefined });
      await load();
    } catch (err: any) {
      window.alert(err?.response?.data?.message || 'Could not save that.');
    } finally {
      setBusyId('');
    }
  };

  const openScreenshot = async (row: Row) => {
    try {
      const res = await axios.get(`/api/payments/${row.id}/screenshot`);
      setScreenshot(res.data.data.screenshot || '');
    } catch {
      window.alert('Could not load the screenshot.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="admin-card p-6 md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted)]">Payments</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[color:var(--ink)]">Event payments</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[color:var(--muted)]">
          Payments for events that collect via UPI. Most confirm themselves from the bank&apos;s records. Check the ones
          below against the bank before confirming: the payer&apos;s screenshot or transaction ID alone is not proof.
          {isAdmin === false && ' You see payments for the events you created.'}
        </p>
      </section>

      {isAdmin && <AdminTools onChanged={load} />}

      <section className="admin-card p-4 md:p-6">
        <div className="flex flex-wrap items-center gap-2">
          {VIEWS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setView(item.key)}
              className={`rounded-full px-4 py-2 text-sm font-medium ${
                view === item.key
                  ? 'bg-[color:var(--primary)] text-[color:var(--on-primary)]'
                  : 'border border-[color:var(--border)] text-[color:var(--ink)]'
              }`}
            >
              {item.label}
              {counts[item.key] ? ` (${counts[item.key]})` : ''}
            </button>
          ))}
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, reference or transaction ID"
            className="admin-input ml-auto max-w-sm"
          />
        </div>

        {error && <p className="mt-4 text-sm text-[color:var(--danger)]">{error}</p>}
        {loading ? (
          <p className="mt-6 text-sm text-[color:var(--muted)]">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="mt-6 text-sm text-[color:var(--muted)]">
            {view === 'to-check' ? 'Nothing to check. 🎉' : 'No payments here.'}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[color:var(--border)]">
            {rows.map((row) => {
              const canAct = row.status !== 'confirmed';
              return (
                <li key={row.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 space-y-1">
                    <p className="font-semibold text-[color:var(--ink)]">
                      {row.payerName || row.payerEmail}{' '}
                      <span className="font-normal text-[color:var(--muted)]">
                        · {row.code}
                        {row.participants > 1 ? ` · ${row.participants} people` : ''}
                      </span>
                    </p>
                    <p className="text-sm text-[color:var(--muted)]">
                      {row.eventTitle} · {row.payerEmail}
                    </p>
                    <p className="text-sm text-[color:var(--ink)]">
                      <span className="numeric-font font-semibold">{formatPaise(row.amountPaise)}</span>
                      {row.utr ? (
                        <>
                          {' '}
                          · UTR <span className="numeric-font">{row.utr}</span>{' '}
                          <span className="text-[color:var(--muted)]">({UTR_SOURCE[row.utrSource] || 'given'})</span>
                        </>
                      ) : (
                        <span className="text-[color:var(--muted)]"> · no transaction ID yet</span>
                      )}
                    </p>
                    <p className="text-xs text-[color:var(--muted)]">
                      Registered {when(row.createdAt)}
                      {row.proofSubmittedAt ? ` · said paid ${when(row.proofSubmittedAt)}` : ''}
                      {row.confirmedAt
                        ? ` · confirmed ${when(row.confirmedAt)} (${CONFIRM_SOURCE[row.confirmSource] || row.confirmSource}${row.reviewedBy ? `, ${row.reviewedBy}` : ''})`
                        : ''}
                    </p>
                    {row.ownAccount && (
                      <p className="text-xs text-[color:var(--muted)]">
                        Paid to the event&apos;s own UPI ID <span className="numeric-font">{row.upiId}</span>. Check that
                        account; the trust&apos;s statement won&apos;t show it.
                      </p>
                    )}
                    {row.reviewNote && (
                      <p className="text-sm text-amber-700 dark:text-amber-300">{row.reviewNote}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <span className="admin-badge">{paymentStatusLabel(row.status)}</span>
                    {row.hasScreenshot && (
                      <button type="button" onClick={() => openScreenshot(row)} className="admin-btn-secondary">
                        Screenshot
                      </button>
                    )}
                    {canAct && (
                      <>
                        <button type="button" disabled={busyId === row.id} onClick={() => review(row, 'confirm')} className="admin-btn-primary">
                          Confirm
                        </button>
                        {row.status !== 'rejected' && (
                          <button type="button" disabled={busyId === row.id} onClick={() => review(row, 'reject')} className="admin-btn-danger">
                            Not received
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {screenshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setScreenshot('')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={screenshot} alt="Payment screenshot" className="max-h-[90vh] max-w-full rounded-xl bg-white" />
        </div>
      )}
    </div>
  );
}

function AdminTools({ onChanged }: { onChanged: () => void }) {
  const [upiId, setUpiId] = useState('');
  const [payeeName, setPayeeName] = useState('');
  const [configured, setConfigured] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');

  useEffect(() => {
    axios
      .get('/api/payments/settings')
      .then((res) => {
        setUpiId(res.data.data.upiId || '');
        setPayeeName(res.data.data.payeeName || '');
        setConfigured(!!res.data.data.configured);
      })
      .catch(() => undefined);
  }, []);

  const save = async () => {
    setSaving(true);
    setSettingsMessage('');
    try {
      await axios.put('/api/payments/settings', { upiId, payeeName });
      setConfigured(true);
      setSettingsMessage('Saved. Make a ₹1 test payment to check it.');
    } catch (err: any) {
      setSettingsMessage(err?.response?.data?.message || 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  const upload = async (file?: File | null) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setUploadMessage('That file is over 3 MB. Download a shorter date range.');
      return;
    }
    setUploading(true);
    setUploadMessage('');
    try {
      const res = await axios.post('/api/payments/statement', { file: await readAsDataUrl(file) });
      const d = res.data.data;
      setUploadMessage(
        `Read ${d.creditsRead} credits. Confirmed ${d.confirmed} payment${d.confirmed === 1 ? '' : 's'}` +
          (d.problem ? `, ${d.problem} need checking` : '') +
          (d.already ? `, ${d.already} already done` : '') +
          `. ${d.unmatched} didn't match any registration (other payments to the account).` +
          (d.withoutUtr ? ` ${d.withoutUtr} credits had no UPI transaction ID.` : '')
      );
      onChanged();
    } catch (err: any) {
      setUploadMessage(err?.response?.data?.message || 'Could not read the statement.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="admin-card p-6">
        <h2 className="text-lg font-semibold text-[color:var(--ink)]">Where payments go</h2>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          The trust&apos;s merchant UPI ID. Events can collect via UPI only once this is set.
        </p>
        <div className="mt-4 space-y-3">
          <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="UPI ID, e.g. sytrust@axisbank" className="admin-input" />
          <input value={payeeName} onChange={(e) => setPayeeName(e.target.value)} placeholder="Name payers see" className="admin-input" />
          <button type="button" onClick={save} disabled={saving} className="admin-btn-primary">
            {saving ? 'Saving…' : configured ? 'Update' : 'Save'}
          </button>
          {settingsMessage && <p className="text-sm text-[color:var(--muted)]">{settingsMessage}</p>}
        </div>
      </section>

      <section className="admin-card p-6">
        <h2 className="text-lg font-semibold text-[color:var(--ink)]">Upload bank statement</h2>
        <p className="mt-1 text-sm text-[color:var(--muted)]">
          Download the account statement from net banking (CSV or Excel) and upload it here. Payments with a matching
          transaction ID or exact amount are confirmed and their receipts emailed.
        </p>
        <input
          type="file"
          accept=".csv,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={uploading}
          onChange={(e) => {
            upload(e.target.files?.[0]);
            e.target.value = '';
          }}
          className="mt-4 text-sm"
        />
        {uploading && <p className="mt-2 text-sm text-[color:var(--muted)]">Reading the statement…</p>}
        {uploadMessage && <p className="mt-2 text-sm text-[color:var(--ink)]">{uploadMessage}</p>}
      </section>
    </div>
  );
}
