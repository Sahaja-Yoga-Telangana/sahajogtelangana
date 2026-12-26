import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { requireAdminSession } from "@/lib/auth";
import { connect } from "@/database/mongo.config";
import { ErrorEvent } from "@/models/ErrorEvent";
import { getMailConfigStatus } from "@/config/mail";
import Env from "@/config/env";
import { getAlertRecipient, sendTestAlertEmail } from "@/lib/monitoring";
import { ALERT_RULES } from "@/lib/monitoringCore";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set(["open", "acknowledged", "resolved"]);

export async function GET(request: NextRequest) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const startedAt = Date.now();
  let dbStatus: "up" | "down" = "down";
  try {
    await connect();
    await mongoose.connection.db?.admin().ping();
    dbStatus = "up";
  } catch {
    dbStatus = "down";
  }
  const dbLatencyMs = Date.now() - startedAt;

  const { searchParams } = new URL(request.url);
  const statusFilter = (searchParams.get("status") || "open").toLowerCase();
  const severityFilter = (searchParams.get("severity") || "").toLowerCase();
  const sourceFilter = (searchParams.get("source") || "").toLowerCase();

  const query: Record<string, any> = {};
  if (ALLOWED_STATUSES.has(statusFilter)) query.status = statusFilter;
  if (["critical", "high", "medium", "low"].includes(severityFilter)) query.severity = severityFilter;
  if (["api", "web", "app"].includes(sourceFilter)) query.source = sourceFilter;

  let events: any[] = [];
  let summary = {
    last1h: 0,
    last24h: 0,
    openCritical: 0,
    openHigh: 0,
    openTotal: 0,
  };

  if (dbStatus === "up") {
    const now = Date.now();
    const oneHourAgo = new Date(now - 60 * 60 * 1000);
    const twentyFourHoursAgo = new Date(now - 24 * 60 * 60 * 1000);

    const [docs, last1h, last24h, openCritical, openHigh, openTotal] = await Promise.all([
      ErrorEvent.find(query).sort({ lastSeen: -1 }).limit(60).lean(),
      ErrorEvent.countDocuments({ lastSeen: { $gte: oneHourAgo } }),
      ErrorEvent.countDocuments({ lastSeen: { $gte: twentyFourHoursAgo } }),
      ErrorEvent.countDocuments({ status: "open", severity: "critical" }),
      ErrorEvent.countDocuments({ status: "open", severity: "high" }),
      ErrorEvent.countDocuments({ status: "open" }),
    ]);

    summary = { last1h, last24h, openCritical, openHigh, openTotal };
    events = docs.map((d: any) => ({
      id: String(d._id),
      fingerprint: d.fingerprint,
      source: d.source,
      severity: d.severity,
      category: d.category,
      title: d.title,
      message: d.message,
      route: d.route,
      statusCode: d.statusCode,
      appVersion: d.appVersion,
      platform: d.platform,
      sampleStack: d.sampleStack,
      totalCount: d.totalCount || 0,
      recentUsers: Array.isArray(d.userKeys) ? d.userKeys.length : 0,
      windowHits1h: Array.isArray(d.windowHits)
        ? d.windowHits.filter((t: any) => new Date(t).getTime() >= oneHourAgo.getTime()).length
        : 0,
      status: d.status,
      firstSeen: d.firstSeen,
      lastSeen: d.lastSeen,
      lastAlertedAt: d.lastAlertedAt,
      alertCount: d.alertCount || 0,
    }));
  }

  return NextResponse.json(
    {
      data: {
        status: dbStatus === "up" ? "ok" : "degraded",
        db: { status: dbStatus, latencyMs: dbLatencyMs },
        mail: getMailConfigStatus(),
        sentryConfigured: Boolean((process.env.SENTRY_DSN || Env.SENTRY_DSN || "").trim()),
        alertEmail: getAlertRecipient(),
        thresholds: ALERT_RULES,
        summary,
        events,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(request: NextRequest) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (body?.action === "test_alert") {
    const result = await sendTestAlertEmail();
    // Always return 200 with structured result so the UI shows the exact SMTP reason
    // instead of a generic "Request failed with status code 500".
    return NextResponse.json(
      { data: result, ...(result.sent ? {} : { error: result.reason }) },
      { status: 200 }
    );
  }

  const id = String(body?.id || "").trim();
  const nextStatus = String(body?.status || "").toLowerCase();
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Valid error event id is required" }, { status: 400 });
  }
  if (!ALLOWED_STATUSES.has(nextStatus)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  await connect();
  const updated = await ErrorEvent.findByIdAndUpdate(
    id,
    { $set: { status: nextStatus } },
    { new: true }
  ).lean();

  if (!updated) {
    return NextResponse.json({ error: "Error event not found" }, { status: 404 });
  }

  return NextResponse.json({ data: { id, status: nextStatus } });
}
