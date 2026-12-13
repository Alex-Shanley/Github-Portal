import type { Metadata } from "next";
import { headers } from "next/headers";
import { PageHeader } from "@/components/page-header";
import { CopyButton } from "@/components/copy-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connect Claude" };

export default async function ConnectPage() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = `${proto}://${host}`;
  const keySet = Boolean(process.env.CLAUDE_API_KEY);

  const mcpUrl = `${base}/api/mcp?key=YOUR_KEY`;
  const promptForClaude = `You can read my project portal. Fetch ${base}/api/claude with the header "Authorization: Bearer YOUR_KEY" to see all my projects, and ${base}/api/claude/projects/{name} for one project's README, stack, commits and assets.`;
  const curl = `curl -H "Authorization: Bearer YOUR_KEY" ${base}/api/claude`;

  return (
    <div>
      <PageHeader
        title="Connect Claude"
        subtitle="Give other Claude sessions read-only access to your projects, notes and prompt templates."
      />
      <div className="max-w-3xl space-y-10 px-6 py-8 lg:px-10">
        <p
          className={`rounded-lg border px-4 py-3 text-sm ${
            keySet ? "border-line bg-card text-ink-2" : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          {keySet
            ? "An API key is set. Replace YOUR_KEY below with the CLAUDE_API_KEY value from your Vercel environment variables."
            : "CLAUDE_API_KEY isn't set yet, so these endpoints will refuse every request. Add it in Vercel, then redeploy."}
        </p>

        <Step
          title="As a connector in Claude (recommended)"
          body="In Claude, open Settings, then Connectors, then Add custom connector, and paste this URL with your key. Claude gets three tools: list_projects, get_project and list_prompt_templates."
          value={mcpUrl}
        />
        <Step
          title="By pasting into a chat"
          body="For a Claude session that can fetch URLs, such as Claude Code, paste this into the chat with your key filled in."
          value={promptForClaude}
          prose
        />
        <Step title="From a terminal" body="The same data as JSON." value={curl} />

        <section>
          <h2 className="text-sm font-semibold text-ink">Endpoints</h2>
          <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-card">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-line">
              {[
                ["GET /api/claude", "Every project with status and notes, plus prompt titles"],
                ["GET /api/claude/projects/{name}", "One project in full, README included"],
                ["GET /api/claude/prompts", "All prompt templates with full text"],
                ["POST /api/mcp", "MCP server for Claude connectors"],
              ].map(([e, d]) => (
                <tr key={e} className="flex flex-col gap-0.5 px-4 py-2.5 sm:table-row sm:p-0">
                  <td className="font-mono text-xs whitespace-nowrap text-ink sm:px-4 sm:py-2.5">{e}</td>
                  <td className="text-muted sm:px-4 sm:py-2.5">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="mt-3 text-xs text-muted">
            Send the key as <code className="font-mono">Authorization: Bearer</code>, an{" "}
            <code className="font-mono">x-api-key</code> header, or <code className="font-mono">?key=</code>.
          </p>
        </section>
      </div>
    </div>
  );
}

function Step({ title, body, value, prose }: { title: string; body: string; value: string; prose?: boolean }) {
  return (
    <section>
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <p className="mt-1 max-w-prose text-sm text-muted">{body}</p>
      <div className="mt-3 flex items-start gap-2 rounded-lg border border-line bg-card p-3">
        <code
          className={`min-w-0 flex-1 text-ink-2 ${
            prose ? "font-sans text-sm leading-relaxed [overflow-wrap:anywhere]" : "block overflow-x-auto py-1.5 font-mono text-[12.5px] whitespace-pre"
          }`}
        >
          {value}
        </code>
        <CopyButton text={value} />
      </div>
    </section>
  );
}
