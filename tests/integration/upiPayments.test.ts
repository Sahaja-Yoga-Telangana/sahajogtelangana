import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import * as XLSX from 'xlsx';

let reviewerSession: { id: string; email: string; name?: string; role: string } | null = null;
const sentEmails: { to: string; subject: string; html: string }[] = [];

vi.mock('@/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth')>();
  return {
    ...actual,
    getRequiredSession: vi.fn(async () => null), // registrations come from guests
    getSessionFromRequest: vi.fn(async () => reviewerSession),
  };
});

vi.mock('@/config/mail', () => ({
  sendEmail: vi.fn(async (to: string, subject: string, html: string) => {
    sentEmails.push({ to, subject, html });
    return 'id';
  }),
  getAdminEmails: () => [],
}));

let mongoServer: MongoMemoryServer;
let Event: any;
let EventRegistration: any;
let Payment: any;
let BankCredit: any;
let PaymentSettings: any;
let eventId = '';
let volunteerId = '';

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(uri);
  ({ Event } = await import('@/models/Event'));
  ({ EventRegistration } = await import('@/models/EventRegistration'));
  ({ Payment, BankCredit, PaymentSettings } = await import('@/models/Payment'));
  await Payment.syncIndexes();
  await BankCredit.syncIndexes();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  reviewerSession = null;
  sentEmails.length = 0;
  await Promise.all([
    Event.deleteMany({}), EventRegistration.deleteMany({}), Payment.deleteMany({}), BankCredit.deleteMany({}), PaymentSettings.deleteMany({}),
  ]);
  volunteerId = String(new mongoose.Types.ObjectId());
  const event = await Event.create({
    title: 'Navaratri Puja', description: 'd', date: new Date(Date.now() + 7 * 86400000), time: '10:00', location: 'Hyderabad',
    eventType: 'public_program', state: 'Telangana', audience: 'seekers',
    priceBelow12: 1000, price12To24: 1800, price25AndAbove: 2600,
    collectUpiPayment: true, createdBy: volunteerId,
  });
  eventId = String(event._id);
  await PaymentSettings.create({ key: 'upi', upiId: 'trust@hdfcbank', payeeName: 'Sahaja Yoga Trust' });
});

const post = (url: string, body: unknown) =>
  new NextRequest(url, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });

async function register(extra: Record<string, unknown> = {}) {
  const { POST } = await import('@/app/api/event-registrations/route');
  return POST(post('http://localhost/api/event-registrations', {
    eventId, eventTitle: 'Navaratri Puja', name: 'Priya', state: 'Telangana', city: 'Hyderabad', age: 30, email: 'priya@test.dev', ...extra,
  }));
}

async function sendProof(payment: { id: string; accessKey: string }, body: Record<string, unknown>) {
  const { POST } = await import('@/app/api/payments/[id]/proof/route');
  return POST(post(`http://localhost/api/payments/${payment.id}/proof`, { key: payment.accessKey, ...body }), { params: { id: payment.id } });
}

function statementFile(lines: [string, string, string][]) {
  const sheet = XLSX.utils.aoa_to_sheet([['Date', 'Narration', 'Chq./Ref.No.', 'Withdrawal Amt.', 'Deposit Amt.'], ...lines.map(([d, n, amt]) => [d, n, '', '', amt])]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'S');
  const csv = XLSX.write(book, { type: 'buffer', bookType: 'csv' }) as Buffer;
  return `data:text/csv;base64,${csv.toString('base64')}`;
}

async function uploadStatement(file: string) {
  const { POST } = await import('@/app/api/payments/statement/route');
  return POST(post('http://localhost/api/payments/statement', { file }));
}

