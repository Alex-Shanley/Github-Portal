import { checkApiKey } from "@/lib/session";
import { exportOverview, exportProject, exportPrompts } from "@/lib/export";
import { REPOS } from "@/lib/config";

// A minimal, stateless MCP server (Streamable HTTP transport, JSON responses).
// Add it to Claude as a custom connector: https://<your-app>/api/mcp?key=<CLAUDE_API_KEY>

export const dynamic = "force-dynamic";

type RpcRequest = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

const TOOLS = [
  {
    name: "list_projects",
    description:
      "List all of Alex's GitHub projects with description, language, topics, live URL, last push, status and private notes.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_project",
    description:
      "Full details for one project: README (markdown), tech stack, dependencies, languages, recent commits, top-level files, image assets, status and notes.",
    inputSchema: {
      type: "object",
      properties: { name: { type: "string", enum: [...REPOS], description: "Repository name" } },
      required: ["name"],
      additionalProperties: false,
    },
  },
  {
    name: "list_prompt_templates",
    description: "All of Alex's saved prompt templates, with full text. Placeholders look like {{repo}}.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

function text(data: unknown) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

async function handle(msg: RpcRequest, base: string) {
  switch (msg.method) {
    case "initialize":
      return {
        protocolVersion: (msg.params?.protocolVersion as string) || "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "alex-project-portal", version: "1.0.0" },
        instructions: "Read-only access to Alex Shanley's GitHub project portal.",
      };
    case "ping":
      return {};
    case "tools/list":
      return { tools: TOOLS };
    case "tools/call": {
      const name = msg.params?.name as string;
      const args = (msg.params?.arguments ?? {}) as Record<string, unknown>;
      if (name === "list_projects") return text(await exportOverview());
      if (name === "list_prompt_templates") return text(await exportPrompts());
      if (name === "get_project") {
        const data = await exportProject(String(args.name ?? ""), base);
        if (!data) return { ...text({ error: `No project named ${args.name}` }), isError: true };
        return text(data);
      }
      throw Object.assign(new Error(`Unknown tool: ${name}`), { code: -32602 });
    }
    default:
      throw Object.assign(new Error(`Method not found: ${msg.method}`), { code: -32601 });
  }
}

export async function POST(req: Request) {
  if (!(await checkApiKey(req))) {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Missing or wrong API key" } }, { status: 401 });
  }
  let body: RpcRequest | RpcRequest[];
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const base = new URL(req.url).origin;
  const batch = Array.isArray(body) ? body : [body];
  const responses = [];
  for (const msg of batch) {
    if (msg.id === undefined || msg.id === null) continue; // notification
    try {
      responses.push({ jsonrpc: "2.0", id: msg.id, result: await handle(msg, base) });
    } catch (e) {
      const err = e as Error & { code?: number };
      responses.push({ jsonrpc: "2.0", id: msg.id, error: { code: err.code ?? -32603, message: err.message } });
    }
  }
  if (responses.length === 0) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? responses : responses[0]);
}

export async function GET() {
  return new Response("This MCP server doesn't offer a stream. Use POST.", { status: 405, headers: { Allow: "POST" } });
}

export async function DELETE() {
  return new Response(null, { status: 405 });
}
