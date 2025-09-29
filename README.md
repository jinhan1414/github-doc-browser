# GitHub Markdown Proxy Service (Deno)

Simple Deno (TypeScript) HTTP service that proxies requests to the GitHub REST API to list and fetch markdown files.

Endpoints:
- GET /healthz
- POST /list  (body: { github_api_url, github_token? })
- POST /get   (body: { github_api_url, filename, github_token? })

Run locally:

```powershell
# Start service (allow-net required)
deno run --allow-net mod.ts

# Run tests
deno test --allow-net
```

