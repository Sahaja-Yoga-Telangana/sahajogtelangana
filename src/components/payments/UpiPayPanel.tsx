'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import QRCode from 'qrcode';
import { formatPaise, isValidUtr, normalizeUtr, paymentStatusLabel } from '@/lib/upi';
import { shrinkImage } from '@/lib/scanClient';

export type PayerPayment = {
  id: string;
  code: string;
  status: string;
  eventTitle: string;
  receiptNumber: string;
  participants: number;
  baseAmountPaise: number;
  amountPaise: number;
  utr: string;
  hasScreenshot: boolean;
  upiId: string;
  payeeName: string;
  upiLink: string;
};

const card =
  'rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-sm';
const primaryButton =
  'inline-flex w-full items-center justify-center gap-2 rounded-full bg-[color:var(--primary)] px-5 py-3 text-sm font-semibold text-[color:var(--on-primary)] transition-colors hover:bg-[color:var(--primary-600)] disabled:cursor-not-allowed disabled:opacity-60';
const secondaryButton =
  'inline-flex w-full items-center justify-center gap-2 rounded-full border border-[color:var(--border)] px-5 py-3 text-sm font-semibold text-[color:var(--ink)] transition-colors hover:bg-[color:var(--surface-2)]';

/** iPhones have no app chooser for upi:// links, so offer the common apps by name. */
const IOS_APPS = [
  { label: 'Google Pay', scheme: 'gpay://upi/pay?' },
  { label: 'PhonePe', scheme: 'phonepe://pay?' },
  { label: 'Paytm', scheme: 'paytmmp://pay?' },
];

/**
 * The payer's side of a UPI payment: pay with the exact amount, then tell us the transaction ID
 * (or add a screenshot). Shows the ticket status and keeps checking until it's confirmed.
 */