describe('registering for a UPI event', () => {
  it('creates an awaiting registration and a payment with a unique amount, without a transaction number', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.payment.status).toBe('awaiting');
    expect(body.payment.amountPaise).toBeGreaterThan(260000);
    expect(body.payment.amountPaise).toBeLessThan(260100);
    expect(body.payment.upiLink).toContain('pa=trust%40hdfcbank');
    expect(body.payment.accessKey).toBeTruthy();
    const registration = await EventRegistration.findById(body.data._id).lean();
    expect(registration).toMatchObject({ paymentStatus: 'awaiting', transactionNumber: '', paymentId: body.payment.id });
    expect(sentEmails).toHaveLength(0); // no ticket until they've paid
  });

  it('never lets two open payments share an amount', async () => {
    const amounts = new Set<number>();
    for (let i = 0; i < 5; i++) amounts.add((await (await register({ email: `p${i}@test.dev` })).json()).payment.amountPaise);
    expect(amounts.size).toBe(5);
  });

  it('a group pays once for everyone', async () => {
    const { POST } = await import('@/app/api/event-registrations/route');
    const res = await POST(post('http://localhost/api/event-registrations', {
      eventId, eventTitle: 'Navaratri Puja', totalAmountPaid: 2600 + 1000,
      sharedDetails: { state: 'Telangana', city: 'Hyderabad', email: 'family@test.dev' },
      participants: [{ name: 'Mother', age: 40 }, { name: 'Child', age: 8 }],
    }));
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.payment.baseAmountPaise).toBe(360000);
    expect(body.payment.participants).toBe(2);
    expect(await EventRegistration.countDocuments({ paymentId: body.payment.id, paymentStatus: 'awaiting' })).toBe(2);
  });

  it('cannot be marked confirmed by the request itself', async () => {
    await PaymentSettings.deleteMany({}); // UPI not set up: the old typed-transaction flow
    const res = await register({ transactionNumber: 'T1', paymentStatus: 'confirmed', paymentId: 'x' });
    const body = await res.json();
    expect(body.data.paymentStatus).toBe('');
    expect(body.data.paymentId).toBe('');
  });

  it('the receipt email endpoint refuses unpaid UPI registrations', async () => {
    const body = await (await register()).json();
    const { POST } = await import('@/app/api/email-receipt/route');
    const res = await POST(post('http://localhost/api/email-receipt', {
      email: 'priya@test.dev', registrationId: body.data._id, receiptNumber: body.data.receiptNumber,
    }));
    expect(res.status).toBe(409);
  });
});

describe('paying and confirming', () => {
  it('UTR from the UPI app: pending ticket emailed, then the bank statement confirms it', async () => {
    const { payment } = await (await register()).json();
    const res = await sendProof(payment, { utr: '431298765012', source: 'upi-app' });
    expect(res.status).toBe(200);
    expect((await res.json()).data.status).toBe('pending');
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0].subject).toMatch(/payment to be confirmed/i);
    expect(sentEmails[0].html).toContain('Payment to be confirmed');

    reviewerSession = { id: 'a1', email: 'admin@test.dev', name: 'Admin', role: 'Admin' };
    const upload = await uploadStatement(statementFile([['05/12/26', 'UPI-PRIYA-431298765012', (payment.amountPaise / 100).toFixed(2)]]));
    expect((await upload.json()).data).toMatchObject({ creditsRead: 1, confirmed: 1 });
    const stored = await Payment.findById(payment.id).lean();
    expect(stored).toMatchObject({ status: 'confirmed', confirmSource: 'bank-statement', slotOpen: false });
    expect(await EventRegistration.findOne({ paymentId: payment.id }).lean()).toMatchObject({ paymentStatus: 'confirmed', transactionNumber: '431298765012' });
    expect(sentEmails).toHaveLength(2);
    expect(sentEmails[1].subject).toMatch(/Registration Confirmation/);
  });

  it('no UTR at all: the unique amount alone confirms it and fills in the UTR', async () => {
    const { payment } = await (await register()).json();
    reviewerSession = { id: 'a1', email: 'admin@test.dev', name: 'Admin', role: 'Admin' };
    await uploadStatement(statementFile([['05/12/26', 'UPI/431298765077/PRIYA', (payment.amountPaise / 100).toFixed(2)]]));
    expect(await Payment.findById(payment.id).lean()).toMatchObject({ status: 'confirmed', utr: '431298765077', utrSource: 'bank' });
  });

  it('statement first, UTR later: confirms as soon as the payer sends it', async () => {
    const { payment } = await (await register()).json();
    reviewerSession = { id: 'a1', email: 'admin@test.dev', name: 'Admin', role: 'Admin' };
    // Paid a round ₹2,600, so the amount doesn't match; the credit waits.
    await uploadStatement(statementFile([['05/12/26', 'UPI/431298765055/PRIYA', '2600.00']]));
    expect((await Payment.findById(payment.id).lean()).status).toBe('awaiting');
    reviewerSession = null;
    const res = await sendProof(payment, { utr: '431298765055' });
    expect((await res.json()).data.status).toBe('confirmed');
  });

  it('flags a UTR whose bank amount is wrong', async () => {
    const { payment } = await (await register()).json();
    await sendProof(payment, { utr: '431298765012' });
    reviewerSession = { id: 'a1', email: 'admin@test.dev', name: 'Admin', role: 'Admin' };
    const upload = await uploadStatement(statementFile([['05/12/26', 'UPI-431298765012', '100.00']]));
    expect((await upload.json()).data.problem).toBe(1);
    const stored = await Payment.findById(payment.id).lean();
    expect(stored.status).toBe('problem');
    expect(stored.reviewNote).toMatch(/₹100.00/);
  });

  it('rejects a UTR already used by another registration, and a wrong key', async () => {
    const first = (await (await register()).json()).payment;
    const second = (await (await register({ email: 'b@test.dev' })).json()).payment;
    await sendProof(first, { utr: '431298765012' });
    expect((await sendProof(second, { utr: '431298765012' })).status).toBe(409);
    expect((await sendProof({ ...second, accessKey: 'wrong' }, { utr: '431298765019' })).status).toBe(404);
    expect((await sendProof(second, { utr: '12345' })).status).toBe(400);
  });

  it('accepts a screenshot instead of a UTR', async () => {
    const { payment } = await (await register()).json();
    const res = await sendProof(payment, { screenshot: 'data:image/png;base64,iVBORw0KGgo=' });
    expect((await res.json()).data).toMatchObject({ status: 'pending', hasScreenshot: true });
  });
});

