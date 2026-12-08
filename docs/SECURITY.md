# Security

- Project names use a strict allowlist.
- Template paths reject absolute paths, drive prefixes, empty segments, dot segments, and duplicates.
- Output parent is canonicalized with realpath.
- Symlink and non-directory destinations are rejected, including when force is requested.
- A private staging directory and restrictive file permissions are used.
- Files are created exclusively; no pre-existing staging path is followed.
- Publication uses same-filesystem rename with rollback backup for forced replacement.
- No telemetry, network requests, credentials, or generated secrets.
- CI uses read-only repository permissions and zero third-party package dependencies.

Before stable publication, review GitHub Actions references, enable secret scanning/dependabot, generate an SBOM, and configure npm trusted publishing/provenance.
