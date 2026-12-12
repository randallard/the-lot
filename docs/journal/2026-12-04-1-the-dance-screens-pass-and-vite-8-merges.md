# 2026-12-04 (1): the dance screens pass in the browser; vite 8 merges

## The dance half of the 11-01 list, in desktop Chromium

Run through the Chrome extension against Ryan's dev server (vite 7, before #32). No console errors
on any screen.

| Screen | Item | Result |
|---|---|---|
| `#review` | ratings load | ✅ "5 of 900 rated", the floor draws |
| `#review` | "clear" | ✅ rated a cell, cleared it, count 6 → 5; `townage-dance-review` byte-identical to a backup taken first |
| `#solve4` | the solved floor, all four dancers | ✅ solved in 3.3 s, Right and Left Thru plays |
| `#review2` | top panel remembered | ✅ collapsed, reloaded, still collapsed |
| `#review2` | opacity remembered | ✅ card at 0.4, reloaded, back at 0.4 (both then restored to open / 1) |
| `#voice-test` | "save to dev machine" | ✅ wrote `~/Downloads/voice-test-….json` (test file deleted) |

Two notes, neither a regression:

- The screen is chosen once, at load (`src/main.tsx`). Changing the hash from `#review` to
  `#solve4` keeps the review screen until a reload.
- The first click on a dancer straight after a `#review2` reload once didn't open the body-part
  card; the second did. Possibly a click before the scene was ready. Seen once.

Not covered: speech itself (no microphone run), the phone, and judging poses.

## #32 merged

Ryan: *"Merge #32"*. It had gone stale against `main`:

- **A lock conflict.** `main` merged into the branch (no force-push, as #36 did), `package.json`
  merged clean, and the lock was re-resolved from `main`'s with `pnpm install --lockfile-only`.
- **`pnpm audit` red, on `main` too.** 22 advisories published since `main`'s last green run on
  11-30: cross-spawn (1 critical, via eslint and drei → cross-env) and tar (20, via
  license-checker → @npmcli, fixed only in tar 8). Two bounded overrides in
  `pnpm-workspace.yaml`, `"cross-spawn@7": ">=7.1.0 <8"` and `"tar@7": ">=8.0.2 <9"`, both
  dev-path. Locally: lint clean, 1258 passed / 29 expected fail, build, license check, audit clean.

All 8 required checks green; merged as `e1d46dd`. The "rate limited" Vercel failure first seen on the
PR was stale: it was on the PR's original commit (`006d084`, 11-22 21:17 UTC, the day the quota
burned). Today's previews (`9ff777a`, `0b8a6c2`) and production (`a8bec3f`) all built, so ADR-0077
is holding, and Vercel has not lapsed with Railway.
`main` now has vite 8.3.8 and @vitejs/plugin-react 6.3.0.

Renovate followed up on its own within minutes: it closed #28 (vite 8) as covered, and rebased #26
onto plugin-react 6.3.1 and auto-merged it (`a8bec3f`, CI green). So `main` is at plugin-react 6.3.1.

## Next

1. **`pnpm install` in this checkout and restart the dev server.** The running server was started
   on vite 7.
2. **The vite 8 playtest** promised on 11-22: the same four screens again, on vite 8.
3. Then Myco's grown figures in `#review2` (10-31 (2)).
