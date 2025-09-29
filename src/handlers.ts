import { parseFilename } from "./parser.ts";
import { fetchGithubDir, fetchGithubFile } from "./github.ts";
import type { GithubDirItem, GithubFile } from "./types.ts";

export const healthHandler = (_req: Request): Response => {
  return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
};

export const listHandler = async (req: Request): Promise<Response> => {
  const body = await req.json().catch(() => ({}));
  const github_api_url = body.github_api_url;
  const github_token = body.github_token;
  if (!github_api_url) return new Response(JSON.stringify({ error: "missing_github_api_url" }), { status: 400 });

  const itemsOrResp = await fetchGithubDir(github_api_url, github_token).catch((e: unknown) => {
    return new Response(JSON.stringify({ error: "github_error", message: String(e) }), { status: 502 });
  });

  if (itemsOrResp instanceof Response) return itemsOrResp;

  // Defensive: ensure we got an array from GitHub API
  if (!Array.isArray(itemsOrResp)) {
    // include a short diagnostic but avoid echoing sensitive fields
    return new Response(
      JSON.stringify({ error: "unexpected_github_response", message: "expected array but got different shape", dataSample: typeof itemsOrResp }),
      { status: 502, headers: { "content-type": "application/json" } },
    );
  }

  const items = itemsOrResp as GithubDirItem[];

  const parsed = items
    .filter((it: GithubDirItem) => it.type === "file" && it.name.endsWith(".md"))
    .map((it: GithubDirItem) => {
      const p = parseFilename(it.name);
      return {
        id: p.id ?? it.sha,
        name: p.name ?? it.name,
        filename: it.name,
      };
    });

  return new Response(JSON.stringify(parsed), { status: 200, headers: { "content-type": "application/json" } });
};

export const getHandler = async (req: Request): Promise<Response> => {
  const body = await req.json().catch(() => ({}));
  const github_api_url = body.github_api_url;
  const filename = body.filename;
  const github_token = body.github_token;
  if (!github_api_url || !filename) return new Response(JSON.stringify({ error: "missing_parameters" }), { status: 400 });

  const fileOrResp = await fetchGithubFile(github_api_url, filename, github_token).catch((e: unknown) => {
    return new Response(JSON.stringify({ error: "github_error", message: String(e) }), { status: 502 });
  });

  if (fileOrResp instanceof Response) return fileOrResp;

  const file = fileOrResp as GithubFile | undefined;
  if (!file) return new Response(JSON.stringify({ error: "not_found", message: "file response empty" }), { status: 404, headers: { "content-type": "application/json" } });
  if (!file.content) {
    // return diagnostic when shape is unexpected
    return new Response(JSON.stringify({ error: "unexpected_github_response", message: "file response missing content", dataSample: Object.keys(file) }), { status: 502, headers: { "content-type": "application/json" } });
  }

  const b64 = file.content.replace(/\n/g, "");
  // atob returns a binary string; for UTF-8 content (e.g. Chinese) we must convert to bytes and decode with TextDecoder
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const decoded = new TextDecoder("utf-8").decode(bytes);
  return new Response(decoded, { status: 200, headers: { "content-type": "text/markdown; charset=utf-8" } });
};