export default function UpiPayPanel({ payment: initial, accessKey }: { payment: PayerPayment; accessKey: string }) {
  const [payment, setPayment] = useState(initial);
  const [step, setStep] = useState<'pay' | 'proof'>(initial.status === 'awaiting' || initial.status === 'expired' ? 'pay' : 'proof');
  const [qr, setQr] = useState('');
  const [device, setDevice] = useState<'android' | 'ios' | 'desktop'>('desktop');
  const [showQr, setShowQr] = useState(false);
  const [utr, setUtr] = useState('');
  const [screenshot, setScreenshot] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent || '';
    setDevice(/iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Android/i.test(ua) ? 'android' : 'desktop');
  }, []);

  useEffect(() => {
    if (!payment.upiLink) return;
    QRCode.toDataURL(payment.upiLink, { margin: 1, width: 320 }).then(setQr).catch(() => setQr(''));
  }, [payment.upiLink]);

  const refresh = useCallback(async () => {
    try {
      const res = await axios.get(`/api/payments/${payment.id}`, { params: { key: accessKey } });
      setPayment(res.data.data);
    } catch {
      // keep what we have
    }
  }, [payment.id, accessKey]);

  // While a payment waits for the bank, check now and then so the page turns green by itself.
  useEffect(() => {
    if (payment.status !== 'pending' && payment.status !== 'problem') return;
    let tries = 0;
    const timer = setInterval(() => {
      tries++;
      if (tries > 20) clearInterval(timer);
      refresh();
    }, 15000);
    return () => clearInterval(timer);
  }, [payment.status, refresh]);

  const amountText = formatPaise(payment.amountPaise);
  const hasPaise = payment.amountPaise !== payment.baseAmountPaise;
  const done = payment.status === 'confirmed';

  const sendProof = async () => {
    setError('');
    const cleanUtr = normalizeUtr(utr);
    if (cleanUtr && !isValidUtr(cleanUtr)) {
      setError('The transaction ID (UTR) is the 12-digit number shown in your UPI app after paying.');
      return;
    }
    if (!cleanUtr && !screenshot) {
      setError('Add the transaction ID, or a screenshot of the payment.');
      return;
    }
    setSending(true);
    try {
      const res = await axios.post(`/api/payments/${payment.id}/proof`, {
        key: accessKey,
        utr: cleanUtr || undefined,
        screenshot: screenshot || undefined,
        source: 'typed',
      });
      setPayment(res.data.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not send it. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const pickScreenshot = async (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image of the payment screen.');
      return;
    }
    try {
      setScreenshot(await shrinkImage(file));
      setError('');
    } catch {
      setError('Could not read that image.');
    }
  };

  const iosLinks = useMemo(
    () => IOS_APPS.map((app) => ({ ...app, href: payment.upiLink.replace(/^upi:\/\/pay\?/, app.scheme) })),
    [payment.upiLink]
  );

  const statusTone =
    payment.status === 'confirmed'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-900'
      : payment.status === 'rejected'
        ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-200 dark:border-red-900'
        : 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-900';

  return (
    <div className="space-y-5">
      <div className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-[color:var(--muted)]">{payment.eventTitle}</p>
            <p className="numeric-font mt-1 text-3xl font-semibold text-[color:var(--ink)]">{amountText}</p>
            <p className="mt-1 text-sm text-[color:var(--muted)]">
              {payment.participants > 1 ? `${payment.participants} people · ` : ''}Reference {payment.code}
            </p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-sm font-medium ${statusTone}`}>
            {paymentStatusLabel(payment.status)}
          </span>
        </div>

        {hasPaise && !done && (
          <p className="mt-4 rounded-2xl bg-[color:var(--surface-2)] p-3 text-sm leading-6 text-[color:var(--ink)]">
            Please pay exactly <strong>{amountText}</strong>, paise included. The paise tell us the payment is yours, so
            it&apos;s confirmed without you doing anything more.
          </p>
        )}
      </div>

      {done ? (
        <div className={card}>
          <h3 className="text-lg font-semibold text-[color:var(--ink)]">Payment confirmed</h3>
          <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
            Thank you. Your receipt has been emailed to you.
            {payment.utr ? ` Transaction ID ${payment.utr}.` : ''}
          </p>
          <Link href="/download-receipt" className={`${secondaryButton} mt-4`}>
            Download receipt
          </Link>
        </div>
      ) : payment.status === 'rejected' ? (
        <div className={card}>
          <h3 className="text-lg font-semibold text-[color:var(--ink)]">We couldn&apos;t find this payment</h3>
          <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
            The event team checked and couldn&apos;t find it in our bank account. If you did pay, please write to
            info@sahajayogatelangana.org with reference {payment.code} and your transaction ID.
          </p>
        </div>
      ) : step === 'pay' ? (
        <div className={card}>
          <h3 className="text-lg font-semibold text-[color:var(--ink)]">Pay with any UPI app</h3>
          {payment.status === 'expired' && (
            <p className="mt-2 text-sm text-[color:var(--muted)]">
              This payment window closed after 48 hours. If you&apos;ve already paid, tap &quot;I&apos;ve paid&quot; below.
            </p>
          )}

          {device === 'android' && payment.upiLink && (
            <a href={payment.upiLink} className={`${primaryButton} mt-4`}>
              Pay {amountText} with UPI app
            </a>
          )}
          {device === 'ios' && payment.upiLink && (
            <div className="mt-4 grid gap-2">
              {iosLinks.map((app) => (
                <a key={app.label} href={app.href} className={app.label === 'Google Pay' ? primaryButton : secondaryButton}>
                  Pay with {app.label}
                </a>
              ))}
            </div>
          )}

          {qr && (device === 'desktop' || showQr) && (
            <div className="mt-4 flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`UPI QR code for ${amountText}`} className="h-64 w-64 rounded-2xl border border-[color:var(--border)] bg-white p-2" />
              <p className="mt-2 text-center text-sm text-[color:var(--muted)]">
                Scan with GPay, PhonePe, Paytm or BHIM. The amount is filled in for you.
              </p>
            </div>
          )}
          {device !== 'desktop' && qr && !showQr && (
            <button type="button" onClick={() => setShowQr(true)} className="mt-3 w-full text-center text-sm text-[color:var(--primary)]">
              Paying from another phone? Show QR code
            </button>
          )}

          <p className="mt-4 text-center text-sm text-[color:var(--muted)]">
            Paying to {payment.payeeName} · {payment.upiId}
          </p>

          <button type="button" onClick={() => setStep('proof')} className={`${secondaryButton} mt-4`}>
            I&apos;ve paid
          </button>
        </div>
      ) : (
        <div className={card}>
          {payment.status === 'pending' || payment.status === 'problem' ? (
            <>
              <h3 className="text-lg font-semibold text-[color:var(--ink)]">Your ticket is on its way</h3>
              <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
                We&apos;ve emailed your ticket marked &quot;Payment to be confirmed&quot;. You can attend with it. We&apos;ll email
                again once the payment shows in our bank account, usually within a day.
              </p>
              {payment.utr && (
                <p className="mt-3 text-sm text-[color:var(--ink)]">
                  Transaction ID: <span className="numeric-font font-medium">{payment.utr}</span>
                </p>
              )}
              {!payment.utr && (
                <p className="mt-3 text-sm text-[color:var(--muted)]">Adding the transaction ID helps us confirm it faster:</p>
              )}
            </>
          ) : (
            <>
              <h3 className="text-lg font-semibold text-[color:var(--ink)]">Tell us about your payment</h3>
              <p className="mt-2 text-sm leading-6 text-[color:var(--muted)]">
                Find the payment in your UPI app&apos;s history. The transaction ID (UTR) is the 12-digit number on it.
              </p>
            </>
          )}

          {!payment.utr && (
            <div className="mt-4 space-y-3">
              <div>
                <label htmlFor="utr" className="mb-1 block text-sm font-medium text-[color:var(--ink)]">
                  Transaction ID (UTR)
                </label>
                <input
                  id="utr"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="12 digits, e.g. 431298765012"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  className="admin-input numeric-font"
                />
              </div>
              {!payment.hasScreenshot && (
                <div>
                  <label htmlFor="shot" className="mb-1 block text-sm font-medium text-[color:var(--ink)]">
                    Or a screenshot of the payment
                  </label>
                  <input id="shot" type="file" accept="image/*" onChange={(e) => pickScreenshot(e.target.files?.[0])} className="text-sm" />
                  {screenshot && <p className="mt-1 text-sm text-[color:var(--muted)]">Screenshot added.</p>}
                </div>
              )}
              {error && <p className="text-sm text-[color:var(--danger)]">{error}</p>}
              <button type="button" onClick={sendProof} disabled={sending} className={primaryButton}>
                {sending ? 'Sending…' : payment.status === 'awaiting' || payment.status === 'expired' ? 'Get my ticket' : 'Add transaction ID'}
              </button>
              {(payment.status === 'awaiting' || payment.status === 'expired') && (
                <button type="button" onClick={() => setStep('pay')} className="w-full text-center text-sm text-[color:var(--primary)]">
                  Back to payment
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
