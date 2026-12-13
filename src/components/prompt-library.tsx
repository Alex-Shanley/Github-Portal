"use client";

import { useMemo, useState, useTransition } from "react";
import { deletePrompt, savePrompt } from "@/app/actions/data";
import type { Prompt } from "@/lib/store";
import { CopyButton } from "./copy-button";
import { timeAgo } from "@/lib/format";

export type PromptProject = {
  repo: string;
  description: string;
  stack: string;
  homepage: string;
  github_url: string;
};

const VARS = ["repo", "description", "stack", "homepage", "github_url"] as const;

function fill(body: string, p: PromptProject | undefined) {
  if (!p) return body;
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k: string) => {
    const v = (p as Record<string, string>)[k];
    return v === undefined ? m : v || `(no ${k.replace("_", " ")})`;
  });
}

type Draft = { id?: string; title: string; body: string; tags: string };

export function PromptLibrary({ initialPrompts, projects }: { initialPrompts: Prompt[]; projects: PromptProject[] }) {
  const [prompts, setPrompts] = useState(initialPrompts);
  const [selectedId, setSelectedId] = useState<string | null>(initialPrompts[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const [projectName, setProjectName] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const project = projects.find((p) => p.repo === projectName);
  const selected = prompts.find((p) => p.id === selectedId) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return prompts;
    return prompts.filter((p) => [p.title, p.body, ...p.tags].join(" ").toLowerCase().includes(q));
  }, [prompts, query]);

  function startNew() {
    setError(null);
    setDraft({ title: "", body: "", tags: "" });
  }
  function startEdit(p: Prompt) {
    setError(null);
    setDraft({ id: p.id, title: p.title, body: p.body, tags: p.tags.join(", ") });
  }
  function insertVar(v: string) {
    if (!draft) return;
    const ta = document.getElementById("prompt-body") as HTMLTextAreaElement | null;
    const token = `{{${v}}}`;
    if (!ta) return setDraft({ ...draft, body: draft.body + token });
    const { selectionStart: s, selectionEnd: e } = ta;
    const body = draft.body.slice(0, s) + token + draft.body.slice(e);
    setDraft({ ...draft, body });
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(s + token.length, s + token.length);
    });
  }

  function save() {
    if (!draft) return;
    const tags = draft.tags.split(",").map((t) => t.trim()).filter(Boolean);
    start(async () => {
      const res = await savePrompt({ id: draft.id, title: draft.title, body: draft.body, tags });
      if (!res.ok || !res.id) return setError(res.error ?? "Couldn't save");
      const now = new Date().toISOString();
      const saved: Prompt = { id: res.id, title: draft.title.trim(), body: draft.body, tags: tags.map((t) => t.toLowerCase()), updatedAt: now };
      setPrompts((ps) => (draft.id ? ps.map((p) => (p.id === draft.id ? saved : p)) : [saved, ...ps]));
      setSelectedId(res.id);
      setDraft(null);
    });
  }

  function remove(p: Prompt) {
    if (!window.confirm(`Delete “${p.title}”?`)) return;
    start(async () => {
      const res = await deletePrompt(p.id);
      if (!res.ok) return setError(res.error ?? "Couldn't delete");
      const rest = prompts.filter((x) => x.id !== p.id);
      setPrompts(rest);
      setSelectedId(rest[0]?.id ?? null);
    });
  }

  return (
    <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[320px_minmax(0,1fr)]">
      {/* List */}
      <div className="flex flex-col border-b border-line lg:min-h-0 lg:border-r lg:border-b-0">
        <div className="flex gap-2 p-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search prompts"
            className="min-w-0 flex-1 rounded-md border border-line bg-card px-3 py-1.5 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
          <button
            onClick={startNew}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-black"
          >
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New
          </button>
        </div>
        <ul className="max-h-72 space-y-1 overflow-y-auto px-3 pb-4 lg:max-h-none lg:min-h-0 lg:flex-1">
          {filtered.map((p) => {
            const active = p.id === selectedId && !draft;
            return (
              <li key={p.id}>
                <button
                  onClick={() => {
                    setDraft(null);
                    setSelectedId(p.id);
                  }}
                  className={`w-full rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    active ? "border-ink/25 bg-card shadow-[0_1px_3px_rgb(0_0_0/0.06)] hover:border-ink/50" : "border-transparent hover:border-line hover:bg-card"
                  }`}
                >
                  <p className="truncate text-sm font-medium text-ink">{p.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">{p.body.replace(/\s+/g, " ")}</p>
                  {p.tags.length > 0 && (
                    <p className="mt-1.5 flex flex-wrap gap-1">
                      {p.tags.map((t) => (
                        <span key={t} className="rounded bg-line/70 px-1.5 text-[11px] text-ink-2">
                          {t}
                        </span>
                      ))}
                    </p>
                  )}
                </button>
              </li>
            );
          })}
          {filtered.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-muted">
              {prompts.length ? "No prompts match." : "No prompts yet. Make your first with New."}
            </li>
          )}
        </ul>
      </div>

      {/* Detail / editor */}
      <div className="lg:min-h-0 lg:overflow-y-auto">
        {draft ? (
          <div className="mx-auto max-w-3xl space-y-4 p-6 lg:p-8">
            <h2 className="text-lg font-semibold text-ink">{draft.id ? "Edit prompt" : "New prompt"}</h2>
            <Field label="Title">
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                autoFocus
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </Field>
            <Field label="Prompt">
              <div className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                Insert:
                {VARS.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => insertVar(v)}
                    className="rounded border border-line bg-card px-1.5 py-0.5 font-mono text-[11px] text-ink-2 hover:border-accent hover:text-accent"
                  >
                    {`{{${v}}}`}
                  </button>
                ))}
              </div>
              <textarea
                id="prompt-body"
                value={draft.body}
                onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                rows={16}
                className="w-full resize-y rounded-md border border-line bg-card px-3 py-2.5 font-mono text-[13px] leading-relaxed outline-none focus:border-accent"
              />
            </Field>
            <Field label="Tags, separated by commas">
              <input
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
                placeholder="dev, writing"
                className="w-full rounded-md border border-line bg-card px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </Field>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex gap-2">
              <button
                onClick={save}
                disabled={pending}
                className="rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-50"
              >
                {pending ? "Saving…" : "Save prompt"}
              </button>
              <button
                onClick={() => setDraft(null)}
                className="rounded-md border border-line bg-card px-3 py-1.5 text-sm text-ink-2 transition-colors hover:border-ink hover:bg-ink hover:text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : selected ? (
          <div className="mx-auto max-w-3xl p-6 lg:p-8">
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold text-ink">{selected.title}</h2>
                <p className="mt-0.5 text-xs text-muted">Edited {timeAgo(selected.updatedAt)}</p>
              </div>
              <button
                onClick={() => startEdit(selected)}
                className="rounded-md border border-line bg-card px-3 py-1.5 text-sm text-ink-2 hover:border-ink hover:bg-ink hover:text-white"
              >
                Edit
              </button>
              <button
                onClick={() => remove(selected)}
                disabled={pending}
                className="rounded-md border border-line bg-card px-3 py-1.5 text-sm text-red-700 transition-colors hover:border-red-700 hover:bg-red-700 hover:text-white"
              >
                Delete
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-card p-3">
              <label htmlFor="fill-project" className="text-sm text-ink-2">
                Fill in for
              </label>
              <select
                id="fill-project"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full min-w-0 rounded-md border border-line bg-paper px-2 py-1.5 text-sm outline-none focus:border-accent sm:w-auto sm:flex-none"
              >
                <option value="">No project (keep placeholders)</option>
                {projects.map((p) => (
                  <option key={p.repo} value={p.repo}>
                    {p.repo}
                  </option>
                ))}
              </select>
              <CopyButton
                text={() => fill(selected.body, project)}
                label="Copy prompt"
                variant="primary"
                className="w-full justify-center sm:ml-auto sm:w-auto"
              />
            </div>

            <pre className="mt-4 rounded-lg border border-line bg-card p-5 font-sans text-[14.5px] leading-relaxed whitespace-pre-wrap text-ink-2">
              <Highlighted text={fill(selected.body, project)} />
            </pre>
            {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
          </div>
        ) : (
          <div className="grid h-full place-items-center p-8 text-center text-sm text-muted">
            Choose a prompt on the left, or make a new one.
          </div>
        )}
      </div>
    </div>
  );
}

function Highlighted({ text }: { text: string }) {
  const parts = text.split(/(\{\{\s*\w+\s*\}\})/g);
  return (
    <>
      {parts.map((p, i) =>
        /^\{\{/.test(p) ? (
          <mark key={i} className="rounded bg-accent-soft px-0.5 text-accent">
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
    </div>
  );
}
