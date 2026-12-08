# WA² Paved Path

**Service Scaffolding · Developer Platform Engineering**

Paved Path is a local-first CLI for repeatable, secure-by-default service generation.

## Requirements
- Node.js 22.9 or newer
- npm 10 or newer (zero external dependencies)

## Install (after npm publication)

```bash
npm install --global @wa2/paved-path
paved-path list
paved-path create orders-api --template node-api --directory .
```

## Development
```bash
npm ci
npm test
npm run check
node src/cli.mjs list
node src/cli.mjs create orders-api --template node-api --directory .
```

## CLI
```bash
paved-path list
paved-path create orders-api --template node-api --directory .
paved-path create orders-api --dry-run
paved-path create orders-api --force
```

The initial template produces a dependency-free Node.js HTTP service, health endpoint, integration test, Dockerfile, and environment example.

## Security
- Strict project-name allowlist.
- Manifest validation rejects absolute paths, traversal, and duplicate paths.
- Output root is canonicalized with realpath.
- Destination symlinks and non-directory targets are rejected, including with --force.
- Files are written into a private staging directory and published through same-filesystem rename.
- Forced replacement uses a rollback backup.
- No telemetry, network calls, credential collection, or generated secrets.

## Release status
Version 0.1.0 is an engineering candidate. CI, package publication, and registry installation must pass before this is described as a production release.
