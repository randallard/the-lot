# 2026-12-27 (4): back to live calling

Ryan, about to work through Star Thru's couples: *"are we working towards the moves rendering for unknown body types fast enough
for live calling?"* The plan is. The couple-by-couple work only helps once it's connected to it, so that's the track now.
Track and order: `work/square-dance-planning/PROGRESS.md`.

## What's proven, and what isn't

- **Proven for the twirl only** ([10-26 (4)](2026-10-26-4-a-model-for-the-twirl.md)): the nearest solve and a 300-step polish was clean
  on 17 of 19 held-out couples, in 47 ms against 5.5 s. Those bodies were blends of the stock five, and only couples who could
  twirl cleanly as built counted (94 of 600 samples). It was measured before torsos could meet in the middle (10-27).
- **Not built:** the example library in the repo, the lookup and polish on the floor, voice driving the dancers.
- **Not carried between bodies:** a keyframe holds angles and lengths, not where a hand is relative to the partner.

## Star Thru solved afresh, no keyframes

All 25, best of 4 seeds, each at its bake's own torso share. Nothing written. Now → fresh, worst arm jerk in cm:

| Couples (beau → belle) | Result |
|---|---|
| ryan → ember 44 → 10, myco → ember 44 → 15, player → ember 44 → 14, ember → player 34 → 5, ryan → player 13 → 5, myco → player 20 → 6, ember → myco 31 → 15, myco → ryan 17 → 10, player → sprout 26 → 8 | better, no clipping |
| myco × 2 45 → 38, sprout → myco 41 → 36, sprout → player 28 → 26 | still jerky, and clip 1.1 to 1.7 cm; probably need keyframes |
| ryan → sprout 10 → 34, clip 0 → 4.2 cm | worse; leave its bake |
| ryan → myco 18 → 16, player → myco 14 → 19, player × 2 18 → 18 (hands 4.8 → 6.6 cm) | little or no gain |
| the rest | fine as they are, by the numbers |

They aren't being re-baked in bulk. Ryan's keyframes are for a move's style; the solver can make the examples itself.

## Next

1. Ryan taps Solve on sprout → ember and keeps it: the newest kept one (`063516564`) is from before `heldBetween`, bounce and all.
   He practices on ryan → ember, myco × 2 and ember → player too. Then commit `review2-keep`'s changes, by PR.
2. **Star Thru on made-up bodies:** solve a library from `samplePair` (`body-sample.ts`), hold some out, start each from its nearest
   (`twirl-model.ts`'s `features`; `solve`'s `init`), polish, and measure how many are clean and how long they take. `dataset.ts` and
   `train.ts` do this for the twirl only and need Star Thru's problem (`starThruProblem`). Include bodies further from the stock five,
   and count the couples that can't be solved cleanly at all instead of leaving them out.

**Later the same night:** Ryan solved sprout → ember again and kept it (`071251545`). Her forearm's heading stays between −44° and −52° from
beat 2.2 to 2.8. Committed with the rest on `review2-keep`, PR #53.
