import { assertEquals } from "https://deno.land/std@0.204.0/testing/asserts.ts";
import { listHandler } from "../src/handlers.ts";

Deno.test("listHandler returns parsed list", async () => {
  // Mock global fetch to simulate GitHub API
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (input: RequestInfo | URL, _init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/repos/user/repo/contents/docs")) {
      return Promise.resolve(new Response(JSON.stringify([{ name: "pageTool页面工具栏.md", type: "file", sha: "abc" }]), { status: 200 }));
    }
    return Promise.resolve(new Response("not found", { status: 404 }));
  };

  const req = new Request("http://localhost/list", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ github_api_url: "https://api.github.com/repos/user/repo/contents/docs" }),
  });

  const resp = await listHandler(req);
  assertEquals(resp.status, 200);

  // restore
  globalThis.fetch = originalFetch;
});
