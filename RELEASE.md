# Releasing @runplane/runplane-sdk

1. Bump `version` in package.json and add a CHANGELOG entry.
2. Merge to main.
3. GitHub → Actions → "Publish SDK to npm" → Run workflow. Run once with dry_run = true, then with dry_run = false.

Publishing uses npm trusted publishing (OIDC) with provenance. No npm token is stored anywhere.
