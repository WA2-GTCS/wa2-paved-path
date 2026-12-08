# Architecture

Paved Path is a standalone, local-first Node.js CLI with no database, hosted backend, telemetry, or runtime dependencies.

- CLI parser: dependency-free command interface.
- Template registry: stable IDs and explicit template versions.
- Manifest validator: rejects duplicate, absolute, traversal, and malformed paths.
- Generator: canonicalizes output parent, stages files privately, and publishes with same-filesystem rename.
- Verification: Node built-in test runner covers generator, CLI, and generated service.

Node.js 22+ and native ESM minimize dependency and supply-chain risk. The package is distributed through npm as @wa2/paved-path. GitHub Actions performs clean npm ci, syntax checks, tests, and package dry-run.

Generation occurs in a unique staging directory under the resolved output parent. A successful rename publishes the complete directory in one filesystem operation. Forced replacement first renames the old directory to a same-parent backup and restores it if publication fails. Symlink and non-directory targets are rejected.
