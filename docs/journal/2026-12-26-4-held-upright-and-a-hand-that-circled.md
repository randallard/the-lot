# 2026-12-26 (4): `#review2` held upright, and a hand that circled

## The phone layout

Ryan: *"I'd like to be able to hold the phone in portrait and easily do what we need to do"*. On a narrow
upright screen `#review2` lays itself out for one thumb (`Review2Phone.tsx`): the dancers on top, then dials
you drag from where they are, a body strip to pick a part, the timeline, transport, and a bottom row for the
couple, the view and Send. Same session, reducer and actions as the desktop screen, which hasn't changed. Ryan:
*"I like the new layout"*.

## Sprout → ember's handhold, beats 2.79 to 3.0

Ryan: *"her hand does a full rotation around his through his wrist"*, then a snap to 3.00. Three causes:

- **The snap** was the new timeline catching on named moments during a drag. Only a tap catches now.
- **Between samples**, `sampleBaked` blended raise and toward separately. Near straight up that sends the
  elbow the long way round, and the hand up to 19 cm off a hold that was right at both samples. 29 of the 177
  bakes strayed over 3 cm. `mixArm` swings the elbow the short way and takes the hand straight, for every bake.
- **In the solve**, nothing says which side of his hand hers is on, so it circled about two turns.
  `steadyHold` averages that direction over neighbouring samples and leaves the midpoint and elbows alone.
  `bake-star-thru.ts` applies it; so far only sprout → ember is re-baked with it.

It moved the ending a little off his beat-4 keyframe: the belle's left forearm is 7° and 6.5 cm from what he
dialled, where (3) had it within 2° and about 1 cm. Still open there: hands 8.9 cm apart as they join
(about beat 2.0) and an arm at 3.7×.

## How much torso a Star Thru needs

Ryan: *"the torsos are probably skewed twice as much as they need to be"*. He asked in August for "a little
more than necessary"; the solver has no such rule, and sprout → ember's belle shrinks 131 cm, the editor's limit.
`try-grow-cap.ts` caps the change at a share of the uncapped one (4 seeds, 10 couples). At half:

| couple | worst stretch | hands (cm) |
|---|---|---|
| ember × 2 | 1.46 → 1.58 | 1.0 → 1.0 |
| ryan → ember | 2.42 → 2.54 | 1.0 → 1.0 |
| player → ember | 2.73 → 3.27 | 1.5 → 1.0 |
| ryan × 2 | 1.74 → 2.38 | 1.9 → 2.2 |
| sprout → ember | 3.69 → 5.34 | 8.9 → 15.0 |

So it's a choice per couple, not one new weight. **Next:** a Solve button and a torso-change dial in `#review2`,
then keeping the versions he likes as examples for the model, which only knows the twirl and whose dataset
isn't in the repo.

Checked: `tsc -b`, lint, 1,268 passed / 29 expected-fail / 3 skipped, build, and the posing loop and the
2.7–3.02 drag in headless Chromium at phone size.
