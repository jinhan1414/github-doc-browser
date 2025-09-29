import { router } from "./src/server.ts";

const port = Number(Deno.env.get("PORT") ?? 8000);

console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: "info", message: `listening on http://0.0.0.0:${port}` }));

// Use built-in Deno.serve to avoid importing the std http server
Deno.serve({ hostname: "0.0.0.0", port }, router);
