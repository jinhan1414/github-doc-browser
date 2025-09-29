import { GithubDirItem, GithubFile } from "./types.ts";

function ghFetch(url: string, token?: string): Promise<Response> {
  const headers: Record<string, string> = { "accept": "application/vnd.github.v3+json" };
  if (token) headers["authorization"] = `token ${token}`;
  // diagnostic: log the request target (avoid logging token)
  try {
    console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: "debug", message: "github_fetch", url }));
  } catch {
    // ignore logging errors
  }
  return fetch(url, { headers });
}

function ensureContentsApi(apiUrl: string): string {
  // If apiUrl already contains /contents, return as-is. Otherwise append /contents
  try {
    const u = new URL(apiUrl);
    if (u.pathname.includes("/contents")) return apiUrl;
    // Trim trailing slash then append /contents
    return apiUrl.replace(/\/$/, "") + "/contents";
  } catch {
    // If not a full URL, fallback to append
    if (apiUrl.includes("/contents")) return apiUrl;
    return apiUrl.replace(/\/$/, "") + "/contents";
  }
}

export async function fetchGithubDir(apiUrl: string, token?: string): Promise<GithubDirItem[] | Response> {
  const url = ensureContentsApi(apiUrl);
  const res = await ghFetch(url, token);
  if (!res.ok) return new Response(JSON.stringify({ error: "github_api_error", status: res.status, statusText: res.statusText }), { status: 502, headers: { "content-type": "application/json" } });
  const data = await res.json();
  if (!Array.isArray(data)) {
    // Return useful diagnostic when client passed a repo root instead of contents path or other mismatch
    return new Response(JSON.stringify({ error: "unexpected_github_response", message: "expected directory array but got different shape", data }), { status: 502, headers: { "content-type": "application/json" } });
  }
  return data as GithubDirItem[];
}

export async function fetchGithubFile(apiUrl: string, filename: string, token?: string): Promise<GithubFile | Response> {
  // Normalize to contents endpoint
  let base = apiUrl.replace(/\/$/, "");
  if (!base.includes("/contents")) base = base + "/contents";
  const url = `${base}/${encodeURIComponent(filename)}`;
  const res = await ghFetch(url, token);
  if (res.status === 404) return new Response("Not Found", { status: 404 });
  if (!res.ok) return new Response(JSON.stringify({ error: "github_api_error", status: res.status, statusText: res.statusText }), { status: 502, headers: { "content-type": "application/json" } });
  const data = await res.json();
  return data as GithubFile;
}
