# Release procedure

1. Confirm CI is green on the release commit.
2. Confirm @wa2/paved-path is owned by the intended WA² npm organization/account.
3. Configure npm trusted publishing for this GitHub repository and .github/workflows/release.yml.
4. Review the changelog, package contents, dependency audit, and generated-project integration output.
5. Update the package version using SemVer and commit the change.
6. Create an annotated tag matching the package version, for example v0.2.0.
7. Confirm the tag-triggered workflow publishes with provenance.
8. Install the published version in a clean temporary directory and verify paved-path --version, paved-path list, and a generated service.
9. Record the npm package URL, provenance attestation, workflow run, and release commit.

Do not create a release tag until npm trusted publishing and package ownership have been verified.
