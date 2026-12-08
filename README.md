# WA² Paved Path

**Service Scaffolding · Developer Platform Engineering**

Paved Path is a CLI-first service scaffolding tool for repeatable, secure-by-default engineering workflows. This repository is the first delivery target in the WA² Core Projects initiative.

## Current implementation

- TypeScript CLI foundation
- Versioned template metadata
- Node.js API starter template
- Safe project-name and output-path validation
- Dry-run support
- Unit tests for core generation behaviour

This is an active implementation repository, not yet a production release. Package publication, CI execution, security scanning, and deployment are not yet verified.

## Requirements

- Node.js 24+
- pnpm 10+

## Development

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm dev -- list
pnpm dev -- create orders-api --template node-api --directory . --dry-run
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)

## Principles

- Local-first generation; no hidden network requests.
- Safe names and output paths.
- No silent overwrites.
- No secrets in generated templates.
- Independently versioned templates.
- Reproducible builds and transparent validation.

## License

MIT.
