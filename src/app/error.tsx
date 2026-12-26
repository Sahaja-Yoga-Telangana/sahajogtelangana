"use client";

import { useEffect } from "react";
import { reportWebError } from "@/components/MonitoringInit";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportWebError({
      message: error?.message || "Page render error",
      stack: error?.stack,
      category: "ui",
    });
  }, [error]);

  return (
    <div className="mx-auto max-w-[560px] px-6 py-20 text-center">
      <p className="eyebrow mb-2">Something went wrong</p>
      <h1 className="font-display text-2xl text-[color:var(--ink)] mb-3">
        We couldn&apos;t load this page
      </h1>
      <p className="text-sm text-[color:var(--muted)] mb-6">
        The issue has been recorded so our team can look into it. Please try again.
      </p>
      <button onClick={() => reset()} className="btn btn-primary">
        Try again
      </button>
    </div>
  );
}
