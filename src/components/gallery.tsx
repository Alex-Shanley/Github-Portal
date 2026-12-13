"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatBytes } from "@/lib/format";

type Asset = { path: string; size: number };

export function Gallery({
  repo,
  assets,
  htmlUrl,
  branch,
}: {
  repo: string;
  assets: Asset[];
  htmlUrl: string;
  branch: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? assets : assets.slice(0, 12);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const src = (a: Asset) => `/api/asset/${encodeURIComponent(repo)}/${a.path.split("/").map(encodeURIComponent).join("/")}`;

  const open = (i: number) => {
    setIndex(i);
    dialogRef.current?.showModal();
  };
  const step = useCallback(
    (d: number) => setIndex((i) => (i === null ? i : (i + d + assets.length) % assets.length)),
    [assets.length],
  );

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    el.addEventListener("keydown", onKey);
    return () => el.removeEventListener("keydown", onKey);
  }, [step]);

  const current = index !== null ? assets[index] : null;

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
        {visible.map((a, i) => (
          <li key={a.path}>
            <button
              onClick={() => open(i)}
              className="group block w-full overflow-hidden rounded-lg border border-line bg-card text-left transition-[border-color,box-shadow] hover:border-line-2 hover:shadow-[0_2px_10px_-4px_rgb(0_0_0/0.15)]"
            >
              <div className="checker aspect-[4/3] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${src(a)}?w=480`}
                  alt=""
                  width={480}
                  height={360}
                  loading="lazy"
                  className="size-full object-contain"
                />
              </div>
              <p className="truncate border-t border-line px-2.5 py-1.5 font-mono text-[11px] text-muted" title={a.path}>
                {a.path.split("/").pop()}
              </p>
            </button>
          </li>
        ))}
      </ul>
      {assets.length > 12 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-3 rounded-md border border-line bg-card px-3 py-1.5 text-sm text-ink-2 transition-colors hover:border-ink hover:bg-ink hover:text-white"
        >
          {showAll ? "Show fewer" : `Show all ${assets.length} images`}
        </button>
      )}

      <dialog
        ref={dialogRef}
        onClose={() => setIndex(null)}
        onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
        className="m-auto max-h-[92vh] w-[min(1100px,94vw)] overflow-hidden rounded-xl bg-side p-0 text-side-text backdrop:bg-black/70"
      >
        {current && (
          <div className="flex max-h-[92vh] flex-col">
            <div className="flex items-center gap-3 border-b border-side-line px-4 py-2.5 text-sm">
              <span className="truncate font-mono text-xs">{current.path}</span>
              <span className="shrink-0 text-xs text-side-muted tabular-nums">
                {formatBytes(current.size)} · {index! + 1} of {assets.length}
              </span>
              <div className="ml-auto flex shrink-0 items-center gap-1">
                <a
                  href={src(current)}
                  download={current.path.split("/").pop()}
                  className="rounded-md px-2 py-1 text-xs hover:bg-side-2 hover:text-white"
                >
                  Download
                </a>
                <a
                  href={`${htmlUrl}/blob/${branch}/${current.path}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md px-2 py-1 text-xs hover:bg-side-2 hover:text-white"
                >
                  On GitHub
                </a>
                <button
                  onClick={() => dialogRef.current?.close()}
                  className="rounded-md p-1 hover:bg-side-2 hover:text-white"
                  aria-label="Close"
                >
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="relative grid min-h-0 flex-1 place-items-center p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${src(current)}?w=1800`} alt={current.path} className="max-h-[78vh] max-w-full object-contain" />
              {assets.length > 1 && (
                <>
                  <NavButton side="left" onClick={() => step(-1)} />
                  <NavButton side="right" onClick={() => step(1)} />
                </>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}

function NavButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={side === "left" ? "Previous image" : "Next image"}
      className={`absolute top-1/2 ${side === "left" ? "left-3" : "right-3"} -translate-y-1/2 rounded-full bg-side-2/90 p-2 text-white transition-colors hover:bg-side-line`}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d={side === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
      </svg>
    </button>
  );
}
