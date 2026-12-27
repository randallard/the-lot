# 2026-12-27 (2): the hand that spun

(Entry 1 for today is the habit layer, written on tenx.)

Ryan tried Solve on ember × 2. The arm twitch he saw first is in the October bake, from before `untwist`: worst
jerk 44.7 cm there, 8.1 cm solved afresh. Then, on the new solve: *"almost perfect, the belle's arm still twists on its
axis though, or maybe it's just the hand"*.

It was the hand. A bake says where a forearm points, not how it's turned about its own length, and `applyToRigs`
filled that in with the shortest turn from hanging down. Near straight up that's a coin toss: a small swing spins
the hand right round. On ember × 2, solved without keyframes, the belle's left hand turned about 550° over the call.

- **`sampleBaked` now carries each palm along with its forearm** (`carriedPalms`, `baked-tracks.ts`) and writes it as the
  hand's roll. That hand turns 7° now. It's worked out when a bake is drawn, so all 177 have it and none are re-baked.
- **Both ends are drawn as before.** A hand is a flattened sphere, the same after a half turn, so what's left over is
  never more than a quarter turn, and that's eased out over the call.
- **Checked on every bake:** no hand turns about its forearm by more than 1° in 1/400 of a call.

*Worst arm jerk* couldn't see this: it follows where the hand is, not which way it's turned.

## Then the forearm

Ryan, on that: *"the hand is fixed but i can see the arm twisting since its polygons are set low"*. Ember's forearm has three
sides, so its turn shows, and only the hand had been carried. The forearm is carried now too (`<d>.forearm-<side>.turn`,
which only `applyBaked` draws). It can't share the hand's roll: a half turn shows on three sides, and it would have jumped at
the end of the call. What's left over goes by its own number of sides, so ember's is never more than 60°, eased over the call.
The two checks, no spin and both ends as before, cover forearms on every bake as well.

Not covered: *play: my keyframes*, which blends his keyframes itself, and the four-dancer floor.

`tsc -b`, lint, the build and the tests pass (1,459, with 29 expected failures and 3 skipped). Ryan has seen the hand and says
it's fixed. He hasn't seen the forearm yet.
