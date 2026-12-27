# Stance review — 2026-12-26
- Reviewer: Claude, for Ryan
- Previous: [2026-11-01](2026-11-01-stance-review.md)

Run on the day's compliance review ([compliance 2026-12-26](../compliance/2026-12-26.md)), which
found it 55 days old (issue #40). What's new since 11-01: ADRs 0071–0077, ADRs 1018–1025 from the
template, eslint 10, vite 8, pnpm 12, the `openapi.yaml` and `api lint` job, and Renovate. Template
ADRs 1026–1036 are being adopted on the same branch as this record.

## Checked

1. **Promotion conditions, ADRs 0071–0077** (the 11-01 review covered 0001–0070; its results for
   those still hold, rechecked below where a fact can settle them):
   - **ADR-0072** (accessibility lint waits for ESLint 10 support): `npm view
     eslint-plugin-jsx-a11y@latest` is 6.10.2, `peerDependencies.eslint` `^3 … || ^9`. **Not met.**
   - **ADR-0073** (rung 3 is fast-check on the reducers): no seeded test has missed a bug since.
     **Unchanged.** README `:166` still claims provable-lite, and CI enforces it.
   - **ADR-0074** (`#review` and `App.tsx` wait for reducers): the work hasn't reached either screen.
     `#review2` has its reducer (`src/dance/review2-session.ts` with a property test). **Unchanged.**
   - **ADR-0075** (react-hooks 7.1, the wider ref boundary): no file restructured, no defect traced.
     **Unchanged.**
   - **ADR-0076** (the daily check): the schedule is paused (`daily-check.yml:11-16`) while the
     Railway servers are down and the game work is parked. **Unchanged.**
   - **ADR-0077** (Renovate on Monday mornings): **its promotion condition is met.** See finding 1.
   - ADR-0070's `scripts/` condition waits on the Star Thru question, which is today's dance work.
     ADR-0034 (a third square-one consumer): `grep -l '"square-one"' ~/Development/*/package.json`
     gives square-one and the-lot only. **Unchanged.**
2. **Claims against current sources.**
   - **The NPC model** (ADR-0006, `api/npc-chat.ts:91` `claude-haiku-4-5-20251001`). Anthropic's
     model-deprecations page (platform.claude.com, fetched today): `| claude-haiku-4-5-20251001 |
     Active | N/A | Not sooner than October 15, 2026 |`. That date has passed, but no deprecation
     notice exists, and the page promises "at least 60 days' notice before retirement".
     `claude-haiku-5-5` is Active, not sooner than 2027-10-07. **The trigger (a notice) hasn't
     fired. Stays deferred.**
   - **ADR-1010** (TypeScript 6 until the lint gate supports 7): `typescript-eslint` peers
     `typescript >=4.8.4 <6.1.0`; `typescript@latest` is 7.1.2. **Still blocked.** The template's
     TypeScript 7 trial (oxlint and tsgolint, before 2027-01-15) is tracked in template-propagation.
3. **Config against the tool's baseline.** `pnpm-workspace.yaml` unchanged since 11-01 (1440,
   `no-downgrade`, `blockExoticSubdeps: true`, `allowBuilds`). **New:** pnpm 12.31 (square-one runs it)
   warns that `auditConfig` is deprecated and pnpm 13 won't read it: "move its `ignoreGhsas` to
   `audit.ignore`". the-lot's `pnpm-workspace.yaml:132` has `auditConfig.ignoreGhsas: []`. See
   finding 3.
4. **Advisories.** `pnpm audit`: "No known vulnerabilities found". No ignores in either scanner.
   The minimatch fix went in with ADR-1025 (#44).
5. **Rigor tier.** provable-lite, claimed and enforced. Nothing in the dance core yet wants a proof.
6. **Template drift.** ADRs 1000–1025 match the template byte for byte. **1026–1035** (Python) and
   **1036** (no behaviour-analysing scanner yet; from cycle-in's copy, since the template's GitHub
   `main` `d655db7` doesn't carry it yet) are adopted on this branch, with ADR-1034's ladder sentence
   in `project-conventions` and ADR-1036's question in `stance-review`, as cycle-in did (`d5481d2`,
   `a10b638`). The template's Python CI jobs aren't copied: they skip without `pyproject.toml`.
   **ADR-1036's question:** no compromise reached a version range this project uses since 11-01.
7. **Last review's deferrals.** All four actions landed: ADR-1018, pnpm 12, ADR-1019 (`openapi.yaml`,
   `api lint`), and eslint 10 with the minimatch ignore retired (ADR-0075). vite 8 merged (#32,
   12-04) and vitest 5 with it. The NPC model stays deferred (item 2).
