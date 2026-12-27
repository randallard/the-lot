# 2026-12-26 (5): solving from the phone

Ryan: *"the goal here is to create a smooth and efficient flow for either me or a model or both working
together to find the right look … so we don't have to rely on you"*. Until now a pose went to the dev machine
and someone ran a script. On the phone, `#review2` now has **Solve**:

- **Torso change**, 0–100% of what the couple's bake uses, kept per couple. 100% leaves the torsos free. It's a
  steep cost rather than a wall, so a solve sits up to 2 cm past it.
- **Solve** steers by the couple's keyframes. With unkept dials it keeps them as a keyframe first, and says so.
  Four seeds run in workers (`solveInWorkers`, built 10-26 and unused until now): 2.7 s in desktop Chromium. Not
  timed on a phone.
- **Before / After** switches the floor between the bake and the new solve, with both sets of numbers. While
  the sheet is open no keyframe is drawn on top, so what shows is what the solve came up with.
- Solves stay in the tab over a reload. Nothing here changes a bake; that's **keep or toss**, next.

`star-thru-solve.ts` is the whole of it, and `bake-star-thru.ts` now goes through it too (`--torso=50` is the
dial). Sprout → ember re-baked through it came out byte for byte the same.

Only Star Thru so far.

**Ryan's first go.** *"i don't see the solve button so i sent it"*. It was only in the portrait layout, and a phone
turned sideways gets the desktop one, which may be why. Both have it now. What he sent was torso lengths, set by hand: sprout 62.5 cm and ember
64.5 cm as drawn, near beat 2.1. In body height that's +54 and −100 cm where the bake had +72 and −131: 75% for both.

- **A torso length he sets now steers the solve** (`growOf`, `Move.growTargets`), as the arm dials do. Lean, facing and
  floor position still don't.
- A keyframe holds only its own moment: with his alone the torsos were back at full change by beat 2.6. So sprout →
  ember is re-baked with `--torso=75` and his keyframes: +54 / −99 cm throughout, stretch 3.67 → 4.23, hands 9.3 → 10.3 cm.
- The dial starts at the bake's own share, so solving again doesn't quietly undo it.

**The stutter.** Ryan, on that bake: *"almost perfect but there's a weird stutter of her arm between 2.79 and 3.03"*. The
belle's elbow swung 10 cm out and 27 cm back in a tenth of a beat. The solver smooths an arm's angles, and hers had
drifted past straight up: raise 215°, toward −51° is the arm at 145°, 129°. The only way back was over the top. Every seed
did it, and more smoothing didn't help.

- **`untwist`** writes the angles the short way round and **`solveUntwisted`** carries on from there, twice. Same
  keyframes, same 75%: cost 2303 → 605, stretch 4.23 → 3.48, hands 10.3 → 8.6 cm. The Solve button and
  `bake-star-thru.ts` use it. `solve` itself hasn't changed, so the other scripts haven't either.
- **Worst arm jerk** is a new line in the comparison: how far a held elbow or hand turns off its line in one
  sample. This bake went from 44 to 15 cm, and what's left is the drop to his ending. Nothing measured this before.
- **The other 24 have it too**, more or less. Solved afresh (2 seeds, not written), 17 had less jerk; the worst were ember × 2 45 → 11,
  myco → ember 44 → 15, player → ember 44 → 14, ryan → ember 44 → 10, ember → player 34 → 5. But ryan → sprout got worse
  (10 → 34, and clips 4.2 cm), as did sprout → ryan (19 → 36), so each wants a look. None are re-baked.
- A solve kept in the tab is dropped once its couple is re-baked, or it would hide the new bake.

**Correction to (4):** sprout → ember's hands are 9.3 cm too far apart as they join, not 8.9. 8.9 was before
`steadyHold`.
