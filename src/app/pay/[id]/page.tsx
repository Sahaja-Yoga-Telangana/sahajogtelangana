'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import axios from 'axios';
import UpiPayPanel, { type PayerPayment } from '@/components/payments/UpiPayPanel';

/** A payer's own payment, opened from the ticket email or after registering. */
export default function PayPage({ params }: { params: { id: string } }) {
  const key = useSearchParams().get('key') || '';
  const [payment, setPayment] = useState<PayerPayment | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    axios
      .get(`/api/payments/${params.id}`, { params: { key } })
      .then((res) => setPayment(res.data.data))
      .catch(() => setError('This payment link is not valid. Please use the link from your email.'));
  }, [params.id, key]);

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold text-[color:var(--ink)]">Event payment</h1>
      {error ? (
        <p className="text-[color:var(--muted)]">{error}</p>
      ) : payment ? (
        <UpiPayPanel payment={payment} accessKey={key} />
      ) : (
        <p className="text-[color:var(--muted)]">Loading…</p>
      )}
    </div>
  );
}
