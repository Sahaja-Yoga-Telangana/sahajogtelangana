import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import Env from "@/config/env";
import { requireAdminSession } from "@/lib/auth";
import { sendDueDailyReminders } from "@/lib/pushNotifications";

export const dynamic = "force-dynamic";

async function handle(request: NextRequest) {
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
    await connect();
    const result = await sendDueDailyReminders();
    return NextResponse.json(
      { ok: true, ...result },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[cron] Daily meditation reminders failed:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to dispatch daily reminders" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
