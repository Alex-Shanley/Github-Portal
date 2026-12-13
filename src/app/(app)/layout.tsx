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
      <Sidebar projects={projects} />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
