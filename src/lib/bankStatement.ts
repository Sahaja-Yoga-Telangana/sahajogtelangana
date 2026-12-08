import * as XLSX from "xlsx";
import { isValidUtr, normalizeUtr } from "@/lib/upi";

/**
 * Reads credits out of a bank account statement downloaded from net banking (CSV or Excel).
 * Banks lay these out differently, so we look for the header row by name:
 * a description column (Narration / Description / Particulars / Remarks) and either a credit
 * column (Deposit / Credit / Cr Amount) or an Amount column with a Dr/Cr column.
 * The UTR is the 12-digit number in the reference column or the description.
 */

export type StatementCredit = {
  utr: string;
  amountPaise: number;
  creditedOn: string; // as written in the statement
  description: string;
};

export type StatementParseResult = {
  credits: StatementCredit[];
  /** Credit lines we could not read a UTR from (cash deposits, NEFT without a 12-digit ref, ...). */
  skipped: number;
  error?: string;
};

const DESCRIPTION_RE = /narration|description|particulars|remarks|details/i;
const CREDIT_RE = /deposit|credit|\bcr\b|cr\.? ?amount/i;
const DEBIT_RE = /withdraw|debit|\bdr\b/i;
const AMOUNT_RE = /^\s*(transaction )?amount/i;
const TYPE_RE = /dr\s*\/\s*cr|cr\s*\/\s*dr|^type$|txn type|transaction type/i;
const DATE_RE = /date/i;
const REF_RE = /ref|chq|cheque|utr|rrn/i;

function cell(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function toPaise(value: unknown): number {
  const text = cell(value).replace(/[₹,\s]|INR|Rs\.?/gi, "").replace(/(cr|dr)$/i, "");
  if (!text) return 0;
  const amount = Number(text);
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : 0;
}

function findUtr(...texts: string[]): string {
  for (const text of texts) {
    const direct = normalizeUtr(text);
    if (isValidUtr(direct)) return direct;
    const match = text.match(/(?<!\d)\d{12}(?!\d)/);
    if (match) return match[0];
  }
  return "";
}

export function parseStatementRows(rows: unknown[][]): StatementParseResult {
  let headerIndex = -1;
  let columns = { description: -1, credit: -1, amount: -1, type: -1, date: -1, ref: -1 };

  for (let i = 0; i < Math.min(rows.length, 60); i++) {
    const headers = (rows[i] || []).map(cell);
    const description = headers.findIndex((h) => DESCRIPTION_RE.test(h));
    if (description < 0) continue;
    const credit = headers.findIndex((h) => CREDIT_RE.test(h) && !DEBIT_RE.test(h) && !/balance/i.test(h));
    const amount = headers.findIndex((h) => AMOUNT_RE.test(h));
    const type = headers.findIndex((h) => TYPE_RE.test(h));
    if (credit < 0 && (amount < 0 || type < 0)) continue;
    headerIndex = i;
    columns = {
      description,
      credit,
      amount,
      type,
      date: headers.findIndex((h) => DATE_RE.test(h)),
      ref: headers.findIndex((h, index) => index !== description && REF_RE.test(h)),
    };
    break;
  }

  if (headerIndex < 0) {
    return {
      credits: [],
      skipped: 0,
      error: "Couldn't find the statement's columns. It needs a Narration/Description column and a Deposit/Credit column.",
    };
  }

  const credits: StatementCredit[] = [];
  const seen = new Set<string>();
  let skipped = 0;

  for (const row of rows.slice(headerIndex + 1)) {
    if (!row || row.every((value) => !cell(value))) continue;
    let amountPaise = 0;
    if (columns.credit >= 0) {
      amountPaise = toPaise(row[columns.credit]);
    } else if (/^c/i.test(cell(row[columns.type]))) {
      amountPaise = toPaise(row[columns.amount]);
    }
    if (amountPaise <= 0) continue; // debit or empty line

    const description = cell(row[columns.description]);
    const utr = findUtr(columns.ref >= 0 ? cell(row[columns.ref]) : "", description);
    if (!utr) {
      skipped++;
      continue;
    }
    if (seen.has(utr)) continue;
    seen.add(utr);
    credits.push({
      utr,
      amountPaise,
      creditedOn: columns.date >= 0 ? cell(row[columns.date]) : "",
      description: description.slice(0, 140),
    });
  }

  return { credits, skipped };
}

/** Reads a CSV, XLS or XLSX statement (first sheet). */
export function parseStatementFile(data: Buffer): StatementParseResult {
  try {
    const workbook = XLSX.read(data, { type: "buffer", cellDates: false, raw: false });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) return { credits: [], skipped: 0, error: "The file has no sheets." };
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: "" });
    return parseStatementRows(rows);
  } catch {
    return { credits: [], skipped: 0, error: "Couldn't read the file. Upload the statement as CSV or Excel." };
  }
}