describe('reviewing payments', () => {
  async function review(id: string, body: Record<string, unknown>) {
    const { POST } = await import('@/app/api/payments/[id]/review/route');
    return POST(post(`http://localhost/api/payments/${id}/review`, body), { params: { id } });
  }

  it('the event volunteer can confirm; another volunteer and plain users cannot', async () => {
    const { payment } = await (await register()).json();
    await sendProof(payment, { utr: '431298765012' });

    reviewerSession = { id: 'u1', email: 'u@test.dev', role: 'User' };
    expect((await review(payment.id, { action: 'confirm' })).status).toBe(403);
    reviewerSession = { id: String(new mongoose.Types.ObjectId()), email: 'v2@test.dev', role: 'Volunteer' };
    expect((await review(payment.id, { action: 'confirm' })).status).toBe(403);

    reviewerSession = { id: volunteerId, email: 'v@test.dev', name: 'Event Volunteer', role: 'Volunteer' };
    const { GET } = await import('@/app/api/payments/route');
    const list = await (await GET(new NextRequest('http://localhost/api/payments?status=to-check'))).json();
    expect(list.data.map((p: any) => p.id)).toEqual([payment.id]);
    expect(list.canManageSettings).toBe(false);

    const res = await review(payment.id, { action: 'confirm', note: 'Seen in GPay history' });
    expect(res.status).toBe(200);
    expect(await Payment.findById(payment.id).lean()).toMatchObject({ status: 'confirmed', confirmSource: 'reviewer', reviewedBy: 'Event Volunteer' });
  });

  it('rejecting needs a reason and frees the amount', async () => {
    const { payment } = await (await register()).json();
    reviewerSession = { id: 'a1', email: 'admin@test.dev', name: 'Admin', role: 'Admin' };
    expect((await review(payment.id, { action: 'reject' })).status).toBe(400);
    expect((await review(payment.id, { action: 'reject', note: 'Not in bank' })).status).toBe(200);
    expect(await Payment.findById(payment.id).lean()).toMatchObject({ status: 'rejected', slotOpen: false });
    expect(await EventRegistration.findOne({ paymentId: payment.id }).lean()).toMatchObject({ paymentStatus: 'rejected' });
  });

  it('only Admins change the UPI ID or upload statements', async () => {
    const { PUT } = await import('@/app/api/payments/settings/route');
    const put = (body: unknown) => PUT(new NextRequest('http://localhost/api/payments/settings', { method: 'PUT', body: JSON.stringify(body) }));
    reviewerSession = { id: volunteerId, email: 'v@test.dev', role: 'Volunteer' };
    expect((await put({ upiId: 'x@okaxis', payeeName: 'X' })).status).toBe(403);
    expect((await uploadStatement(statementFile([]))).status).toBe(403);
    reviewerSession = { id: 'a1', email: 'admin@test.dev', name: 'Admin', role: 'Admin' };
    expect((await put({ upiId: 'bad id', payeeName: 'X' })).status).toBe(400);
    expect((await put({ upiId: 'sytrust@icici', payeeName: 'SY Trust' })).status).toBe(200);
    expect((await PaymentSettings.findOne({ key: 'upi' }).lean()).upiId).toBe('sytrust@icici');
  });

  it('unpaid payments expire after 48 hours and free their amount', async () => {
    const { payment } = await (await register()).json();
    await Payment.collection.updateOne({ _id: new mongoose.Types.ObjectId(payment.id) }, { $set: { createdAt: new Date(Date.now() - 49 * 3600 * 1000) } });
    const { releaseExpiredPayments } = await import('@/lib/payments');
    expect(await releaseExpiredPayments()).toBe(1);
    expect(await Payment.findById(payment.id).lean()).toMatchObject({ status: 'expired', slotOpen: false });
    // Paying late still works: it goes back to pending for checking.
    const res = await sendProof(payment, { utr: '431298765012' });
    expect((await res.json()).data.status).toBe('pending');
  });
});

