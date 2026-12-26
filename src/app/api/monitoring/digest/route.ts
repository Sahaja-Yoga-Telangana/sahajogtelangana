import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import Env from "@/config/env";
import { runMonitoringDigest } from "@/lib/monitoring";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cronSecret = (process.env.CRON_SECRET || Env.CRON_SECRET || "").trim();
  const authHeader = request.headers.get("authorization") || "";
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isCron) {
    const session = await requireAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const sendDigest = request.nextUrl.searchParams.get("digest") !== "false";
    const result = await runMonitoringDigest({ sendDigest });
    return NextResponse.json({ ok: true, ...result }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[monitoring] Digest failed:", error);
    return NextResponse.json({ ok: false, error: "Digest failed" }, { status: 500 });
  }
}
