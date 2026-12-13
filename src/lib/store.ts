import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { OWNER, type Status } from "./config";
import { DEFAULT_PROMPTS } from "./default-prompts";

export type Prompt = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  updatedAt: string;
};

export type ProjectMeta = {
  status?: Status;
  notes?: string;
  pinned?: boolean;
  updatedAt?: string;
};

export type StoreData = {
  prompts: Prompt[];
  projects: Record<string, ProjectMeta>;
};

const FILE = "data.json";
const API = "https://api.github.com";

function token() {
  return process.env.DATA_GITHUB_TOKEN || process.env.GITHUB_TOKEN || "";
}
function dataRepo() {
  return process.env.DATA_REPO || "Github-Portal";
}
function dataBranch() {
  return process.env.DATA_BRANCH || "crm-data";
}
function storeOnGitHub() {
  return Boolean(token());
}

function ghHeaders(): HeadersInit {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token()}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "github-portal",
    "Content-Type": "application/json",
  };
}

function defaults(): StoreData {
  return { prompts: DEFAULT_PROMPTS.map((p) => ({ ...p })), projects: {} };
}

function normalize(d: Partial<StoreData> | null): StoreData {
  if (!d) return defaults();
  return {
    prompts: Array.isArray(d.prompts) ? d.prompts : defaults().prompts,
    projects: d.projects && typeof d.projects === "object" ? d.projects : {},
  };
}

// ---------- GitHub-backed storage (a JSON file on a branch that never deploys) ----------

async function ghRead(): Promise<{ data: StoreData; sha?: string }> {
  const url = `${API}/repos/${OWNER}/${dataRepo()}/contents/${FILE}?ref=${encodeURIComponent(dataBranch())}`;
  const res = await fetch(url, { headers: ghHeaders(), cache: "no-store" });
  if (res.status === 404) return { data: defaults() };
  if (!res.ok) throw new Error(`Could not read data store (GitHub ${res.status})`);
  const json = (await res.json()) as { content: string; sha: string };
  const text = Buffer.from(json.content, "base64").toString("utf8");
  return { data: normalize(JSON.parse(text)), sha: json.sha };
}

async function ensureBranch() {
  const base = `${API}/repos/${OWNER}/${dataRepo()}`;
  const head = await fetch(`${base}/git/ref/heads/${encodeURIComponent(dataBranch())}`, {
    headers: ghHeaders(),
    cache: "no-store",
  });
  if (head.ok) return;
  const repo = await fetch(base, { headers: ghHeaders(), cache: "no-store" });
  if (!repo.ok) throw new Error(`Could not read ${dataRepo()} (GitHub ${repo.status})`);
  const { default_branch } = (await repo.json()) as { default_branch: string };
  const ref = await fetch(`${base}/git/ref/heads/${encodeURIComponent(default_branch)}`, {
    headers: ghHeaders(),
    cache: "no-store",
  });
  if (!ref.ok) throw new Error(`Could not read ${default_branch} (GitHub ${ref.status})`);
  const { object } = (await ref.json()) as { object: { sha: string } };
  const created = await fetch(`${base}/git/refs`, {
    method: "POST",
    headers: ghHeaders(),
    body: JSON.stringify({ ref: `refs/heads/${dataBranch()}`, sha: object.sha }),
  });
  if (!created.ok && created.status !== 422) {
    throw new Error(`Could not create the ${dataBranch()} branch (GitHub ${created.status})`);
  }
}

async function ghWrite(data: StoreData, sha: string | undefined, message: string) {
  if (!sha) await ensureBranch();
  const res = await fetch(`${API}/repos/${OWNER}/${dataRepo()}/contents/${FILE}`, {
    method: "PUT",
    headers: ghHeaders(),
    body: JSON.stringify({
      message,
      content: Buffer.from(JSON.stringify(data, null, 2) + "\n").toString("base64"),
      branch: dataBranch(),
      ...(sha ? { sha } : {}),
    }),
  });
  if (res.status === 409) throw new ConflictError();
  if (!res.ok) {
    throw new Error(
      `Could not save (GitHub ${res.status}). Check that the token has Contents: read & write on ${dataRepo()}.`,
    );
  }
}

class ConflictError extends Error {}

// ---------- Local file storage (development without a token) ----------

const LOCAL = path.join(process.cwd(), ".data", "store.json");

async function localRead(): Promise<StoreData> {
  try {
    return normalize(JSON.parse(await fs.readFile(LOCAL, "utf8")));
  } catch {
    return defaults();
  }
}

async function localWrite(data: StoreData) {
  await fs.mkdir(path.dirname(LOCAL), { recursive: true });
  await fs.writeFile(LOCAL, JSON.stringify(data, null, 2));
}

// ---------- Public API ----------

export async function readStore(): Promise<StoreData> {
  if (!storeOnGitHub()) return localRead();
  return (await ghRead()).data;
}

/** Read-modify-write with one retry on a concurrent-edit conflict. */
export async function updateStore(message: string, fn: (d: StoreData) => void): Promise<StoreData> {
  if (!storeOnGitHub()) {
    const d = await localRead();
    fn(d);
    await localWrite(d);
    return d;
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data, sha } = await ghRead();
    fn(data);
    try {
      await ghWrite(data, sha, message);
      return data;
    } catch (e) {
      if (!(e instanceof ConflictError) || attempt === 1) throw e;
    }
  }
  throw new Error("unreachable");
}