8. **Package-manager majors.** `npm view pnpm version`: 12.31.0. pnpm 13 is at `13.0.0-alpha.0`
   (2026-12-11), not released. **Nothing to evaluate yet**; finding 3 is the prep for it.
9. **HTTP API standard.** `.spectral/api-standards.lock` is at `v0.1.0`, still the only
   `randallard/api-standards` tag. The one `overrides` entry (`.spectral.yaml:7-11`, `#/paths`, a
   single same-deploy client) still holds. **Spectral is pinned at 6.17.0** (`ci.yml:209`); the
   latest release is v6.17.1 (2026-11-06). Renovate doesn't see this pin (an env var). See finding 4.

Also current, not stances: Renovate holds three 0.188, vite 8.4.6, vitest 5.1.2, eslint 10.17,
plugin-react 6.4.0, OSV-Scanner action v2.8.1 and fast-check 5 (see finding 1).

## Findings

1. **ADR-0077's window lets about two updates a week through.** The Dependency Dashboard lists 15
   updates "Awaiting Schedule". Renovate's PRs since the window began: 2 created 12-07, none 12-14,
   2 created 12-21 (#45, #46, at 04:58 Pacific). Renovate's docs: `prHourlyLimit` defaults to **2**
   ("Rate limit PRs to maximum x created per hour"), `config:recommended` doesn't change it, and
   `schedule` governs branch creation. So each window opens at most a couple of PRs per Renovate
   run. square-one, with no window, merged 19 updates in the same fortnight. ADR-0077's promotion
   condition reads "if a weekly window lets an update wait long enough to matter": OSV-Scanner
   v2.8.x and two weeks of vite patches are waiting.
2. ADRs 0072, 0073–0076, 1010 and the NPC model: **checked, unchanged.**
3. **`auditConfig` must move to `audit.ignore` before pnpm 13.** It's empty here, so nothing is
   lost today, but pnpm 13 would silently stop reading an ignore added later, and the two-scanner
   rule would break without a sound. It's a template question first (the template's
   `pnpm-workspace.yaml` carries the same key), then here and in square-one.
4. **Spectral 6.17.0 → 6.17.1**, by hand (version and SHA-256 together, `ci.yml:184-186`).

## Actions

None applied. These are proposals for Ryan.

- **A new ADR, 0078, for the Renovate window (Ryan's call).** Options:
  - (a) **Recommended:** keep the Monday window and `vercel.json`, and set `"prHourlyLimit": 0`, so
    one run opens every waiting PR; automerge then works through them on the up-to-date rule.
    0077 stands; 0078 adds one setting to it.
  - (b) Drop the schedule and keep only `vercel.json`'s `deploymentEnabled: false` (square-one's
    shape). That supersedes 0077's schedule half.
  - (c) Keep everything and click "Create all awaiting schedule PRs" when it matters. No ADR, but
    the trickle continues.
- **Template first, then here:** `auditConfig.ignoreGhsas` → `audit.ignore` (finding 3). Raise it in
  template-propagation.
- **Spectral 6.17.1** in `ci.yml` (finding 4), with the release's checksum.
- **Deferred:** the NPC model, until a deprecation notice for `claude-haiku-4-5-20251001`.
  TypeScript 7, until typescript-eslint accepts it or the template's trial says otherwise.
  fast-check 5 (a major): square-one's #57 fails type-aware lint (`no-unsafe-*` on unresolved
  fast-check types), so it's evaluated there first.
- Next review: 30 days (2027-01-25), or sooner if Anthropic posts that notice, typescript-eslint
  accepts TypeScript 7, or pnpm 13 is released.
