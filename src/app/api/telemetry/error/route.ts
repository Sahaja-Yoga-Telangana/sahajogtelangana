import { NextRequest, NextResponse } from "next/server";
import { recordErrorEvent } from "@/lib/monitoring";
import { shouldIgnoreClientError, type ErrorCategory, type ErrorSource } from "@/lib/monitoringCore";

export const dynamic = "force-dynamic";

const ALLOWED_SOURCES = new Set<ErrorSource>(["web", "app"]);
const ALLOWED_CATEGORIES = new Set<ErrorCategory>([
  "db",
  "smtp",
  "auth",
  "payment",
  "api",
  "ui",
  "network",
  "ocr",
  "other",
]);

// Lightweight per-instance rate limit to protect DB & inbox from client loops
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 30;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;

function allowRequest(ip: string): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    if (rateBuckets.size > 500) {
      for (const [k, v] of Array.from(rateBuckets.entries())) {
        if (v.resetAt <= now) rateBuckets.delete(k);
      }
    }
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  if (!allowRequest(ip)) {
    return NextResponse.json(
      { ok: false, error: "Too many error reports" },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  let body: any;
  try {
    const raw = await request.text();
    if (raw.length > 24_000) {
      return NextResponse.json(
        { ok: false, error: "Payload too large" },
        { status: 413, headers: CORS_HEADERS }
      );
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const rawSource = String(body?.source || "").toLowerCase() as ErrorSource;
  const source: ErrorSource = ALLOWED_SOURCES.has(rawSource) ? rawSource : "web";
  const rawCategory = String(body?.category || "other").toLowerCase() as ErrorCategory;
  const category: ErrorCategory = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : "other";
  const message = String(body?.message || "").trim();
  const route = String(body?.route || "").trim();
  const statusCode =
    typeof body?.statusCode === "number" && Number.isFinite(body.statusCode)
      ? body.statusCode
      : undefined;

  if (!message) {
    return NextResponse.json(
      { ok: false, error: "message is required" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (shouldIgnoreClientError({ statusCode, message, route })) {
    return NextResponse.json(
      { ok: true, ignored: true },
      { status: 202, headers: CORS_HEADERS }
    );
  }

  const result = await recordErrorEvent({
    source,
    category,
    title: body?.title ? String(body.title) : undefined,
    message,
    route,
    statusCode,
    appVersion: body?.appVersion ? String(body.appVersion) : undefined,
    platform: body?.platform ? String(body.platform) : undefined,
    stack: body?.stack ? String(body.stack) : undefined,
    userKey: body?.userKey ? String(body.userKey) : ip,
  });

  return NextResponse.json(
    { ok: true, ...result },
    { status: 202, headers: CORS_HEADERS }
  );
}
