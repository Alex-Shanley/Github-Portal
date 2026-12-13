"use client";

import { useTransition } from "react";
import { refreshGitHub } from "@/app/actions/data";

export function RefreshButton() {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(() => refreshGitHub())}
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-md border border-line bg-card px-3 py-1.5 text-sm text-ink-2 shadow-xs transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:opacity-60"
      title="GitHub data is cached for 10 minutes"
    >
      <svg
        viewBox="0 0 24 24"
        className={`size-4 ${pending ? "animate-spin" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" />
      </svg>
      {pending ? "Refreshing" : "Refresh from GitHub"}
    </button>
  );
}
