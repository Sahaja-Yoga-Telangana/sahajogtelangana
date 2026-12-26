"use client";

import { useEffect } from "react";

const seen = new Map<string, number>();
const DEDUPE_MS = 60 * 1000;
let windowCount = 0;
let windowResetAt = Date.now() + 60 * 1000;

export function reportWebError(payload: {
  message: string;
  stack?: string;
  route?: string;
  category?: "ui" | "network" | "api" | "other";
  statusCode?: number;
}) {
  if (typeof window === "undefined") return;
  const now = Date.now();
  if (now > windowResetAt) {
    windowCount = 0;
    windowResetAt = now + 60 * 1000;
  }
  if (windowCount >= 15) return;

  const route = payload.route || window.location.pathname || "/";
  const key = `${payload.category || "ui"}|${route}|${payload.message.slice(0, 120)}`;
  const last = seen.get(key) || 0;
  if (now - last < DEDUPE_MS) return;
  seen.set(key, now);
  windowCount += 1;

  try {
    const body = JSON.stringify({
      source: "web",
      category: payload.category || "ui",
      message: payload.message,
      stack: payload.stack,
      route,
      statusCode: payload.statusCode,
      platform: "web",
    });

    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/telemetry/error", blob);
    } else {
      fetch("/api/telemetry/error", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Never break the UI while reporting an error
  }
}

export default function MonitoringInit() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      reportWebError({
        message: event.message || event.error?.message || "Uncaught browser error",
        stack: event.error?.stack,
        category: "ui",
      });
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      const reason: any = event.reason;
      const message =
        typeof reason === "string"
          ? reason
          : reason?.message || "Unhandled promise rejection";
      reportWebError({
        message,
        stack: reason?.stack,
        category: /fetch|network|timeout/i.test(message) ? "network" : "ui",
      });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
