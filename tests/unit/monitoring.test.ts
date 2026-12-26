import { describe, expect, it } from "vitest";
import {
  classifyError,
  computeFingerprint,
  evaluateAlertThreshold,
  normalizeErrorMessage,
  normalizeRoute,
  parseSentryDsn,
  sanitizeText,
  shouldIgnoreClientError,
} from "@/lib/monitoringCore";

describe("monitoringCore", () => {
  it("normalizes dynamic IDs, emails, and admin subject names into one fingerprint", () => {
    const a = computeFingerprint(
      "api",
      "smtp",
      "/api/center-registration",
      'Failed to send admin notification "New Center Registration — Ravi K": Missing credentials for "PLAIN"'
    );
    const b = computeFingerprint(
      "api",
      "smtp",
      "/api/center-registration",
      'Failed to send admin notification "New Center Registration — Madhu TK": Missing credentials for "PLAIN"'
    );
    expect(a).toBe(b);
  });

  it("normalizes ObjectIds and numeric segments in routes", () => {
    expect(normalizeRoute("/api/events/507f1f77bcf86cd799439011/notify?foo=bar")).toBe(
      "/api/events/:id/notify"
    );
    expect(normalizeRoute("/api/payments/123456/proof")).toBe("/api/payments/:id/proof");
  });

  it("normalizes emails, phones, and ticket IDs in error messages", () => {
    const normalized = normalizeErrorMessage(
      "Failed for test@example.com phone 9876543210 ticket DEL-MXV36WQ9-861C"
    );
    expect(normalized).not.toContain("test@example.com");
    expect(normalized).not.toContain("9876543210");
    expect(normalized).not.toContain("MXV36WQ9");
  });

  it("redacts bearer tokens, secrets, emails, and phones", () => {
    const clean = sanitizeText(
      'Authorization: Bearer abc.def.ghi password="secret" email=a@b.com phone=9876543210'
    );
    expect(clean).not.toContain("abc.def.ghi");
    expect(clean).not.toContain("secret");
    expect(clean).not.toContain("a@b.com");
    expect(clean).not.toContain("9876543210");
  });

  it("classifies real production errors into the right severity tiers", () => {
    expect(
      classifyError({
        source: "api",
        route: "/centers/[slug]",
        message: "MongooseServerSelectionError: Could not connect to any servers",
      }).severity
    ).toBe("critical");

    expect(
      classifyError({
        source: "api",
        route: "/api/center-registration",
        message: 'Error: Missing credentials for "PLAIN"',
      }).severity
    ).toBe("critical");

    expect(
      classifyError({
        source: "api",
        route: "/api/yuva-profile",
        message: "MongoServerError: E11000 duplicate key error collection: test.yuvaprofiles",
        statusCode: 500,
      })
    ).toEqual({ severity: "high", category: "db" });

    expect(
      classifyError({
        source: "app",
        route: "ErrorBoundary",
        category: "ui",
        message: "Cannot read properties of undefined",
      }).severity
    ).toBe("medium");
  });

  it("fires critical alerts at >=3 hits in 15m and respects 2h cooldown", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    const hits2 = [
      new Date("2026-12-24T11:50:00Z"),
      new Date("2026-12-24T11:55:00Z"),
    ];
    expect(
      evaluateAlertThreshold({ severity: "critical", windowHits: hits2, userKeys: [], now }).fire
    ).toBe(false);

    const hits3 = [...hits2, new Date("2026-12-24T11:59:00Z")];
    expect(
      evaluateAlertThreshold({ severity: "critical", windowHits: hits3, userKeys: [], now }).fire
    ).toBe(true);

    // Within 2h cooldown with similar volume -> suppressed
    expect(
      evaluateAlertThreshold({
        severity: "critical",
        windowHits: hits3,
        userKeys: [],
        lastAlertedAt: new Date("2026-12-24T11:00:00Z"),
        lastAlertCount: 3,
        now,
      }).reason
    ).toBe("in_cooldown");

    // 5x spike overrides cooldown
    const spikeHits = Array.from({ length: 15 }, (_, i) => new Date(now.getTime() - i * 10_000));
    expect(
      evaluateAlertThreshold({
        severity: "critical",
        windowHits: spikeHits,
        userKeys: [],
        lastAlertedAt: new Date("2026-12-24T11:30:00Z"),
        lastAlertCount: 3,
        now,
      }).fire
    ).toBe(true);
  });

  it("fires high alerts on either >=10 hits in 1h or >=3 distinct users", () => {
    const now = new Date("2026-12-24T12:00:00Z");
    const hits10 = Array.from({ length: 10 }, (_, i) => new Date(now.getTime() - i * 60_000));
    expect(
      evaluateAlertThreshold({ severity: "high", windowHits: hits10, userKeys: ["u1"], now }).fire
    ).toBe(true);

    expect(
      evaluateAlertThreshold({
        severity: "high",
        windowHits: [now, now, now],
        userKeys: ["u1", "u2", "u3"],
        now,
      }).fire
    ).toBe(true);
  });

  it("ignores expected 4xx client errors and telemetry endpoint loops", () => {
    expect(shouldIgnoreClientError({ statusCode: 400, message: "Invalid input" })).toBe(true);
    expect(shouldIgnoreClientError({ statusCode: 401, message: "Unauthorized" })).toBe(true);
    expect(shouldIgnoreClientError({ statusCode: 500, route: "/api/telemetry/error" })).toBe(true);
    expect(shouldIgnoreClientError({ statusCode: 500, route: "/api/events", message: "Boom" })).toBe(
      false
    );
    expect(shouldIgnoreClientError({ statusCode: 429, route: "/api/ocr", message: "Rate limit" })).toBe(
      false
    );
  });

  it("parses valid Sentry DSNs and rejects invalid ones", () => {
    expect(parseSentryDsn("https://abc123@o123.ingest.sentry.io/456")).toEqual({
      envelopeUrl: "https://o123.ingest.sentry.io/api/456/envelope/",
      publicKey: "abc123",
    });
    expect(parseSentryDsn("")).toBeNull();
    expect(parseSentryDsn("not-a-dsn")).toBeNull();
  });
});
