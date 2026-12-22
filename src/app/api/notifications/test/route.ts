import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import {
  resolveAuthenticatedUser,
  sendPushToUserDetailed,
} from "@/lib/pushNotifications";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  await connect();

  const user = await resolveAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const report = await sendPushToUserDetailed({
    userId: user.id,
    type: "system",
    title: "Push Notifications Active",
    body: "You will receive Sahaja Yoga collective updates here. Jai Shri Mataji!",
    data: { screen: "notifications" },
    ignorePreferences: true,
  });

  if (report.skippedReason === "no_push_token") {
    return NextResponse.json(
      {
        status: 200,
        delivered: false,
        report,
        message:
          "Saved to your in-app inbox, but this device has not registered an Expo push token yet (requires a mobile development or store build with notifications allowed).",
      },
      { status: 200 }
    );
  }

  if (report.delivered > 0) {
    return NextResponse.json(
      {
        status: 200,
        delivered: true,
        report,
        message: `Test push sent to ${report.delivered} registered device(s).`,
      },
      { status: 200 }
    );
  }

  return NextResponse.json(
    {
      status: 200,
      delivered: false,
      report,
      message: report.errors[0]
        ? `Saved in-app, but Expo Push returned: ${report.errors[0]}`
        : "Saved in-app, but push delivery did not succeed.",
    },
    { status: 200 }
  );
}
