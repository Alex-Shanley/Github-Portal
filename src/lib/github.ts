import "server-only";
import { OWNER, REPOS } from "./config";

const API = "https://api.github.com";
export const GITHUB_TAG = "github";
const REVALIDATE = 600; // seconds

export class GitHubError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

function headers(accept = "application/vnd.github+json"): HeadersInit {
  const h: Record<string, string> = {
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "github-portal",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function gh<T>(path: string, accept?: string): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: headers(accept),
    next: { revalidate: REVALIDATE, tags: [GITHUB_TAG] },
  });
  if (!res.ok) {
    throw new GitHubError(`GitHub ${res.status} for ${path}`, res.status);
  }
  if (accept && /\.(raw|html)/.test(accept)) return (await res.text()) as T;
  return (await res.json()) as T;
}

async function ghOrNull<T>(path: string, accept?: string): Promise<T | null> {
  try {
    return await gh<T>(path, accept);
  } catch (e) {
    if (e instanceof GitHubError && (e.status === 404 || e.status === 409)) return null;
    throw e;
  }
}

export type RepoSummary = {
  name: string;
  fullName: string;
  description: string | null;
  private: boolean;
  htmlUrl: string;
  homepage: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  defaultBranch: string;
  pushedAt: string | null;
  updatedAt: string | null;
  createdAt: string | null;
  archived: boolean;
  error?: string;
};

type RawRepo = {
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  default_branch: string;
  pushed_at: string | null;
  updated_at: string | null;
  created_at: string | null;
  archived: boolean;
};

