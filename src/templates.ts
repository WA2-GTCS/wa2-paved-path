export interface TemplateFile { path: string; content: string }
export interface ProjectTemplate { id: string; title: string; description: string; version: string; files: (name: string) => TemplateFile[] }

export const templates: ProjectTemplate[] = [{
  id: "node-api",
  title: "Node.js TypeScript API",
  description: "Minimal HTTP API with health checks, tests, Docker and CI.",
  version: "1.0.0",
  files: (name) => [
    { path: "package.json", content: JSON.stringify({
      name, version: "1.0.0", private: true, type: "module", packageManager: "pnpm@10.0.0",
      scripts: { dev: "tsx watch src/index.ts", build: "tsc -p tsconfig.json", start: "node dist/index.js", test: "vitest run", typecheck: "tsc --noEmit" },
      engines: { node: ">=24" },
      devDependencies: { "@types/node": "^24.0.0", tsx: "^4.20.0", typescript: "^5.9.0", vitest: "^3.2.0" }
    }, null, 2) + "\n" },
    { path: "tsconfig.json", content: JSON.stringify({
      compilerOptions: { target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext", outDir: "dist", rootDir: "src", strict: true, noUncheckedIndexedAccess: true, exactOptionalPropertyTypes: true, skipLibCheck: true },
      include: ["src/**/*.ts"]
    }, null, 2) + "\n" },
    { path: "src/index.ts", content: 'import { createServer } from "node:http";\nconst port = Number(process.env.PORT ?? 3000);\nconst server = createServer((req, res) => { res.setHeader("content-type", "application/json; charset=utf-8"); if (req.url === "/healthz") { res.writeHead(200).end(JSON.stringify({ status: "ok" })); return; } res.writeHead(200).end(JSON.stringify({ service: ' + JSON.stringify(name) + ', message: "Service is running" })); });\nserver.listen(port, "127.0.0.1");\nfor (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.close(() => process.exit(0)));\n' },
    { path: "src/index.test.ts", content: 'import { describe, it, expect } from "vitest";\ndescribe("generated service metadata", () => { it("uses a valid service name", () => expect(' + JSON.stringify(name) + ').toMatch(/^[a-z0-9][a-z0-9-]*$/)); });\n' },
    { path: ".env.example", content: "PORT=3000\n" },
    { path: ".gitignore", content: "node_modules/\ndist/\ncoverage/\n.env\n.env.*\n!.env.example\n" },
    { path: "Dockerfile", content: "FROM node:24-alpine AS build\nWORKDIR /app\nRUN corepack enable\nCOPY . .\nRUN pnpm install --no-frozen-lockfile && pnpm build\nFROM node:24-alpine\nENV NODE_ENV=production\nWORKDIR /app\nCOPY --from=build /app/package.json ./\nCOPY --from=build /app/dist ./dist\nUSER node\nEXPOSE 3000\nCMD [\"node\",\"dist/index.js\"]\n" },
    { path: ".github/workflows/ci.yml", content: "name: Generated service CI\non: [push, pull_request]\njobs:\n  verify:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: pnpm/action-setup@v4\n        with:\n          version: 10\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 24\n      - run: pnpm install --no-frozen-lockfile\n      - run: pnpm check\n" },
    { path: "README.md", content: "# " + name + "\n\nGenerated with WA² Paved Path node-api template v1.0.0.\n\nRun pnpm install && pnpm dev. Endpoints: GET / and GET /healthz. Configure .env from .env.example; never commit secrets.\n" }
  ]
}];

export function getTemplate(id: string) { return templates.find((template) => template.id === id); }
