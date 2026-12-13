import { checkApiKey } from "@/lib/session";
import { exportPrompts } from "@/lib/export";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await checkApiKey(req))) return Response.json({ error: "Missing or wrong API key" }, { status: 401 });
  return Response.json({ prompt_templates: await exportPrompts() });
}
