export interface TemplateFile { path: string; content: string }
export interface ProjectTemplate {
  id: string;
  title: string;
  description: string;
  version: string;
  files: (name: string) => TemplateFile[];
}

export const templates: ProjectTemplate[] = [{
  id: "node-api",
  title: "Node.js TypeScript API",
  description: "Minimal HTTP API with health checks, tests, Docker and reproducible CI.",
  version: "1.1.0",
  files: (name) => [
    { path: "package.json", content: JSON.stringify({
      name, version: "1.0.0", private: true, type: "module", packageManager: "pnpm@10.0.0",
      scripts: {
        dev: "tsx watch src/index.ts",
        build: "tsc -p tsconfig.json",
        start: "node dist/index.js",
        test: "vitest run",
        typecheck: "tsc --noEmit -p tsconfig.json",
        check: "pnpm typecheck && pnpm test && pnpm build"
      },
      engines: { node: ">=24" },
      devDependencies: { "@types/node": "24.0.0", tsx: "4.20.0", typescript: "5.9.0", vitest: "3.2.0" }
    }, null, 2) + "\n" },
    { path: "tsconfig.json", content: JSON.stringify({
      compilerOptions: { target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext", outDir: "dist", rootDir: "src", strict: true, noUncheckedIndexedAccess: true, exactOptionalPropertyTypes: true, skipLibCheck: true },
      include: ["src/**/*.ts"]
    }, null, 2) + "\n" },
    { path: "src/app.ts", content: 'import { createServer } from "node:http";\n\nexport function createApp(serviceName: string) {\n  return createServer((request, response) => {\n    response.setHeader("content-type", "application/json; charset=utf-8");\n    response.setHeader("x-content-type-options", "nosniff");\n    if (request.method !== "GET") { response.writeHead(405, { allow: "GET" }).end(JSON.stringify({ error: "Method not allowed" })); return; }\n    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;\n    if (pathname === "/healthz") { response.writeHead(200).end(JSON.stringify({ status: "ok" })); return; }\n    if (pathname === "/") { response.writeHead(200).end(JSON.stringify({ service: serviceName, message: "Service is running" })); return; }\n    response.writeHead(404).end(JSON.stringify({ error: "Not found" }));\n  });\n}\n' },
    { path: "src/index.ts", content: 'import { createApp } from "./app.js";\n\nconst port = Number(process.env.PORT ?? 3000);\nconst host = process.env.HOST ?? "0.0.0.0";\nif (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be an integer between 1 and 65535.");\nconst server = createApp(' + JSON.stringify(name) + ');\nserver.listen(port, host, () => console.log(' + JSON.stringify(name) + ' + " listening on " + host + ":" + port));\nfor (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.close((error) => { if (error) { console.error("Graceful shutdown failed:", error); process.exitCode = 1; } }));\n' },
    { path: "src/app.test.ts", content: 'import { afterEach, describe, expect, it } from "vitest";\nimport { createApp } from "./app.js";\nimport type { AddressInfo } from "node:net";\n\ndescribe("HTTP service", () => {\n  let server: ReturnType<typeof createApp> | undefined;\n  afterEach(async () => { if (server?.listening) await new Promise<void>((resolve, reject) => server!.close((error) => error ? reject(error) : resolve())); server = undefined; });\n  async function start() { server = createApp(' + JSON.stringify(name) + '); await new Promise<void>((resolve, reject) => { server!.once("error", reject); server!.listen(0, "127.0.0.1", resolve); }); return "http://127.0.0.1:" + (server.address() as AddressInfo).port; }\n  it("returns service metadata", async () => { const response = await fetch(await start() + "/"); expect(response.status).toBe(200); expect(await response.json()).toEqual({ service: ' + JSON.stringify(name) + ', message: "Service is running" }); });\n  it("exposes health and rejects unknown paths and methods", async () => { const base = await start(); expect(await (await fetch(base + "/healthz")).json()).toEqual({ status: "ok" }); expect((await fetch(base + "/missing")).status).toBe(404); expect((await fetch(base + "/", { method: "POST" })).status).toBe(405); });\n});\n' },
    { path: ".env.example", content: "HOST=0.0.0.0\nPORT=3000\n" },
    { path: ".gitignore", content: "node_modules/\ndist/\ncoverage/\n.env\n.env.*\n!.env.example\n" },
    { path: ".dockerignore", content: "node_modules\ndist\n.git\n.env\ncoverage\n" },
    { path: "Dockerfile", content: "FROM node:24-alpine AS build\nWORKDIR /app\nRUN corepack enable\nCOPY package.json pnpm-lock.yaml ./\nRUN pnpm install --frozen-lockfile\nCOPY tsconfig.json ./\nCOPY src ./src\nRUN pnpm build\nFROM node:24-alpine AS runtime\nENV NODE_ENV=production HOST=0.0.0.0 PORT=3000\nWORKDIR /app\nCOPY --from=build --chown=node:node /app/package.json ./package.json\nCOPY --from=build --chown=node:node /app/dist ./dist\nUSER node\nEXPOSE 3000\nHEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD node -e \"fetch('http://127.0.0.1:3000/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))\"\nCMD [\"node\",\"dist/index.js\"]\n" },
    { path: ".github/workflows/ci.yml", content: "name: Generated service CI\non:\n  push:\n  pull_request:\npermissions:\n  contents: read\njobs:\n  verify:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1\n      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.1.0\n        with:\n          node-version: 24\n          package-manager-cache: false\n      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1\n        with:\n          version: 10.0.0\n      - run: pnpm install --frozen-lockfile\n      - run: pnpm check\n" },
    { path: "README.md", content: "# " + name + "\n\nGenerated with WA² Paved Path Node.js TypeScript API template v1.1.0.\n\n## Requirements\n\n- Node.js 24 or newer\n- pnpm 10.0.0 via Corepack\n\n## Setup\n\n```sh\ncorepack enable\npnpm install\npnpm check\npnpm dev\n```\n\nThe first pnpm install creates pnpm-lock.yaml. Commit it; CI and Docker use frozen installs and require it.\n\n## HTTP endpoints\n\n- GET / — service metadata\n- GET /healthz — liveness check\n\nConfigure HOST and PORT using .env.example. The service binds to 0.0.0.0 by default for container networking. Do not commit secrets.\n\n## Container\n\nAfter generating and committing pnpm-lock.yaml, run docker build -t " + name + " . and docker run --rm -p 3000:3000 " + name + ".\n" }
  ]
}];
