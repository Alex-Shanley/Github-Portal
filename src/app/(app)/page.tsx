import type { Metadata } from "next";
import Link from "next/link";
import { getProjectCards } from "@/lib/github";
import { readStore } from "@/lib/store";
import { formatDate, STATUS_STYLES, timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Projects" };

export default async function Overview() {
  const [repos, store] = await Promise.all([getProjectCards(), readStore().catch(() => null)]);
  const errors = repos.filter((r) => r.error);
  const sorted = [...repos.filter((r) => !r.error)].sort((a, b) => {
    const pa = store?.projects[a.name]?.pinned ? 1 : 0;
    const pb = store?.projects[b.name]?.pinned ? 1 : 0;
    if (pa !== pb) return pb - pa;
    return (b.pushedAt ?? "").localeCompare(a.pushedAt ?? "");
  });
  const live = repos.filter((r) => r.homepage).length;
  const latest = sorted.find((r) => r.pushedAt);

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle={`${repos.length} repositories · ${live} with a live site · last push ${timeAgo(latest?.pushedAt)}`}
        actions={<RefreshButton />}
      />
      <div className="px-6 py-8 lg:px-10">
        <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((r) => {
            const meta = store?.projects[r.name];
            return (
              <li key={r.name}>
                <Link href={`/projects/${encodeURIComponent(r.name)}`} className="group block">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-line bg-line/50 transition-[border-color,box-shadow] duration-200 group-hover:border-line-2 group-hover:shadow-[0_6px_20px_-10px_rgb(23_24_28/0.35)]">
                    {r.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`${r.thumbnail}?w=720`}
                        alt=""
                        width={720}
                        height={450}
                        loading="lazy"
                        className="size-full object-cover object-top"
                      />
                    ) : (
                      <Placeholder name={r.name} language={r.language} />
                    )}
                    {meta?.pinned && (
                      <span className="absolute top-2.5 left-2.5 rounded bg-ink/85 px-1.5 py-0.5 text-[11px] font-medium text-white">
                        Pinned
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span
                      className={`size-2 shrink-0 rounded-full ${meta?.status ? STATUS_STYLES[meta.status] : "bg-line-2"}`}
                      title={meta?.status ?? "No status set"}
                    />
                    <h2 className="truncate font-medium text-ink group-hover:text-accent">{r.name}</h2>
                    <span className="ml-auto shrink-0 text-xs text-muted" title={formatDate(r.pushedAt)}>
                      {r.pushedAt ? timeAgo(r.pushedAt) : ""}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">
                    {r.summary ?? "No description or README yet."}
                  </p>
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-2">
                    {r.language && <span>{r.language}</span>}
                    {r.homepage && <span className="text-accent">Live site</span>}
                    {r.imageCount > 0 && <span className="text-muted">{r.imageCount} images</span>}
                    {r.private && <span className="text-muted">Private</span>}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>

        {errors.length > 0 && (
          <section className="mt-12 max-w-3xl">
            <h2 className="text-sm font-semibold text-ink">Waiting for access</h2>
            <p className="mt-1 text-sm text-muted">
              {errors.length === repos.length
                ? "GitHub didn't answer for any project. Check that GITHUB_TOKEN is set in Vercel and hasn't expired."
                : "GitHub refused these. Add them to the token's repository access, then refresh."}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {errors.map((e) => (
                <li key={e.name}>
                  <Link
                    href={`/projects/${encodeURIComponent(e.name)}`}
                    className="inline-flex items-center gap-2 rounded-md border border-line bg-card px-3 py-1.5 text-sm text-ink-2 transition-colors hover:border-ink hover:bg-ink hover:text-white"
                  >
                    <span className="size-1.5 rounded-full bg-amber-500" />
                    {e.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

function Placeholder({ name, language }: { name: string; language: string | null }) {
  return (
    <div className="flex size-full flex-col justify-between bg-side p-5">
      <span className="font-mono text-xs text-side-muted">{language ?? "No screenshots yet"}</span>
      <span className="text-3xl leading-tight font-semibold tracking-tight break-words text-white/90">
        {name.replace(/[-_]+/g, " ").trim()}
      </span>
    </div>
  );
}
