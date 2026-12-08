# Delivery roadmap

## Implemented in 0.2.0 release candidate
- [x] TypeScript CLI and template registry
- [x] Node.js API template
- [x] Project-name and template-path validation
- [x] Destination symlink rejection
- [x] Staged generation and rollback-aware replacement
- [x] Unit tests for path safety and replacement behaviour
- [x] Generated-service install, test, build, and HTTP integration verifier
- [x] Package tarball verification in an isolated consumer prefix (install, CLI version, template listing, generated-project smoke test)
- [x] CI workflow for lockfile generation/validation and frozen installs
- [x] Tag-triggered npm provenance release workflow

## Release gates still requiring external verification
- [x] Hardening-branch and pull-request CI pass with immutable action pins (runs #66, #68, #69)
- [x] Lockfile committed and validated with frozen installation
- [ ] npm @wa2 scope ownership and trusted publisher configuration verified (requires npm account-side setup)
- [x] GitHub Actions pinned to immutable commit SHAs
- [ ] Published package installed and smoke-tested from npm (blocked on npm trusted publisher setup)

## Subsequent product development
- [ ] Add Fastify, Next.js, Python/FastAPI, and worker templates
- [ ] Add template manifest checksums and explicit template compatibility metadata
- [ ] Add Windows/macOS/Linux CI matrix
- [ ] Add release notes automation and SBOM publication
