import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { sendAdminNotification } from "@/config/mail";
import { DeletionRequest } from "@/models/DeletionRequest";

export const dynamic = "force-dynamic";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const requestType = body.requestType === "data" ? "data" : "account";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const contact = typeof body.contact === "string" ? body.contact.trim() : "";
    const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 1000) : "";
    const dataCategories = Array.isArray(body.dataCategories)
      ? body.dataCategories
          .filter((item: unknown): item is string => typeof item === "string" && item.trim().length > 0)
          .slice(0, 12)
      : [];

    if (name.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Please enter your full name (at least 2 characters)." },
        { status: 400 }
      );
    }

    if (contact.length < 5) {
      return NextResponse.json(
        { ok: false, error: "Please enter your registered email address or phone number." },
        { status: 400 }
      );
    }

    if (requestType === "data" && dataCategories.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Please select at least one data category to delete." },
        { status: 400 }
      );
    }

    await connect();
    const ticketId = `DEL-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    await DeletionRequest.create({
      ticketId,
      requestType,
      appName: "Sadhak",
      packageName: "org.sahajayoga.telangana",
      name,
      contact,
      dataCategories:
        requestType === "account" && dataCategories.length === 0
          ? ["Full Account & Associated Data"]
          : dataCategories,
      reason,
      status: "pending",
    });

    const scopeLabel =
      requestType === "account"
        ? "Full Account & Data Deletion (Sadhak)"
        : "Partial Data Deletion Only (Keep Account)";
    const categoriesSummary =
      dataCategories.length > 0 ? dataCategories.map(escapeHtml).join(", ") : "Full Account & Associated Data";

    const html = `
      <h2>${escapeHtml(scopeLabel)}</h2>
      <p>A new deletion request was submitted for the <strong>Sadhak</strong> mobile app (Pranav Vallabhaneni / Sahaja Yoga Telangana Trust).</p>
      <table style="border-collapse:collapse;">
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Ticket ID</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${escapeHtml(ticketId)}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Request Type</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${escapeHtml(scopeLabel)}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Name</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${escapeHtml(name)}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Contact</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${escapeHtml(contact)}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Data Scope</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${categoriesSummary}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Reason</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${escapeHtml(reason || "Not provided")}</td></tr>
      </table>
    `;

    await sendAdminNotification(`[Sadhak] Deletion Request ${ticketId}`, html);

    return NextResponse.json(
      {
        ok: true,
        ticketId,
        requestType,
        message: "Your deletion request has been recorded and will be processed within 48 hours.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to record deletion request:", error);
    return NextResponse.json(
      { ok: false, error: "Unable to submit your request right now. Please email sahajogtelangana@gmail.com." },
      { status: 500 }
    );
  }
}
