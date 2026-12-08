# WA² Paved Path

**Service Scaffolding · Developer Platform Engineering**

Paved Path is a local-first CLI for repeatable, secure-by-default service scaffolding. It is the first delivery target in the WA² Core Projects initiative.

## Current release candidate

- Package version: **0.2.0** (unreleased)
- Runtime: Node.js 24+
- Package manager: pnpm 10
- CLI: TypeScript, Commander, Clack
- Initial template: Node.js TypeScript HTTP service

## Capabilities

- Interactive and non-interactive project creation.
- Versioned template metadata.
- Canonical template-path validation and project-name allowlisting.
- Destination symlink rejection.
- Staged file generation; incomplete output is not promoted into place.
- Explicit --force replacement with rollback-aware directory promotion.
- Dry-run support.
- Generated service includes health endpoint, unit test, Dockerfile, and CI workflow.
- No telemetry, hidden network calls, or secret collection.

## Development

Requirements: Node.js 24+ and pnpm 10.

    pnpm install --frozen-lockfile
    pnpm check
    pnpm dev -- list
    pnpm dev -- create orders-api --template node-api --directory . --dry-run

The generated-project integration test installs the generated service's dependencies, runs its tests and build, starts it, and verifies its HTTP endpoints:

    pnpm test:integration

## Documentation

- Architecture: docs/ARCHITECTURE.md
- Security model: docs/SECURITY.md
- Release procedure: docs/RELEASE.md
- Delivery roadmap: docs/ROADMAP.md
- Changelog: CHANGELOG.md

## Publishing

The package is prepared for public npm publishing as @wa2/paved-path. This change does not publish it. Before tagging a release, verify npm scope ownership and configure npm trusted publishing for this repository and the release workflow.

## License

MIT.
