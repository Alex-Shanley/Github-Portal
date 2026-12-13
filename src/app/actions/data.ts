"use server";

import { updateTag } from "next/cache";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { findRepo, STATUSES, type Status } from "@/lib/config";
import { GITHUB_TAG } from "@/lib/github";
import { updateStore, type Prompt } from "@/lib/store";

export type ActionResult = { ok: boolean; error?: string };

function fail(e: unknown): ActionResult {
  return { ok: false, error: e instanceof Error ? e.message : String(e) };
}

export async function refreshGitHub() {
  await requireAdmin();
  updateTag(GITHUB_TAG);
  revalidatePath("/", "layout");
}

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "prompt"
  );
}

export async function savePrompt(input: {
  id?: string;
  title: string;
  body: string;
  tags: string[];
}): Promise<ActionResult & { id?: string }> {
  await requireAdmin();
  const title = input.title.trim().slice(0, 120);
  const body = input.body.slice(0, 20000);
  const tags = input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 8);
  if (!title || !body.trim()) return { ok: false, error: "A prompt needs a title and some text." };
  try {
    let id = input.id;
    await updateStore(`Save prompt: ${title}`, (d) => {
      const now = new Date().toISOString();
      const existing = id ? d.prompts.find((p) => p.id === id) : undefined;
      if (existing) {
        Object.assign(existing, { title, body, tags, updatedAt: now });
      } else {
        let base = slugify(title);
        let n = 2;
        while (d.prompts.some((p) => p.id === base)) base = `${slugify(title)}-${n++}`;
        id = base;
        const p: Prompt = { id, title, body, tags, updatedAt: now };
        d.prompts.unshift(p);
      }
    });
    revalidatePath("/prompts");
    return { ok: true, id };
  } catch (e) {
    return fail(e);
  }
}

export async function deletePrompt(id: string): Promise<ActionResult> {
  await requireAdmin();
  try {
    await updateStore(`Delete prompt: ${id}`, (d) => {
      d.prompts = d.prompts.filter((p) => p.id !== id);
    });
    revalidatePath("/prompts");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function saveProjectMeta(
  repo: string,
  input: { status?: string; notes?: string; pinned?: boolean },
): Promise<ActionResult> {
  await requireAdmin();
  const name = findRepo(repo);
  if (!name) return { ok: false, error: "Unknown project" };
  const status = STATUSES.includes(input.status as Status) ? (input.status as Status) : undefined;
  try {
    await updateStore(`Update notes: ${name}`, (d) => {
      const cur = d.projects[name] ?? {};
      d.projects[name] = {
        ...cur,
        ...(input.status !== undefined ? { status } : {}),
        ...(input.notes !== undefined ? { notes: input.notes.slice(0, 20000) } : {}),
        ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
        updatedAt: new Date().toISOString(),
      };
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
