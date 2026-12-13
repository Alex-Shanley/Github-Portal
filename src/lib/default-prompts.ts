import type { Prompt } from "./store";

const now = "2026-12-13T00:00:00.000Z";

export const DEFAULT_PROMPTS: Prompt[] = [
  {
    id: "continue-project",
    title: "Pick up where I left off",
    tags: ["dev"],
    updatedAt: now,
    body: `I'm working on my project {{repo}} ({{github_url}}).

What it is: {{description}}
Tech stack: {{stack}}
Live site: {{homepage}}

Read the repo, summarise its current state and the most recent commits, then suggest the three most valuable next steps. Ask me which one to start on before writing code.`,
  },
  {
    id: "code-review",
    title: "Review the codebase",
    tags: ["dev", "review"],
    updatedAt: now,
    body: `Please review {{repo}} ({{github_url}}), a {{stack}} project.

Look for bugs, security issues, accessibility problems and anything that would embarrass me in front of an employer. Rank findings by impact and include file paths. Don't change anything yet.`,
  },
  {
    id: "write-readme",
    title: "Write a better README",
    tags: ["docs"],
    updatedAt: now,
    body: `Rewrite the README for {{repo}} ({{github_url}}).

Project: {{description}}
Stack: {{stack}}
Live: {{homepage}}

Include: a one-paragraph pitch, screenshots section, features, tech stack, how to run locally, deployment, and credits. Keep it honest and concise. Open a pull request with the change.`,
  },
  {
    id: "case-study",
    title: "Portfolio case study",
    tags: ["portfolio", "writing"],
    updatedAt: now,
    body: `Write a portfolio case study for my project {{repo}}.

What it is: {{description}}
Built with: {{stack}}
Live: {{homepage}} · Code: {{github_url}}

Structure it as: the problem, my role, key decisions, challenges and how I solved them, the result, and what I'd do next. About 400 words, first person, plain English.`,
  },
  {
    id: "redesign",
    title: "Redesign the UI",
    tags: ["design"],
    updatedAt: now,
    body: `Look at the live site for {{repo}} ({{homepage}}) and its code ({{github_url}}).

Propose a redesign that feels modern and distinctive without changing what the app does. Start with a short critique of the current UI, then a direction (type, colour, layout, motion), then implement it on a new branch.`,
  },
];
