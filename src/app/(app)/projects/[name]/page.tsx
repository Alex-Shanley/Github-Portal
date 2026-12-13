import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findRepo } from "@/lib/config";
import { findLiveUrl, summarizeReadme, getCommits, getLanguages, getReadmeHtml, getReadmeMarkdown, getRepo, getTree, pickAssets } from "@/lib/github";
import { detectStack } from "@/lib/stack";
import { readStore } from "@/lib/store";
import { formatDate, timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";
import { CopyButton } from "@/components/copy-button";
import { Gallery } from "@/components/gallery";
import { ProjectNotes } from "@/components/project-notes";
import { Preview } from "@/components/preview";
import { ReadmeBox } from "@/components/readme-box";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/projects/[name]">): Promise<Metadata> {
  const { name } = await params;
  return { title: findRepo(decodeURIComponent(name)) ?? "Project" };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[name]">) {
  const { name: raw } = await params;
  const name = findRepo(decodeURIComponent(raw));
  if (!name) notFound();

  const fetched = await getRepo(name);
  const md = await getReadmeMarkdown(name).catch(() => null);
  const repo = { ...fetched, homepage: fetched.homepage || findLiveUrl(md) };
  const [readme, commits, languages, tree, store] = await Promise.all([
    getReadmeHtml(repo).catch(() => null),
    getCommits(name).catch(() => []),
    getLanguages(name).catch(() => []),
    getTree(repo).catch(() => []),
    readStore().catch(() => null),
  ]);
  const stack = await detectStack(name, tree).catch(() => ({ frameworks: [], manifests: [], dependencies: [] }));
  const assets = pickAssets(tree);
  const meta = store?.projects[name] ?? {};
  const screenshot = assets.find((a) => /screen|preview|hero|mockup|demo|banner|cover/i.test(a.path)) ?? assets[0];

  const links = [
    { label: "GitHub", href: repo.htmlUrl },
    repo.homepage && { label: "Live site", href: repo.homepage },
    { label: "Commits", href: `${repo.htmlUrl}/commits` },
    { label: "Issues", href: `${repo.htmlUrl}/issues` },
    { label: "Pull requests", href: `${repo.htmlUrl}/pulls` },
    { label: "Download ZIP", href: `${repo.htmlUrl}/archive/refs/heads/${repo.defaultBranch}.zip` },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <div>
      <PageHeader
        title={repo.name}
        badges={
          <>
            {repo.private && (
              <span className="rounded border border-line px-1.5 py-0.5 text-xs text-muted">Private</span>
            )}
            {repo.archived && (
              <span className="rounded border border-line px-1.5 py-0.5 text-xs text-muted">Archived</span>
            )}
          </>
        }
        subtitle={
          <>
            <p className="max-w-2xl text-[15px] text-ink-2">{repo.description || summarizeReadme(md) || "No description or README yet."}</p>
            <p className="mt-2 text-xs">
              {repo.pushedAt
                ? `Updated ${timeAgo(repo.pushedAt)} · created ${formatDate(repo.createdAt)}${repo.language ? ` · ${repo.language}` : ""}`
                : "Not synced from GitHub yet"}
            </p>
          </>
        }
        actions={
          <>
            <CopyButton text={`git clone ${repo.htmlUrl}.git`} label="Copy clone command" />
            {repo.homepage && (
              <a
                href={repo.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-teal-800"
              >
                Open live site
              </a>
            )}
            <RefreshButton />
          </>
        }
      />

      <div className="grid gap-8 px-6 py-8 lg:px-10 xl:grid-cols-[minmax(0,1fr)_340px]">
        {repo.error ? (
          <div className="min-w-0">
            <div className="rounded-xl border border-line bg-card p-6">
              <h2 className="font-medium text-ink">GitHub didn&apos;t share this repository</h2>
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">
                {repo.error.includes(" 404 ")
                  ? "It may have been renamed or deleted, or the token can't see it."
                  : "The token doesn't have access to it yet."}{" "}
                Open your fine-grained token on GitHub, add {repo.name} under repository access, then press Refresh from
                GitHub. Your status and notes still work in the meantime.
              </p>
              <a
                href="https://github.com/settings/personal-access-tokens"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-block rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-black"
              >
                Open token settings
              </a>
            </div>
          </div>
        ) : (
        <div className="min-w-0 space-y-8">
          <Section title="Preview">
            <Preview
              homepage={repo.homepage}
              screenshot={screenshot ? `/api/asset/${encodeURIComponent(name)}/${screenshot.path}` : null}
              name={repo.name}
            />
          </Section>

          <Section title="Assets" aside={assets.length ? `${assets.length} images` : undefined}>
            {assets.length ? (
              <Gallery repo={name} assets={assets} htmlUrl={repo.htmlUrl} branch={repo.defaultBranch} />
            ) : (
              <Empty>No images found in this repository.</Empty>
            )}
          </Section>
          <Section title="README">
            {readme ? (
              <ReadmeBox html={readme} />
            ) : (
              <Empty>This repository has no README yet.</Empty>
            )}
          </Section>

        </div>
        )}

        <aside className="space-y-8">
          <Section title="Status and notes">
            <ProjectNotes
              repo={name}
              initial={{ status: meta.status ?? "", notes: meta.notes ?? "", pinned: meta.pinned ?? false }}
              updatedAt={meta.updatedAt}
            />
          </Section>

          {!repo.error && (
          <Section title="Tech stack">
            <div className="rounded-xl border border-line bg-card p-4">
              {languages.length > 0 && (
                <>
                  <div className="flex h-2 overflow-hidden rounded-full bg-paper">
                    {languages.map((l, i) => (
                      <span
                        key={l.name}
                        style={{ width: `${l.percent}%`, opacity: 1 - i * 0.14 }}
                        className="bg-accent"
                        title={`${l.name} ${l.percent}%`}
                      />
                    ))}
                  </div>
                  <ul className="mt-3 space-y-1 text-sm">
                    {languages.slice(0, 6).map((l) => (
                      <li key={l.name} className="flex justify-between text-ink-2">
                        <span>{l.name}</span>
                        <span className="font-mono text-xs text-muted">{l.percent}%</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {stack.frameworks.length > 0 && (
                <div className={`flex flex-wrap gap-1.5 ${languages.length ? "mt-4 border-t border-line pt-4" : ""}`}>
                  {stack.frameworks.map((f) => (
                    <span key={f} className="rounded-md border border-line bg-paper px-2 py-0.5 text-xs text-ink-2">
                      {f}
                    </span>
                  ))}
                </div>
              )}
              {repo.topics.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1 border-t border-line pt-4">
                  {repo.topics.map((t) => (
                    <span key={t} className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              {!languages.length && !stack.frameworks.length && <p className="text-sm text-muted">Nothing detected.</p>}
            </div>
          </Section>

          )}

          {!repo.error && (
          <Section title="Recent commits">
            {commits.length ? (
              <ol className="divide-y divide-line rounded-xl border border-line bg-card">
                {commits.map((c) => (
                  <li key={c.sha}>
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="block px-4 py-3 transition-colors hover:bg-paper">
                      <p className="line-clamp-2 text-sm text-ink">{c.message.split("\n")[0]}</p>
                      <p className="mt-1 text-xs text-muted">
                        <span className="font-mono">{c.sha.slice(0, 7)}</span> · {c.author} · {timeAgo(c.date)}
                      </p>
                    </a>
                  </li>
                ))}
              </ol>
            ) : (
              <Empty>No commits yet.</Empty>
            )}
          </Section>

          )}

          <Section title="Links">
            <ul className="divide-y divide-line rounded-xl border border-line bg-card text-sm">
              {links.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-4 py-2.5 text-ink-2 transition-colors hover:bg-paper hover:text-accent"
                  >
                    {l.label}
                    <svg viewBox="0 0 24 24" className="size-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M7 17 17 7M8 7h9v9" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </Section>
        </aside>
      </div>
    </div>
  );
}

function Section({ title, aside, children }: { title: string; aside?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {aside && <span className="text-xs text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line-2 px-4 py-8 text-center text-sm text-muted">{children}</div>
  );
}
