# ADR-0078: Renovate opens every waiting PR in its Monday window, with no hourly limit
- Status: Accepted
- Date: 2026-12-26
- Deciders: Ryan ("Yes", 2026-12-26, to `prHourlyLimit: 0` as proposed by Claude in the
  [2026-12-26 stance review](../reviews/2026-12-26-stance-review.md))

## Context
[ADR-0077](0077-renovate-stays-off-the-vercel-build-quota.md) runs Renovate on Monday mornings,
2:00 to 7:59 Pacific. Its promotion condition is "if a weekly window lets an update wait long enough
to matter". On 2026-12-26 it had: the Dependency Dashboard listed 15 updates "Awaiting Schedule",
OSV-Scanner v2.8.x and two weeks of vite patches among them. Renovate's PRs since the window began
were 2 on 12-07, none on 12-14 and 2 on 12-21 (#45, #46). square-one, with no window, merged 19
updates in the same fortnight.

The cause is Renovate's rate limit. Its docs (configuration options, Renovate 45.55): `prHourlyLimit`
defaults to **2**, "Rate limit PRs to maximum x created per hour. 0 means no limit", and
`config:recommended` doesn't change it. The hosted app runs on its own cadence, often once inside the
window, so each Monday opens about two PRs, and the rest wait another week.

## Decision
`renovate.json` sets `"prHourlyLimit": 0`. Everything else in ADR-0077 stands: the Monday window,
the timezone, and no Vercel previews for `renovate/**`. One run in the window opens every waiting
PR, up to `prConcurrentLimit`, which stays at its default of 10. Automerge then works through them
one at a time on `main`'s up-to-date rule.

## Alternatives considered
- **Drop the schedule and keep only `vercel.json`'s `deploymentEnabled: false`**, square-one's
  shape. That alone keeps Renovate off the build quota, but Ryan chose a fixed window in 0077, and
  this keeps it.
- **Click "Create all awaiting schedule PRs" on the Dashboard when it matters.** No config change,
  but the trickle stays the default and depends on someone noticing.
- **Raise `prConcurrentLimit` too.** Ten open PRs already means ten rebases per merge round on GitHub
  Actions. Start at the default, and raise it only if the window still doesn't clear.

## Consequences
- A Monday run can open up to ten PRs at once. Each is CI on GitHub Actions (no Vercel builds, per
  0077), and each merge sends the rest back for a rebase inside the window.
- If more than ten updates wait, the rest open on the next run in the same window, or the next
  Monday.
- This doesn't supersede ADR-0077. It adds one setting to it.
- This is project config, not template policy: the template has no schedule, so its default rate
  limit has nothing to squeeze.
- Promotion condition: if the Dashboard still shows updates waiting more than one window, raise
  `prConcurrentLimit` or drop the schedule, in a new ADR.
