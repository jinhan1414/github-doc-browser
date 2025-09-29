import { listHandler, getHandler, healthHandler } from "./handlers.ts";

export const router = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  try {
    if (request.method === "GET" && url.pathname === "/healthz") {
      return await healthHandler(request);
    }
    if (request.method === "POST" && url.pathname === "/list") {
      return await listHandler(request);
    }
    if (request.method === "POST" && url.pathname === "/get") {
      return await getHandler(request);
    }
    return new Response(JSON.stringify({ error: "not_found" }), { status: 404 });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: "internal_error", message: String(err) }), { status: 500 });
  }
};
