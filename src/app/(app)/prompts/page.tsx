import type { Metadata } from "next";
import { getProjectCards } from "@/lib/github";
import { readStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { PromptLibrary, type PromptProject } from "@/components/prompt-library";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Prompt templates" };

export default async function PromptsPage() {
  const [store, repos] = await Promise.all([readStore(), getProjectCards()]);
  const projects: PromptProject[] = repos.map((r) => ({
    repo: r.name,
    description: r.summary ?? "",
    stack: [r.language, ...r.topics].filter(Boolean).join(", "),
    homepage: r.homepage ?? "",
    github_url: r.htmlUrl,
  }));
  return (
    <div className="flex flex-col lg:h-screen">
      <PageHeader
        title="Prompt templates"
        subtitle={
          <>
            Pick a project to fill in{" "}
            <code className="rounded bg-line/60 px-1 font-mono text-[12px]">{"{{repo}}"}</code>,{" "}
            <code className="rounded bg-line/60 px-1 font-mono text-[12px]">{"{{description}}"}</code> and the rest, then
            copy it into any Claude chat.
          </>
        }
      />
      <PromptLibrary initialPrompts={store.prompts} projects={projects} />
    </div>
  );
}
