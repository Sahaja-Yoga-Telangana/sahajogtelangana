import { normalizeWhatsappNumber } from "@/lib/yuva";

/**
 * Trusted Yuva seminar auto-onboarding window:
 * 1 Jan 2027 00:00:00 IST through 5 Jan 2027 23:59:59.999 IST.
 */
export const SEMINAR_YUVA_START = new Date("2027-01-01T00:00:00.000+05:30");
export const SEMINAR_YUVA_END = new Date("2027-01-05T23:59:59.999+05:30");
export const SEMINAR_WINDOW_LABEL = "1 Jan – 5 Jan 2027 (IST)";

export function isWithinSeminarAutoWindow(now: Date = new Date()): boolean {
  const ts = now.getTime();
  return ts >= SEMINAR_YUVA_START.getTime() && ts <= SEMINAR_YUVA_END.getTime();
}

export function formatIstTimestamp(date: Date = new Date()): string {
  return (
    date.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }) + " IST"
  );
}

export function normalizeSeminarPhone(raw?: string | null): {
  tenDigit: string;
  whatsapp: string;
  candidates: string[];
} {
  const whatsapp = normalizeWhatsappNumber(raw);
  const digits = whatsapp.replace(/\D/g, "");
  let tenDigit = "";
  if (digits.length === 10) {
    tenDigit = digits;
  } else if (digits.length === 12 && digits.startsWith("91")) {
    tenDigit = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    tenDigit = digits.slice(1);
  }

  const candidateSet = new Set<string>();
  if (tenDigit) {
    candidateSet.add(tenDigit);
    candidateSet.add(`+91${tenDigit}`);
    candidateSet.add(`91${tenDigit}`);
  }
  if (whatsapp) candidateSet.add(whatsapp);
  if (digits) candidateSet.add(digits);

  return {
    tenDigit,
    whatsapp,
    candidates: Array.from(candidateSet),
  };
}