describe("an event with its own UPI ID", () => {
  beforeEach(async () => {
    await Event.updateOne({ _id: eventId }, { $set: { upiId: 'centre@axisbank', upiPayeeName: 'SY Centre' } });
  });

  it('asks payers to pay the event account, and the payment keeps it after the event changes', async () => {
    const { payment } = await (await register()).json();
    expect(payment.upiLink).toContain('pa=centre%40axisbank');
    expect(payment.ownAccount).toBe(true);
    await Event.updateOne({ _id: eventId }, { $set: { upiId: '' } });
    const { GET } = await import('@/app/api/payments/[id]/route');
    const res = await GET(new NextRequest(`http://localhost/api/payments/${payment.id}?key=${payment.accessKey}`), { params: { id: payment.id } });
    expect((await res.json()).data).toMatchObject({ upiId: 'centre@axisbank', payeeName: 'SY Centre' });
  });

  it("works even before the trust's UPI ID is set", async () => {
    await PaymentSettings.deleteMany({});
    const { payment } = await (await register()).json();
    expect(payment.upiLink).toContain('pa=centre%40axisbank');
  });

  it("the trust's statement never confirms it", async () => {
    const { payment } = await (await register()).json();
    reviewerSession = { id: 'a1', email: 'admin@test.dev', name: 'Admin', role: 'Admin' };
    await uploadStatement(statementFile([['05/12/26', 'UPI/431298765077/PRIYA', (payment.amountPaise / 100).toFixed(2)]]));
    expect((await Payment.findById(payment.id).lean()).status).toBe('awaiting');

    await sendProof(payment, { utr: '431298765077' });
    expect((await Payment.findById(payment.id).lean()).status).toBe('pending'); // a person checks the event's account
  });

  it('only Admins can set it, and it must be a valid UPI ID', async () => {
    const { sanitizeEventInput } = await import('@/lib/eventAccess');
    const body = { upiId: ' mine@okicici ', upiPayeeName: 'Me' };
    const asVolunteer = sanitizeEventInput(body, { isCreate: false });
    expect('data' in asVolunteer && asVolunteer.data).toEqual({});
    const asAdmin = sanitizeEventInput(body, { isCreate: false, canSetPaymentAccount: true });
    expect('data' in asAdmin && asAdmin.data).toEqual({ upiId: 'mine@okicici', upiPayeeName: 'Me' });
    expect(sanitizeEventInput({ upiId: 'not an id' }, { isCreate: false, canSetPaymentAccount: true })).toHaveProperty('error');
    expect(sanitizeEventInput({ upiId: '' }, { isCreate: false, canSetPaymentAccount: true })).toEqual({ data: { upiId: '' } });
  });
});
