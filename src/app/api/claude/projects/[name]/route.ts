import { checkApiKey } from "@/lib/session";
import { exportProject } from "@/lib/export";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: RouteContext<"/api/claude/projects/[name]">) {
  if (!(await checkApiKey(req))) return Response.json({ error: "Missing or wrong API key" }, { status: 401 });
  const { name } = await ctx.params;
  const data = await exportProject(decodeURIComponent(name), new URL(req.url).origin);
  if (!data) return Response.json({ error: "No project with that name" }, { status: 404 });
  return Response.json(data);
}
