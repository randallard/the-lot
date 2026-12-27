# 2026-12-26 (1): compliance and stance review; ADRs 1026–1036 inherited

The compliance review ([note](../compliance/2026-12-26.md)) found 3 gaps: the stance review 55 days old (#40),
template ADRs 1026–1035 not taken, and the 12-12 (3) docs uncommitted. Ryan: *"Let's work through all the gaps
now"*. All three are closed on the `compliance-2026-12-26` branch:

- **ADRs 1026–1035** (the template's Python standards) copied from the template's GitHub `main` (`d655db7`),
  and **ADR-1036** (no behaviour-analysing scanner yet) from cycle-in's copy, since the mirror doesn't carry it
  yet. ADR-1034's ladder sentence goes into `project-conventions` and ADR-1036's question into `stance-review`,
  the way cycle-in took them (`d5481d2`, `a10b638`). The Python CI jobs aren't copied: they skip without a
  `pyproject.toml`, so they'd only be noise here.
- **The stance review** ([2026-12-26](../reviews/2026-12-26-stance-review.md)). The finding that matters:
  ADR-0077's Monday window lets about two Renovate updates through a week. Renovate's `prHourlyLimit`
  defaults to 2, and 15 updates are waiting. That meets 0077's promotion condition. A new ADR is proposed,
  and Ryan decides. Also: `auditConfig` must move to `audit.ignore` before pnpm 13 (template first), and
  Spectral 6.17.0 → 6.17.1. The NPC model and TypeScript 7 stay deferred.
- **The 12-12 (3) docs** go in with this PR.

Ryan, on the stance review's Renovate finding: *"Yes"* to the recommendation. [ADR-0078](../adr/0078-renovate-opens-every-waiting-pr-in-its-window.md)
sets `prHourlyLimit: 0` in `renovate.json`, and ADR-0077's window stands. The first Monday after the merge
(2026-12-28) should open the waiting PRs, up to ten. Check the Dependency Dashboard after it.

**Spectral 6.17.0 → 6.17.1** (the stance review's finding 4), on the same branch. The release's
`spectral-linux-x64` digest from the GitHub API, `0196c722…60bb35`, matches a local `sha256sum` of the
download, and 6.17.1 lints `openapi.yaml` clean with `--fail-severity=warn`. Published 2026-11-06, so well past
the one-day gate. This is also the downstream proof the template's mirror procedure waits for before it
bumps its own Spectral pin (template-propagation, 12-16).

**`auditConfig` → `audit.ignore`** (Ryan: *"Add the key"*). pnpm 12.31 warns that pnpm 13 won't read
`auditConfig`. In a scratch project with a known critical advisory, `audit.ignore` was honored on both pnpm 12.16.1
and 12.31.0, with no warning. The list is still empty here, so nothing changes in behavior; `osv-scanner.toml`'s
comment names the new key. The template's `project-conventions` two-scanner line still says `auditConfig.ignoreGhsas`.
It changes in the template first (from the other machine, which holds unpushed template work), then comes here.
