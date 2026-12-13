import "server-only";
import { findRepo } from "./config";
import { findLiveUrl, getCommits, getLanguages, getProjectCards, getReadmeMarkdown, getRepo, getTree, pickAssets } from "./github";
import { detectStack } from "./stack";
import { readStore } from "./store";

/** Compact view of every project, for Claude. */
export async function exportOverview() {
  const [repos, store] = await Promise.all([getProjectCards(), readStore().catch(() => null)]);
  return {
    projects: repos.map((r) => ({
      name: r.name,
      description: r.summary,
      private: r.private,
      language: r.language,
      topics: r.topics,
      homepage: r.homepage,
      github_url: r.htmlUrl,
      last_push: r.pushedAt,
      status: store?.projects[r.name]?.status ?? null,
      notes: store?.projects[r.name]?.notes ?? null,
      pinned: store?.projects[r.name]?.pinned ?? false,
      ...(r.error ? { error: r.error } : {}),
    })),
    prompt_templates: (store?.prompts ?? []).map((p) => ({ id: p.id, title: p.title, tags: p.tags })),
  };
}

/** Everything known about one project, for Claude. */
export async function exportProject(nameInput: string, baseUrl: string) {
  const name = findRepo(nameInput);
  if (!name) return null;
  const repo = await getRepo(name);
  const [readme, commits, languages, tree, store] = await Promise.all([
    getReadmeMarkdown(name).catch(() => null),
    getCommits(name, 15).catch(() => []),
    getLanguages(name).catch(() => []),
    getTree(repo).catch(() => []),
    readStore().catch(() => null),
  ]);
  const stack = await detectStack(name, tree).catch(() => null);
  return {
    name: repo.name,
    description: repo.description,
    private: repo.private,
    github_url: repo.htmlUrl,
    homepage: repo.homepage || findLiveUrl(readme),
    default_branch: repo.defaultBranch,
    topics: repo.topics,
    created: repo.createdAt,
    last_push: repo.pushedAt,
    status: store?.projects[name]?.status ?? null,
    notes: store?.projects[name]?.notes ?? null,
    languages,
    tech_stack: stack?.frameworks ?? [],
    dependencies: stack?.dependencies ?? [],
    recent_commits: commits.map((c) => ({
      sha: c.sha.slice(0, 7),
      message: c.message.split("\n")[0],
      author: c.author,
      date: c.date,
    })),
    files: tree.filter((t) => t.type === "blob").length,
    top_level: [...new Set(tree.map((t) => t.path.split("/")[0]))].slice(0, 60),
    image_assets: pickAssets(tree, 40).map((a) => ({
      path: a.path,
      github_url: `${repo.htmlUrl}/blob/${repo.defaultBranch}/${a.path}`,
      portal_url: `${baseUrl}/api/asset/${encodeURIComponent(name)}/${a.path}`,
    })),
    readme,
  };
}

export async function exportPrompts() {
  const store = await readStore();
  return store.prompts;
}
