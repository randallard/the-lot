# 2026-12-12 (3): three 0.187, and every figure needs a review pass

Ryan looked at Myco's grown figures in `#review2` (Star Thru myco-myco and myco-player, California Twirl and
Allemande Left myco-myco): *"there are issues with all those but they're not new - i don't think they were
perfect before either, will need to go through them all at some point so i think merge this pr and we'll move
forward with that in mind"*. So 10-31 (2)'s shoulder change and its re-bakes stand. He didn't say what the issues
were, so none are recorded per figure.

**three 0.183.2 → 0.187.0 merged** (#22, `f7a4e28`), the PR held for that look. Checked first in a side worktree:
1258 tests pass, `tsc -b` clean, and `#review2` Star Thru myco-myco draws the same at 0% on both versions. `#solve4`
plays and the game's first screen draws. Desktop Chromium only.

Two new console warnings, neither visible in the comparison:

- `PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`
- `THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.` Nothing in `src/` uses it
  directly, so it probably comes from react-three-fiber.

The 25 "synchronously unmount a root" errors from (1) are still there on 0.187.

## Next

1. Star Thru keyframes on ryan × 2 in `#review2` (10-29 (5)): Ryan poses and exports, then all 25 couples re-bake.
2. A voice run on the phone, in noise (10-30).
3. Later, not scheduled: the review pass over every figure and couple, with the 29 `it.fails` tests as a starting list.
