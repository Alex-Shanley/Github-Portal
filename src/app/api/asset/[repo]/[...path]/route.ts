import { findRepo } from "@/lib/config";
import { fetchRawFile } from "@/lib/github";
import { checkApiKey, SESSION_COOKIE, verifySession } from "@/lib/session";

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
  ico: "image/x-icon",
};

// Serves images from private repos. The proxy already requires a login;
// this also accepts the Claude API key so asset links in the API work.
export async function GET(req: Request, ctx: RouteContext<"/api/asset/[repo]/[...path]">) {
  const cookie = req.headers.get("cookie")?.match(new RegExp(`${SESSION_COOKIE}=([^;]+)`))?.[1];
  if (!(await verifySession(cookie)) && !(await checkApiKey(req))) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { repo: rawRepo, path } = await ctx.params;
  const repo = findRepo(decodeURIComponent(rawRepo));
  const filePath = path.map((p) => decodeURIComponent(p)).join("/");
  if (!repo || filePath.includes("..")) return new Response("Not found", { status: 404 });

  const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
  const type = TYPES[ext];
  if (!type) return new Response("Only images are served", { status: 415 });

  const res = await fetchRawFile(repo, filePath);
  if (!res.ok || !res.body) return new Response("Not found", { status: res.status === 404 ? 404 : 502 });
  return new Response(res.body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, max-age=3600",
      // SVGs can carry scripts; never let them run in our origin.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
