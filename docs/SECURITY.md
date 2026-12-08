# Security model

## Generator guarantees

- Project names are allowlisted lowercase package names; separators and traversal syntax are rejected.
- Template paths must be canonical relative POSIX paths. Absolute paths, dot segments, Windows separators, duplicates, and file/directory collisions are rejected before writes begin.
- The output parent is canonicalized with realpath; a destination symlink is rejected even when --force is supplied.
- Generation takes place in a fresh sibling staging directory. Files are created exclusively, and the completed directory is renamed into place only after all writes succeed.
- Replacements move the old directory to a same-filesystem backup before promoting the completed staging directory. If promotion fails, the old directory is restored.
- Existing destinations are never replaced unless the caller explicitly supplies --force.
- The CLI makes no network requests and does not collect source code, environment values, or credentials.

## Limitations and operator guidance

This protects against ordinary symlink/path traversal mistakes and avoids exposing partially generated project trees. It is not a defense against a hostile local process racing filesystem mutations in the same output directory. Run scaffolding in a directory controlled by the invoking user.

Generated templates contain no secrets. Review generated dependencies and CI actions before production use. The initial template is a minimal HTTP example, not a fully hardened API framework.

## Release controls

- CI uses a committed pnpm lockfile and frozen installs.
- CI runs typecheck, unit tests, build, generated-project integration checks, and a production dependency audit.
- npm publishing is tag-triggered and requests OIDC provenance. Configure npm trusted publishing for this exact repository and workflow before creating a release tag.
- Verify package ownership and the @wa2 npm scope before publishing.
- Pin GitHub Actions to reviewed full commit SHAs before treating this workflow as a hardened supply-chain boundary.
