"use client";

import { useState } from "react";

export function Preview({ homepage, screenshot, name }: { homepage: string | null; screenshot: string | null; name: string }) {
  const [mode, setMode] = useState<"live" | "image">(homepage ? "live" : "image");

  if (!homepage && !screenshot) {
    return (
      <div className="grid aspect-[16/9] place-items-center rounded-xl border border-dashed border-line-2 text-center text-sm text-muted">
        <p>
          No live site or screenshots yet.
          <br />
          Add a website URL in the repo&apos;s About settings on GitHub to see it here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-card">
      <div className="flex items-center gap-2 border-b border-line bg-paper px-3 py-2">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-line-2" />
          <span className="size-2.5 rounded-full bg-line-2" />
          <span className="size-2.5 rounded-full bg-line-2" />
        </span>
        <span className={`ml-2 truncate text-xs text-muted ${mode === "live" ? "font-mono" : ""}`}>
          {mode === "live" ? homepage : "Screenshot from the repo"}
        </span>
        {homepage && screenshot && (
          <div className="ml-auto flex rounded-md border border-line bg-card p-0.5 text-xs">
            {(["live", "image"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded px-2 py-0.5 ${mode === m ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
              >
                {m === "live" ? "Live" : "Screenshot"}
              </button>
            ))}
          </div>
        )}
      </div>
      {mode === "live" && homepage ? (
        <div className="relative aspect-[16/10] bg-paper">
          <p className="absolute inset-0 grid place-items-center px-6 text-center text-xs text-muted">
            Loading {homepage}… if nothing appears, the site doesn&apos;t allow embedding. Use “Open live site”.
          </p>
          <iframe
            src={homepage}
            title={`${name} live preview`}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="relative size-full bg-white"
          />
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`${screenshot}?w=1400`} width={1400} height={875} alt={`${name} screenshot`} className="max-h-[560px] w-full bg-paper object-contain" />
      )}
    </div>
  );
}
