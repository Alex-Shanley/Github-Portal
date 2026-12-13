# Portal

A private dashboard for Alex Shanley's GitHub projects. It shows each project's live preview, README, images, tech stack, recent commits and links without logging into GitHub, keeps private status and notes per project, holds prompt templates you can fill in and copy into any Claude chat, and gives Claude read-only access through a key-protected API and MCP connector.

Built with Next.js 16 and Tailwind CSS 4. Deploys to Vercel.

## Pages

- **Projects** (`/`): every repo with a screenshot from the repo, summary, language and last push
- **Project** (`/projects/{name}`): live preview, image gallery, README, status and notes, tech stack, commits, links
- **Prompt templates** (`/prompts`): write, edit and copy prompts. `{{repo}}`, `{{description}}`, `{{stack}}`, `{{homepage}}` and `{{github_url}}` are filled in for the project you pick
- **Connect Claude** (`/connect`): connection URLs and instructions

## Environment variables

Set these in Vercel under Project Settings, Environment Variables. See `.env.example`.

| Name | What it's for |
| --- | --- |
| `GITHUB_TOKEN` | Fine-grained GitHub token, see below |
| `ADMIN_USERNAME` | Your login name |
| `ADMIN_PASSWORD` | Your login password, make it long |
| `SESSION_SECRET` | Random string of 32+ characters that signs the login cookie |
| `CLAUDE_API_KEY` | Random string Claude uses to read the API |
| `DATA_GITHUB_TOKEN` | Optional. A separate token for saving notes and prompts |

Generate random values with `openssl rand -base64 36`.

### The GitHub token

Create a fine-grained token at GitHub, Settings, Developer settings, Fine-grained tokens:

- Repository access: only select repositories, and pick the 13 project repos
- Permissions: **Contents: Read and write** and **Metadata: Read**

Write access is only used on `Github-Portal`, to save notes and prompts into `data.json` on the `crm-data` branch. That branch never deploys (see `vercel.json`). If you'd rather keep the main token read-only, give `GITHUB_TOKEN` Contents: Read on all 13 repos, and add a second token as `DATA_GITHUB_TOKEN` with Contents: Read and write on `Github-Portal` only.

Without any token, notes and prompts are saved to `.data/store.json`, which is handy for local development.

## Claude access

All endpoints need the key, sent as `Authorization: Bearer <key>`, an `x-api-key` header, or `?key=<key>`.

- `GET /api/claude`: every project, with status, notes and prompt titles
- `GET /api/claude/projects/{name}`: one project in full, README included
- `GET /api/claude/prompts`: all prompt templates
- `POST /api/mcp`: an MCP server with `list_projects`, `get_project` and `list_prompt_templates`. Add `https://<your-domain>/api/mcp?key=<key>` as a custom connector in Claude

## Changing the project list

Edit `REPOS` in `src/lib/config.ts`.

## Local development

```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev
```

GitHub data is cached for 10 minutes. Use "Refresh from GitHub" to reload it.
