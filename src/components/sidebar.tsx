"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import { STATUS_STYLES } from "@/lib/format";

export type SidebarProject = {
  name: string;
  description: string | null;
  language: string | null;
  topics: string[];
  private: boolean;
  status?: string;
  pinned: boolean;
  pushedAt: string | null;
};

export function Sidebar({ projects }: { projects: SidebarProject[] }) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      const typing = t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable;
      if ((e.key === "/" && !typing) || (e.key === "k" && (e.metaKey || e.ctrlKey))) {
        e.preventDefault();
        setOpen(true);
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the mobile drawer whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? projects.filter((p) =>
          [p.name, p.description ?? "", p.language ?? "", p.status ?? "", ...p.topics]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
      : projects;
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [projects, query]);

  const nav = [
    { href: "/", label: "Overview", icon: GridIcon },
    { href: "/prompts", label: "Prompt templates", icon: PromptIcon },
    { href: "/connect", label: "Connect Claude", icon: PlugIcon },
  ];

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 border-b border-side-line bg-side px-3 lg:hidden">
        <button
          onClick={() => setOpen(true)}
          className="rounded-md p-2 text-side-text transition-colors hover:bg-side-2 hover:text-white"
          aria-label="Open menu"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <span className="text-sm font-semibold text-white">Portal</span>
      </div>
      {open && (
        <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-side text-side-text transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
          <span className="grid size-7 place-items-center rounded-md bg-accent text-white">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="3" y="3" width="7" height="18" rx="1.5" />
              <rect x="13" y="3" width="8" height="8" rx="1.5" />
              <rect x="13" y="14" width="8" height="7" rx="1.5" />
            </svg>
          </span>
          <span className="text-sm font-semibold text-white">Portal</span>
        </div>

        <div className="px-3">
          <label className="relative block">
            <span className="sr-only">Search projects</span>
            <svg
              viewBox="0 0 24 24"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-side-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
              aria-label="Search projects"
              type="search"
              placeholder="Search projects"
              className="w-full rounded-md border border-side-line bg-side-2 py-1.5 pr-8 pl-8 text-sm text-white outline-none placeholder:text-side-muted focus:border-accent"
            />
            <kbd className="absolute top-1/2 right-2 -translate-y-1/2 rounded border border-side-line px-1 font-mono text-[10px] text-side-muted">
              /
            </kbd>
          </label>
        </div>

        <nav className="mt-4 space-y-0.5 px-3">
          {nav.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                  active ? "bg-side-2 text-white shadow-[inset_0_0_0_1px_var(--color-side-line)]" : "hover:bg-side-2 hover:text-white"
                }`}
              >
                <Icon />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-5 flex items-center justify-between px-5 pb-1.5">
          <span className="text-xs font-medium text-side-muted">Projects</span>
          <span className="font-mono text-xs text-side-muted">{filtered.length}</span>
        </div>
        <ul className="side-scroll min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
          {filtered.map((p) => {
            const href = `/projects/${encodeURIComponent(p.name)}`;
            const active = pathname === href;
            return (
              <li key={p.name}>
                <Link
                  href={href}
                  className={`group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                    active ? "bg-side-2 text-white shadow-[inset_0_0_0_1px_var(--color-side-line)]" : "hover:bg-side-2 hover:text-white"
                  }`}
                >
                  <span
                    className={`size-1.5 shrink-0 rounded-full ${p.status ? STATUS_STYLES[p.status] : "bg-side-line"}`}
                    title={p.status ?? "No status"}
                  />
                  <span className="truncate">{p.name}</span>
                  {p.pinned && <span className="ml-auto text-[10px] text-side-muted">Pinned</span>}
                </Link>
              </li>
            );
          })}
          {filtered.length === 0 && <li className="px-2.5 py-2 text-sm text-side-muted">No matches</li>}
        </ul>

        <form action={logout} className="border-t border-side-line px-3 py-3">
          <button className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-side-muted transition-colors hover:bg-side-2 hover:text-white">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3" />
            </svg>
            Sign out
          </button>
        </form>
      </aside>
    </>
  );
}

function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}
function PromptIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 5h16v11H8l-4 4z" />
      <path d="M8 9h8M8 12h5" />
    </svg>
  );
}
function PlugIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" />
    </svg>
  );
}
