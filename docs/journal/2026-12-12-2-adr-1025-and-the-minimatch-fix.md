# 2026-12-12 (2): ADR-1025 from the template, and the minimatch fix

[ADR-1025](../adr/1025-security-fixes-wait-out-the-age-gate-by-default.md): a security fix waits out the
one-day age gate unless we're exposed and it's urgent. Ryan asked for a standard practice before any more
overrides went in, then: *"Draft - doublecheck for me, then commit"*.

**The fix here was a normal one** (the ADR's step 1). GHSA-3924-r96c-gp9w (low) is fixed in minimatch 11.0.10,
published 11-30. The existing `minimatch@10` override already allowed it, so only the lockfile moved: 11.0.9 →
11.0.12. 11.0.13 was hours old and the gate passed over it. No override or exemption was added.

Also taken: the two `project-conventions` bullets, and `vulnerabilityAlerts.minimumReleaseAge: "1 day"` in
`renovate.json`. That setting does nothing yet, because Dependabot alerts look to be off for this repo.

Checked locally against the published engine: lint, 1258 tests (29 expected fail), build, `pnpm audit`, registry
signatures, licences, docs hygiene. The OSV scan runs in CI.

## Next

1. Merge the PR. Renovate's #13, #34, #42 and #43 can then pass; #22 (three 0.187) waits for a playtest.
2. Back to the dance work: Myco's grown figures in `#review2`, and the noisy voice run.
