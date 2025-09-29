# 产品需求文档 (PRD): Markdown 文档 HTTP 服务

> **版本**: 1.0
> **日期**: 2025-09-28
> **负责人**: Kilo Code

---

## 1. 项目概述

本项目旨在开发一个基于 Deno (TypeScript) 的通用 HTTP 代理服务。该服务的核心目标是提供一个简单的、无状态的 API，用于动态查询存放在任意 GitHub 仓库（公共或私有）中的 Markdown 文档。

通过统一的 `POST` 请求接口，客户端可以传入目标仓库信息，轻松地列出文档或获取指定文档的完整内容。

## 2. 需求与目标

| 需求 ID | 需求描述 | 优先级 |
| :--- | :--- | :--- |
| REQ-001 | 服务必须提供一个 `POST` 端点 (`/list`)，用于列出指定 GitHub 仓库路径下的文档。 | 高 |
| REQ-002 | 服务必须提供一个 `POST` 端点 (`/get`)，用于获取指定 GitHub 仓库中特定文档的内容。 | 高 |
| REQ-003 | 所有必要的参数（仓库 URL、文件名、Token）都必须通过请求体动态传递。 | 高 |
| REQ-004 | 服务必须同时支持对公共仓库（无 Token）和私有仓库（有 Token）的访问。 | 高 |
| REQ-005 | 服务本身必须是无状态的，不应依赖于服务端的环境变量进行核心操作。 | 高 |

## 3. 功能规格 (Functional Specifications)

服务将暴露以下两个核心 `POST` 端点，所有参数均通过 JSON 请求体传递，使其成为一个通用的 GitHub 文档代理服务。

### 3.1 `POST /list`

- **描述**: 列出指定 GitHub 仓库路径下的所有 Markdown 文档。
- **请求体 (Body)**: `application/json`
  ```json
  {
    "github_api_url": "string",  // 目标仓库的 API URL (e.g., "https://api.github.com/repos/user/repo/contents/docs")
    "github_token": "string"     // (可选) 用于访问私有仓库的 Personal Access Token
  }
  ```
- **成功响应 (200 OK)**: `application/json`
  ```json
  [
    {
      "id": "string",
      "name": "string",
      "filename": "string"
    }
  ]
  ```

### 3.2 `POST /get`

- **描述**: 根据文件名获取指定 GitHub 仓库中 Markdown 文档的完整内容。
- **请求体 (Body)**: `application/json`
  ```json
  {
    "github_api_url": "string",  // 目标仓库的 API URL (e.g., "https://api.github.com/repos/user/repo/contents/docs")
    "filename": "string",        // 目标 Markdown 文件的完整名称
    "github_token": "string"     // (可选) 用于访问私有仓库的 Personal Access Token
  }
  ```
- **成功响应 (200 OK)**: `text/markdown; charset=utf-8`
- **失败响应 (404 Not Found)**: 文件未找到。

## 4. 技术方案 (Technical Design)

- **语言**: Deno (TypeScript)
- **核心框架**: Deno 标准库 `http`。
- **数据源**: 完全通过客户端在请求时提供的 `github_api_url` 动态访问 GitHub REST API v3。
- **配置**: 无需在服务端配置仓库地址或凭证，服务本身是无状态的。

## 5. 核心逻辑详述

### 5.1 文件名解析

将实现一个 `parser.ParseFilename(filename string)` 函数。该函数使用正则表达式（例如 `^([a-zA-Z0-9]+)(.+)\.md$`）来从 `pageTool页面工具栏.md` 这样的字符串中提取出 `id` (`pageTool`) 和 `name` (`页面工具栏`)。

### 5.2 GitHub API 交互

服务将通过 Deno 的 `fetch` API，将客户端的请求参数代理转发给 GitHub API。
- **认证**: 如果客户端在请求体中提供了 `github_token`，服务将在发往 GitHub 的 `fetch` 请求中添加 `Authorization: Bearer <token>` Header。否则，将进行匿名请求。
- **列表获取 (`/list`)**: 服务向客户端传入的 `github_api_url` 发送一个 `GET` 请求，并将从 GitHub 返回的文件列表进行解析和格式化。
- **内容获取 (`/get`)**: 服务向客户端传入的 `github_api_url` 拼接上 `filename`，构造出目标文件的完整 GitHub API URL，然后发送 `GET` 请求。获取到 Base64 内容后，解码并作为响应返回。

---
## 6. 部署方案 (Deployment Strategy)

本项目将直接部署到 Deno Deploy，这是一个为 Deno 应用优化的全球分布式边缘网络。

- **部署方式**: 通过 GitHub Actions 或 Deno Deploy 的 `deployctl` CLI 工具，将代码推送到 Deno Deploy 平台。
- **无需 Docker**: Deno Deploy 直接运行 TypeScript/JavaScript 代码，无需容器化。

### 6.1 环境变量

本服务为通用代理，无需在部署时配置环境变量。所有必要的参数（仓库地址、Token）均由客户端在每次请求时提供。

---

## 7. 可观测性 (Observability)

### 7.1 结构化日志

服务将采用结构化日志（例如 JSON 格式）。所有日志输出都将包含标准字段，如 `timestamp`, `level`, `message`。

### 7.2 健康检查端点

服务将暴露一个 HTTP GET 端点 `/healthz`，用于健康检查。
- **成功**: 当服务正常运行时，返回 `200 OK`。
- **失败**: 当服务发生内部错误时，返回 `503 Service Unavailable`。

---

## 8. 性能与弹性设计

### 8.1 缓存机制

由于本服务是一个通用的无状态代理，核心缓存责任在于客户端。客户端应根据自身需求，对来自本服务的响应进行缓存，以避免重复请求和达到 GitHub API 速率限制。

服务端**不会**实现跨请求的缓存，以保证其通用性和无状态性。

---

## 9. 健壮性设计

### 9.1 优雅关闭 (Graceful Shutdown)

为确保服务的可靠性，服务将实现优雅关闭。收到 `SIGINT` 或 `SIGTERM` 信号后，HTTP 服务器将停止接受新请求，并等待现有请求处理完成。

---

这份文档确立了项目的范围和实现路径。

---

## 10. API 使用示例 (cURL)

以下示例展示了如何使用 `curl` 与本服务进行交互。请将 `YOUR_GITHUB_TOKEN` 替换为您自己的 Personal Access Token（如果需要访问私有仓库）。

### 10.1 列出文档 (`/list`)

此命令将列出 `denoland/deno` 仓库根目录下的所有文档。

```bash
curl --location --request POST 'http://localhost:8000/list' \
--header 'Content-Type: application/json' \
--data-raw '{
    "github_api_url": "https://api.github.com/repos/denoland/deno/contents/",
    "github_token": null
}'
```

### 10.2 获取指定文档 (`/get`)

此命令将获取 `denoland/deno` 仓库根目录下的 `README.md` 文件内容。

```bash
curl --location --request POST 'http://localhost:8000/get' \
--header 'Content-Type: application/json' \
--data-raw '{
    "github_api_url": "https://api.github.com/repos/denoland/deno/contents/",
    "filename": "README.md",
    "github_token": null
}'
```

### 10.3 访问私有仓库

要访问私有仓库，只需在 `github_token` 字段中提供您的 Personal Access Token。

```bash
curl --location --request POST 'http://localhost:8000/list' \
--header 'Content-Type: application/json' \
--data-raw '{
    "github_api_url": "https://api.github.com/repos/your-private-org/your-private-repo/contents/docs",
    "github_token": "YOUR_GITHUB_TOKEN"
}'
```