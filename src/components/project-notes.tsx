"use client";

import { useState, useTransition } from "react";
import { saveProjectMeta } from "@/app/actions/data";
import { STATUSES } from "@/lib/config";
import { STATUS_STYLES, timeAgo } from "@/lib/format";

export function ProjectNotes({
  repo,
  initial,
  updatedAt,
}: {
  repo: string;
  initial: { status: string; notes: string; pinned: boolean };
  updatedAt?: string;
}) {
  const [status, setStatus] = useState(initial.status);
  const [notes, setNotes] = useState(initial.notes);
  const [pinned, setPinned] = useState(initial.pinned);
  const [saved, setSaved] = useState(initial);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = status !== saved.status || notes !== saved.notes || pinned !== saved.pinned;

  function save() {
    start(async () => {
      const res = await saveProjectMeta(repo, { status, notes, pinned });
      if (res.ok) {
        setSaved({ status, notes, pinned });
        setMessage({ kind: "ok", text: "Saved" });
        setTimeout(() => setMessage(null), 2000);
      } else setMessage({ kind: "error", text: res.error ?? "Couldn't save" });
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-line bg-card p-4">
      <div>
        <span className="mb-1.5 block text-xs font-medium text-muted">Status</span>
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(status === s ? "" : s)}
              aria-pressed={status === s}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors ${
                status === s ? "border-ink bg-ink text-white" : "border-line text-ink-2 hover:border-line-2"
              }`}
            >
              <span className={`size-1.5 rounded-full ${STATUS_STYLES[s]}`} />
              {s}
            </button>
          ))}
        </div>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-muted">Notes</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={5}
          placeholder="Where you left off, ideas, credentials location, who it's for…"
          className="w-full resize-y rounded-md border border-line bg-paper/50 px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/80 focus:border-accent focus:bg-card"
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-ink-2">
        <input
          type="checkbox"
          checked={pinned}
          onChange={(e) => setPinned(e.target.checked)}
          className="size-4 rounded accent-[var(--color-accent)]"
        />
        Pin to the top of the list
      </label>
      <div className="flex items-center gap-3 pt-1">
        <button
          onClick={save}
          disabled={!dirty || pending}
          className="rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {message ? (
          <span role="status" className={`text-xs ${message.kind === "ok" ? "text-accent" : "text-red-700"}`}>
            {message.text}
          </span>
        ) : (
          updatedAt && <span className="text-xs text-muted">Last saved {timeAgo(updatedAt)}</span>
        )}
      </div>
    </div>
  );
}
