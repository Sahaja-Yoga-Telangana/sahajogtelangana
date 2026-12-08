import { describe, it, expect } from 'vitest';
import {
  buildUpiLink,
  formatPaise,
  isValidUpiId,
  isValidUtr,
  makePaymentCode,
  normalizeUtr,
  parseUpiAppResponse,
  pickUniqueAmount,
} from '@/lib/upi';
import { parseStatementRows } from '@/lib/bankStatement';

describe('UPI helpers', () => {
  it('builds a UPI link with the exact amount and note', () => {
    const link = buildUpiLink({ upiId: 'trust@hdfcbank', payeeName: 'Sahaja Yoga Trust', amountPaise: 260037, note: 'SYT-4K7Q Puja', reference: 'SYT-4K7Q' });
    expect(link).toBe('upi://pay?pa=trust%40hdfcbank&pn=Sahaja%20Yoga%20Trust&am=2600.37&cu=INR&tn=SYT-4K7Q%20Puja&tr=SYT-4K7Q');
  });

  it('checks UTRs and UPI IDs', () => {
    expect(isValidUtr('4312 9876 5012')).toBe(true);
    expect(normalizeUtr('431-298-765-012')).toBe('431298765012');
    expect(isValidUtr('43129876501')).toBe(false);
    expect(isValidUtr('ABC298765012')).toBe(false);
    expect(isValidUpiId('trust.sy@hdfcbank')).toBe(true);
    expect(isValidUpiId('not an id')).toBe(false);
  });

  it('formats amounts with paise only when there are some', () => {
    expect(formatPaise(260000)).toBe('₹2,600');
    expect(formatPaise(260037)).toBe('₹2,600.37');
  });

  it('picks an amount no open payment is using, or null when all 99 are taken', () => {
    const taken = Array.from({ length: 98 }, (_, i) => 260001 + i); // .01 to .98
    expect(pickUniqueAmount(260000, taken)).toBe(260099);
    expect(pickUniqueAmount(260000, [...taken, 260099])).toBeNull();
    const amount = pickUniqueAmount(100000, [])!;
    expect(amount).toBeGreaterThan(100000);
    expect(amount).toBeLessThan(100100);
  });

  it('makes short readable payment codes', () => {
    expect(makePaymentCode()).toMatch(/^SYT-[A-HJ-NP-Z2-9]{4}$/);
  });

  it('reads the UTR from what Android UPI apps return', () => {
    expect(parseUpiAppResponse('txnId=AXI9&responseCode=00&Status=SUCCESS&txnRef=SYT-4K7Q&ApprovalRefNo=431298765012')).toEqual({
      status: 'success', utr: '431298765012', txnId: 'AXI9',
    });
    // Some apps leave ApprovalRefNo empty but send a 12-digit txnId.
    expect(parseUpiAppResponse('txnid=431298765099&status=success&approvalRefNo=')).toMatchObject({ status: 'success', utr: '431298765099' });
    expect(parseUpiAppResponse('Status=FAILURE&responseCode=ZD')).toMatchObject({ status: 'failure', utr: '' });
    expect(parseUpiAppResponse('')).toMatchObject({ status: 'unknown', utr: '' });
  });
});

describe('bank statement reader', () => {
  it('reads an HDFC-style statement: Narration + Deposit Amt, skipping debits and preamble', () => {
    const rows = [
      ['SAHAJA YOGA TRUST'],
      ['Statement of account'],
      [],
      ['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'],
      ['01/12/26', 'UPI-PRIYA SHARMA-priya@okaxis-431298765012-SYT-4K7Q', '0000431298765012', '01/12/26', '', '2,600.37', '50,000.00'],
      ['01/12/26', 'NEFT-ELECTRICITY', 'N123', '01/12/26', '1,200.00', '', '48,800.00'],
      ['02/12/26', 'CASH DEPOSIT', '', '02/12/26', '', '500.00', '49,300.00'],
    ];
    const result = parseStatementRows(rows);
    expect(result.error).toBeUndefined();
    expect(result.credits).toEqual([
      { utr: '431298765012', amountPaise: 260037, creditedOn: '01/12/26', description: 'UPI-PRIYA SHARMA-priya@okaxis-431298765012-SYT-4K7Q' },
    ]);
    expect(result.skipped).toBe(1);
  });

  it('reads statements with one Amount column and a Dr/Cr column', () => {
    const rows = [
      ['Txn Date', 'Description', 'Amount', 'Dr/Cr'],
      ['03-12-2026', 'UPI/431298765013/ANIL', '1800.12', 'CR'],
      ['03-12-2026', 'UPI/431298765014/RENT', '9000', 'DR'],
    ];
    expect(parseStatementRows(rows).credits).toMatchObject([{ utr: '431298765013', amountPaise: 180012 }]);
  });

  it('explains when it cannot find the columns', () => {
    expect(parseStatementRows([['a', 'b'], ['1', '2']]).error).toMatch(/columns/);
  });
});
