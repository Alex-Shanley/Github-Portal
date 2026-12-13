import { requireAdmin } from "@/lib/auth";
import { getRepos } from "@/lib/github";
import { readStore } from "@/lib/store";
import { Sidebar, type SidebarProject } from "@/components/sidebar";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireAdmin();
  const [repos, store] = await Promise.all([getRepos(), readStore().catch(() => null)]);
  const projects: SidebarProject[] = repos.map((r) => ({
    name: r.name,
    description: r.description,
    language: r.language,
    topics: r.topics,
    private: r.private,
    status: store?.projects[r.name]?.status,
    pinned: store?.projects[r.name]?.pinned ?? false,
    pushedAt: r.pushedAt,
  }));
  return (
    <div className="flex min-h-screen">
      <a
        href="#content"
        className="sr-only z-50 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-80"
      >
        Skip to content
      </a>
      <Sidebar projects={projects} />
      <main id="content" className="min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}
