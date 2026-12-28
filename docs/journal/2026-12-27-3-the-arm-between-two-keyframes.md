# 2026-12-27 (3): the arm between two keyframes

Ryan kept sprout → ember, but: *"it still has a stutter where i see the keyframe im not sure the best way to set those maybe -
right around 2.54 and 2.75 there's a little bounce of her arm"*.

His keyframes were fine. Two of them set her raised left forearm's heading: −49° at beat 2.17 and −39° at 2.84. A keyframe
pulled only at its own moment, and left alone the solver has that forearm near −120°. So between the two it sprang back and
out again: −49°, −91° at 2.5, −47° at 2.9.

Solved again from the same keyframes and the same 75% torso change (numbers are her hand's jerk over beats 2.3 to 2.8, cm):

| | heading at 2.5 | worst hand jerk |
|---|---|---|
| as kept | −91° | 6.5 |
| without the 2.84 keyframe | −113° | 5.8 |
| without either | −120° | 6.2 |
| both, held between | −50° | 2.2 |

- **`heldBetween`** (`star-thru-solve.ts`): where two keyframes within a beat set the same dial, the samples between pull
  toward the line from one to the other, at 0.3 of a keyframe's weight. Angles go the short way round. The Solve button and
  `bake-star-thru.ts` both go through it.
- **Within a beat only.** His next heading is 71° at the very end, 1.16 beats later, and the arm gets there the other way round.
- All four seeds hold it. Stretch (3.98), hands (9 cm) and clip (0) are as before. *Worst arm jerk* stays at 15 cm: it's at the
  join and the ending, so it doesn't show this bounce.

The kept bake isn't changed: Ryan solves again on the phone, compares, and keeps or tosses.

**Setting keyframes:** two on the same dial within a beat hold the arm between them; one alone is a moment's nudge, and the
arm comes back from it.
