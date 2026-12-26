# 2026-12-26 (2): fast-check 5, and a loop that kept unkept edits

fast-check 5.0.1 (a major, so manual under ADR-1023), done ahead of Renovate's PR, which waits for the Monday
window. square-one did the same today (#57). Two of 5.0.0's breaking changes reach us: the default import is gone
(PR#7307), so `import * as fc from "fast-check"` in the three test files; and `fc.assert` is declared
`Promise<void>`, so an un-awaited property can pass before it runs. All 16 calls are now `await`ed in `async`
tests. The rest don't reach us: ESM only (we're ESM), TypeScript ≥5.7 (6.0.3), Node ≥22.12 (26).

**The property tests then found a real bug in `#review2`'s reducer.** "Unkept edits belong to the moment the
playhead is on" failed about one run in ten: step to 0.1, nudge `head.yaw`, then `loop`; the playhead went to 0
and the edits stayed pinned at 0.1. `loop` never went through `leave()`, which `seek` uses to drop unkept edits
with a notice. In the app, `loop` is dispatched 250 ms after the floor reaches the end (`Review2Scene.tsx:579`),
so a pause and a dial change in that gap would strand them. It predates fast-check 5: the generator just reaches
that sequence rarely. The fix is `...leave(s, 0, s.scope)` in the `loop` case, plus an example test of the exact
sequence. It failed before the fix and passes after; the property then passed 40 runs in a row.

Checked: `tsc -b`, lint (0 warnings), 1,259 passed / 29 expected-fail / 3 skipped, build. Ryan: *"Commit and pr
auto merge"*.
