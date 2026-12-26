import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connect } from "@/database/mongo.config";
import { getMailConfigStatus } from "@/config/mail";
import Env from "@/config/env";
import { sendToSentryHttp } from "@/lib/monitoring";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  let dbStatus: "up" | "down" = "down";
  let dbError: string | undefined;

  try {
    await Promise.race([
      connect().then(() => mongoose.connection.db?.admin().ping()),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Database ping timeout")), 5000)
      ),
    ]);
    dbStatus = "up";
  } catch (err: any) {
    dbStatus = "down";
    dbError = err?.message || "Database connection failed";
    // Fire out-of-band Sentry event when Mongo is unreachable (won't hit DB)
    sendToSentryHttp({
      source: "api",
      severity: "critical",
      category: "db",
      title: "Health check failed: MongoDB unreachable",
      message: dbError || "Database connection failed",
      route: "/api/health",
      statusCode: 503,
      fingerprint: "health-db-down",
    }).catch(() => {});
  }

  const mail = getMailConfigStatus();
  const sentryConfigured = Boolean((process.env.SENTRY_DSN || Env.SENTRY_DSN || "").trim());
  const latencyMs = Date.now() - startedAt;
  const ok = dbStatus === "up";

  return NextResponse.json(
    {
      status: ok ? "ok" : "degraded",
      db: dbStatus,
      ...(dbError ? { dbError: "Database unreachable" } : {}),
      mailConfigured: mail.configured,
      sentryConfigured,
      latencyMs,
      timestamp: new Date().toISOString(),
    },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
