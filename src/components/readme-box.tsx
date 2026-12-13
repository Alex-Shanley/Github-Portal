"use client";

import { useEffect, useRef, useState } from "react";

export function ReadmeBox({ html }: { html: string }) {
  const ref = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [long, setLong] = useState(true);
  useEffect(() => {
    if (ref.current) setLong(ref.current.scrollHeight > 760);
  }, [html]);
  const clipped = long && !expanded;
  return (
    <div className="relative rounded-xl border border-line bg-card">
      <article
        ref={ref}
        className={`readme p-6 ${clipped ? "max-h-[720px] overflow-hidden" : ""}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {long && (
        <div
          className={`flex justify-center px-6 pb-5 ${
            clipped ? "absolute inset-x-0 bottom-0 bg-gradient-to-t from-card from-40% to-transparent pt-24" : "pt-1"
          }`}
        >
          <button
            onClick={() => setExpanded(!expanded)}
            className="rounded-md border border-line bg-card px-3 py-1.5 text-sm text-ink-2 shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:border-ink hover:bg-ink hover:text-white"
          >
            {expanded ? "Collapse README" : "Show full README"}
          </button>
        </div>
      )}
    </div>
  );
}
