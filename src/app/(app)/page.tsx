import Link from "next/link";
import { getProjectCards } from "@/lib/github";
import { readStore } from "@/lib/store";
import { formatDate, STATUS_STYLES, timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/page-header";
import { RefreshButton } from "@/components/refresh-button";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const [repos, store] = await Promise.all([getProjectCards(), readStore().catch(() => null)]);
  const errors = repos.filter((r) => r.error);
  const sorted = [...repos].sort((a, b) => {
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
        {errors.length > 0 && (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {errors.length === repos.length
              ? "Couldn't reach GitHub. Check that GITHUB_TOKEN is set in Vercel and hasn't expired."
              : `${errors.length} ${errors.length === 1 ? "repository" : "repositories"} couldn't load (${errors
                  .map((e) => e.name)
                  .join(", ")}). Check the token has access to ${errors.length === 1 ? "it" : "them"}.`}
          </div>
        )}
        <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
          {sorted.map((r) => {
            const meta = store?.projects[r.name];
            return (
              <li key={r.name}>
                <Link href={`/projects/${encodeURIComponent(r.name)}`} className="group block">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-line bg-card transition-[border-color,box-shadow] duration-200 group-hover:border-line-2 group-hover:shadow-[0_6px_20px_-10px_rgb(23_24_28/0.35)]">
                    {r.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={r.thumbnail}
                        alt=""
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
                      {r.pushedAt ? timeAgo(r.pushedAt) : r.error ? "Couldn't load" : ""}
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
      </div>
    </div>
  );
}

function Placeholder({ name, language }: { name: string; language: string | null }) {
  const initials = name
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+|(?=[A-Z][a-z])/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div className="grid size-full place-items-center bg-[linear-gradient(135deg,#efede7,#e4e1d8)]">
      <div className="text-center">
        <span className="block text-4xl font-semibold tracking-tight text-ink/25">{initials}</span>
        {language && <span className="mt-1 block text-xs text-muted">{language}</span>}
      </div>
    </div>
  );
}
