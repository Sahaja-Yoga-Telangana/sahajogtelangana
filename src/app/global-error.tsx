"use client";

import { useEffect } from "react";
import { reportWebError } from "@/components/MonitoringInit";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportWebError({
      message: error?.message || "Root layout error",
      stack: error?.stack,
      route: "global-error",
      category: "ui",
    });
  }, [error]);

  return (
    <html>
      <body style={{ fontFamily: "sans-serif", padding: "48px 24px", textAlign: "center" }}>
        <h2>Something went wrong</h2>
        <p style={{ color: "#555", marginBottom: 20 }}>
          The error has been recorded for our team. Please try reloading.
        </p>
        <button
          onClick={() => reset()}
          style={{
            padding: "10px 20px",
            borderRadius: 8,
            border: "none",
            background: "#292420",
            color: "#fff",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
