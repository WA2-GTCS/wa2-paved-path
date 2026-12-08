# Architecture

Paved Path is an independent, local-first CLI. Generation does not upload source, environment values, or credentials.

## Components
- CLI: Commander parsing and Clack interactive prompts.
- Template registry: stable IDs, versions, deterministic file manifests.
- Generator: validates names and resolved output paths, then writes files.
- Generated service: minimal Node.js HTTP API, health endpoint, test, Dockerfile, and GitHub Actions CI.

## Stack
TypeScript, Node.js 24+, pnpm, Commander, Clack, Vitest, GitHub Actions.

## Evolution
Add Fastify, Next.js, Python/FastAPI and worker templates as separately versioned packs. Remote templates require integrity verification, pinned versions, and a trust model.
