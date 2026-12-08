# Security

- Allowlist validation for project names.
- Resolve and contain output paths beneath selected output directory.
- Refuse existing destination directories unless --force is explicit.
- No telemetry, network calls, credential collection, or generated secrets.
- Generated environment file contains only a port setting.
- Generated container uses the non-root node user.

Before publishing: add dependency and secret scanning, pin CI actions to reviewed immutable SHAs, generate an SBOM, and configure npm trusted publishing/provenance.