export async function getRepo(name: string): Promise<RepoSummary> {
  try {
    const r = await gh<RawRepo>(`/repos/${OWNER}/${name}`);
    return {
      name: r.name,
      fullName: r.full_name,
      description: r.description,
      private: r.private,
      htmlUrl: r.html_url,
      homepage: r.homepage || null,
      language: r.language,
      topics: r.topics ?? [],
      stars: r.stargazers_count,
      defaultBranch: r.default_branch,
      pushedAt: r.pushed_at,
      updatedAt: r.updated_at,
      createdAt: r.created_at,
      archived: r.archived,
    };
  } catch (e) {
    return {
      name,
      fullName: `${OWNER}/${name}`,
      description: null,
      private: true,
      htmlUrl: `https://github.com/${OWNER}/${name}`,
      homepage: null,
      language: null,
      topics: [],
      stars: 0,
      defaultBranch: "main",
      pushedAt: null,
      updatedAt: null,
      createdAt: null,
      archived: false,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

export async function getRepos(): Promise<RepoSummary[]> {
  return Promise.all(REPOS.map((r) => getRepo(r)));
}

/** README rendered to HTML by GitHub, with private image links rewritten to our asset proxy. */
export async function getReadmeHtml(repo: RepoSummary): Promise<string | null> {
  const html = await ghOrNull<string>(
    `/repos/${OWNER}/${repo.name}/readme`,
    "application/vnd.github.html+json",
  );
  if (!html) return null;
  return rewriteAssetLinks(html, repo);
}

export async function getReadmeMarkdown(name: string): Promise<string | null> {
  return ghOrNull<string>(`/repos/${OWNER}/${name}/readme`, "application/vnd.github.raw+json");
}

function rewriteAssetLinks(html: string, repo: RepoSummary): string {
  const prefix = `/api/asset/${encodeURIComponent(repo.name)}/`;
  const escOwner = OWNER.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escRepo = repo.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // https://github.com/OWNER/REPO/raw/REF/path  and  /blob/REF/path?raw=true
  const ghRaw = new RegExp(
    `https://github\\.com/${escOwner}/${escRepo}/(?:raw|blob)/[^/"']+/([^"'?#]+)(?:\\?raw=true)?`,
    "gi",
  );
  // https://raw.githubusercontent.com/OWNER/REPO/REF/path
  const rawGh = new RegExp(
    `https://raw\\.githubusercontent\\.com/${escOwner}/${escRepo}/[^/"']+/([^"'?#]+)`,
    "gi",
  );
  let out = html.replace(/(<img[^>]*?src=")([^"]+)(")/gi, (m, a, src: string, b) => {
    let next = src.replace(ghRaw, (_x, p) => prefix + p).replace(rawGh, (_x, p) => prefix + p);
    if (!/^(https?:|data:|\/)/i.test(next)) next = prefix + next.replace(/^\.\//, "");
    return a + next + b;
  });
  // The page owns the only <h1>: shift README headings down one level.
  out = out.replace(/<(\/?)h([1-5])(\b[^>]*)>/gi, (_m, slash, n, rest) => `<${slash}h${Number(n) + 1}${rest}>`);
  // Make links open in a new tab.
  out = out.replace(/<a (?![^>]*target=)/gi, '<a target="_blank" rel="noopener noreferrer" ');
  return out;
}

export type Commit = {
  sha: string;
  message: string;
  author: string;
  date: string | null;
  url: string;
};

export async function getCommits(name: string, perPage = 12): Promise<Commit[]> {
  type Raw = {
    sha: string;
    html_url: string;
    commit: { message: string; author: { name: string; date: string } | null };
    author: { login: string } | null;
  };
  const raw = (await ghOrNull<Raw[]>(`/repos/${OWNER}/${name}/commits?per_page=${perPage}`)) ?? [];
  return raw.map((c) => ({
    sha: c.sha,
    message: c.commit.message,
    author: c.author?.login ?? c.commit.author?.name ?? "unknown",
    date: c.commit.author?.date ?? null,
    url: c.html_url,
  }));
}

export async function getLanguages(name: string): Promise<{ name: string; percent: number }[]> {
  const raw = (await ghOrNull<Record<string, number>>(`/repos/${OWNER}/${name}/languages`)) ?? {};
  const total = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  return Object.entries(raw)
    .sort((a, b) => b[1] - a[1])
    .map(([n, bytes]) => ({ name: n, percent: Math.round((bytes / total) * 1000) / 10 }));
}

type TreeEntry = { path: string; type: "blob" | "tree"; size?: number };

export async function getTree(repo: RepoSummary): Promise<TreeEntry[]> {
  const res = await ghOrNull<{ tree: TreeEntry[] }>(
    `/repos/${OWNER}/${repo.name}/git/trees/${encodeURIComponent(repo.defaultBranch)}?recursive=1`,
  );
  return res?.tree ?? [];
}

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|avif|ico)$/i;
const SKIP_DIRS = /(^|\/)(node_modules|\.git|\.next|dist|build|vendor|venv|\.venv|staticfiles|__pycache__|coverage)\//i;

export type Asset = { path: string; size: number };

export function pickAssets(tree: TreeEntry[], limit = 80): Asset[] {
  return tree
    .filter((t) => t.type === "blob" && IMAGE_EXT.test(t.path) && !SKIP_DIRS.test(t.path))
    .filter((t) => !/favicon|apple-touch|android-chrome|mstile/i.test(t.path))
    .sort((a, b) => (b.size ?? 0) - (a.size ?? 0))
    .slice(0, limit)
    .map((t) => ({ path: t.path, size: t.size ?? 0 }));
}

export async function getFileText(name: string, path: string): Promise<string | null> {
  return ghOrNull<string>(
    `/repos/${OWNER}/${name}/contents/${path.split("/").map(encodeURIComponent).join("/")}`,
    "application/vnd.github.raw+json",
  );
}

/** Streams a raw file (used by the image proxy). Not cached by Next; the response sets Cache-Control. */
export async function fetchRawFile(name: string, path: string, ref?: string): Promise<Response> {
  const q = ref ? `?ref=${encodeURIComponent(ref)}` : "";
  return fetch(
    `${API}/repos/${OWNER}/${name}/contents/${path.split("/").map(encodeURIComponent).join("/")}${q}`,
    { headers: headers("application/vnd.github.raw"), cache: "no-store" },
  );
}

/** First real paragraph of the README, used when GitHub has no description. */
export function summarizeReadme(md: string | null): string | null {
  if (!md) return null;
  const blocks = md
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .split(/\n\s*\n/);
  for (const raw of blocks) {
    let b = raw.trim();
    const lines = b.split(/\n/);
    if (lines.length > 1 && lines[0].replace(/[*_#:]/g, "").trim().length < 30 && !/[.!?]$/.test(lines[0].trim())) {
      b = lines.slice(1).join("\n").trim();
    }
    if (!b || /^(#|!\[|\[!\[|<img|<p align|<div|\||>|- \[|\* \[|---)/i.test(b)) continue;
    const text = b
      .replace(/<[^>]+>/g, "")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_`]/g, "")
      .replace(/^[^\p{L}\p{N}]+/u, "")
      .replace(/\s+/g, " ")
      .trim();
    if (/^(live|demo|website|site|url|link|credentials|username|password|table of contents)\b/i.test(text)) continue;
    if (/https?:\/\//.test(text) && text.replace(/https?:\/\/\S+/g, "").trim().length < 40) continue;
    if (text.length >= 40) return text.length > 240 ? text.slice(0, 237).replace(/\s+\S*$/, "") + "…" : text;
  }
  return null;
}

export type ProjectCard = RepoSummary & { summary: string | null; thumbnail: string | null; imageCount: number };

const THUMB_HINT = /screen|preview|hero|mockup|demo|banner|cover|home|landing/i;

export async function getProjectCards(): Promise<ProjectCard[]> {
  const repos = await getRepos();
  return Promise.all(
    repos.map(async (r) => {
      if (r.error) return { ...r, summary: null, thumbnail: null, imageCount: 0 };
      const [md, tree] = await Promise.all([
        getReadmeMarkdown(r.name).catch(() => null),
        getTree(r).catch(() => []),
      ]);
      const assets = pickAssets(tree);
      const thumb = assets.find((a) => THUMB_HINT.test(a.path) && !/\.svg$/i.test(a.path)) ?? assets.find((a) => !/\.svg$/i.test(a.path) && a.size > 20000);
      return {
        ...r,
        homepage: r.homepage || findLiveUrl(md),
        summary: r.description || summarizeReadme(md),
        thumbnail: thumb ? `/api/asset/${encodeURIComponent(r.name)}/${thumb.path}` : null,
        imageCount: assets.length,
      };
    }),
  );
}

/** A live URL mentioned in the README ("Live site: https://…"), for repos with no homepage set. */
export function findLiveUrl(md: string | null): string | null {
  if (!md) return null;
  for (const line of md.split(/\n/)) {
    if (!/live|demo|deployed|website|visit|site|app/i.test(line)) continue;
    const m = line.match(/https?:\/\/[^\s)\]>"'`]+/);
    if (m && !/github\.com|shields\.io|badge|githubusercontent/i.test(m[0])) return m[0].replace(/[.,;]+$/, "");
  }
  return null;
}
