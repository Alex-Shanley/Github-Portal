import { checkApiKey } from "@/lib/session";
import { exportOverview } from "@/lib/export";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await checkApiKey(req))) return Response.json({ error: "Missing or wrong API key" }, { status: 401 });
  const base = new URL(req.url).origin;
  return Response.json({
    about: "Alex Shanley's project portal. Read-only.",
    endpoints: {
      overview: `${base}/api/claude`,
      project: `${base}/api/claude/projects/{name}`,
      prompts: `${base}/api/claude/prompts`,
      mcp: `${base}/api/mcp`,
    },
    ...(await exportOverview()),
  });
}
