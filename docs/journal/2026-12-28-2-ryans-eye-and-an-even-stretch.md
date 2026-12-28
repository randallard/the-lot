# 2026-12-28 (2): Ryan's eye, and an even stretch

Ryan judged the eight couples of [12-28 (1)](2026-12-28-1-star-thru-on-bodies-nobody-solved.md) on `#judge`, not knowing how they measured.
**Seven fine, one almost.** Fine included three my line had failed: jerk 33 cm (2008), clip 6.3 cm (2025) and 2.0 cm (1041), hands 7.1 cm (1014).

On the eighth (2029, the forearm at 4.1× its length): *"I'd really like the upper arm and the forearm to stretch the same amount. This
looks like the forearm stretched did all the stretching and the upper arm isn't stretching at all."*

## The line, moved to his eye

Clip to 6.3 cm, hands to 7.2 cm, jerk to 33 cm, stretch to 3.2×. Each limit is the worst one couple he passed, so it's a first guess. On the
96 unseen couples, nearest 3 + 600: **46 of 48** like the library and **38 of 48** far from it (was 37 and 27). At 300 steps, 46 and 37, so
**half the polish is enough**: about 0.25 s a couple. A full solve gets 44 and 35.

## Why the forearm took it all

On purpose: since 10-28 (12) the solver costs an upper arm past its length at ten clips, to match `pose-rules`' length rule. The floor's own
reach buys forearm too ([ADR-0048](../adr/0048-a-pair-reach-with-the-forearm.md)).

**`Move.evenStretch`** (`whole-move.ts`) puts a cost on the difference between the two segments' stretch, in place of that limit. Off
unless set, so no solve or bake changes. The gradient test runs with it too. Nearest 3 + 600, before → even (at 200):

| couple | worst stretch | hands apart (cm) | jerk (cm) |
|---|---|---|---|
| 2029 | 4.1 → 3.1× | 4.8 → 3.9 | 15 → 16 |
| 1044 | 3.1 → 1.9× | 1.8 → 1.0 | 20 → 12 |
| 1014 | 3.1 → 2.0× | 7.1 → 3.5 | 10 → 10 |
| 2008 | 2.6 → 2.0× | 2.8 → 2.5 | 33 → 19 |
| sprout → ember, no keyframes | 3.0 → 1.8× | 7.6 → 3.0 | 11 → 10 |
| myco × 2 | 3.8 → 2.9× | 4.8 → 4.2 | 16 → 16 |

The upper arm still isn't drawn (ADR-0017): a longer one shows as a shorter forearm further from the shoulder.

## And a bent elbow

Ryan, on 2029 with the even stretch, at beat 2.17: *"The gap is fine here in this first screenshot but it seems like there's no elbow
bend"*. True of all six: the beau's arm is within a few degrees of straight until about beat 2.4, in the kept bakes too. Nothing asked for a bend.

**`Move.elbowBend`** (`whole-move.ts`): the least a held arm bends, and the weight on falling short. Off unless set, and in the gradient
test. It covers the reach before the hands join too: 2029 doesn't join until beat 2.9, so the first try, joined arms only, missed what he saw.
At weight 3000 every held arm keeps to it within 2°. It's nearly free up to 40°: hands at most 0.7 cm further apart, stretch at most 0.16× more.
At 55° the worst is 1.1 cm and 0.34×.

`#judge` now has the six couples with the even stretch and four bends to flip between: straight, slight (25°), medium (40°), strong (55°).
An answer records which was showing.

## His answer: strong, on all six

So 55° is the bend. Four fine, two almost:

- **2029:** *"The end of the forearm stays way far away when it should be getting closer with the bend"*. His arm was stretched to 126 cm
  from beat 0, reaching for a partner 2 m off. **`Move.reachStretch`** costs a held arm's stretch while they're only reaching, easing off over
  the last beat before they join. Without the easing the arm had to stretch all at once, and the hands missed by up to 12 cm.
- **sprout → ember, beat 2.56:** *"the bell's arm is way too far behind her … her arm can stay in front of her body if only just a couple bits
  over her head"*. Her hand went 37 cm behind her shoulder from beat 2.2 to 3.6, and four of the other five belles' went behind too.
  **`Move.handForward`** keeps a held hand forward of its shoulder.

Both are off unless set, and in the gradient test. With `reachStretch` 60, `handForward` 0.1 m at 3000, `evenStretch` 200 and `elbowBend` 55° at 3000:

| couple | his arm at beat 0 (× built) | her hand, furthest back (cm) | hands apart (cm) | worst stretch |
|---|---|---|---|---|
| 2029 | 1.79 → 1.18 | −7 → +9 | 5.0 → 5.4 | 3.5 → 3.5 |
| sprout → ember | 1.17 → 1.05 | −38 → +8 | 3.4 → 3.4 | 1.8 → 2.1 |
| 1044 | 1.27 → 1.07 | −32 → +9 | 1.0 → 1.2 | 2.0 → 2.1 |
| 1014 | 1.28 → 1.06 | −36 → +8 | 3.5 → 3.7 | 2.0 → 2.3 |
| 2008 | 1.66 → 1.13 | −22 → +9 | 2.4 → 3.8 | 2.0 → 2.0 |
| myco × 2 | 1.86 → 1.13 | −16 → +6 | 5.2 → 6.4 | 3.1 → 3.1 |

`#judge` has the six again: last time, and new.

## His hand was too high

New on all six: 1044, 1014 and 2008 fine, three almost.

- **2029:** *"Beaus hand goes way higher than necessary now"*. 78 cm over her crown at beat 2.1. `Move.over` (the held hands clear her head)
  applied while he was still reaching, so his body grew taller to lift a hand nobody held yet. Applied only from the join, it's 14 cm.
- **myco × 2:** *"the arms could stretch a little to make it better"*. `reachStretch` 60 was too stiff: 20 gives his arm 1.29× at beat 0, and 6
  gives 1.54×, against 1.13×. The same fix takes his hand from 88 cm over her crown to 20 cm under it at beat 2.1, before they join.
- **sprout → ember:** *"Not sure this is improved but its passable"*. `handForward` had lifted the hands, 55 cm over her crown against 23
  before. 3 cm forward instead of 10 brings the worst stretch from 2.11 to 1.85, but the hands only to 52.

Hands apart and jerk are the same or better on all six. `#judge` has last time, new (20) and more stretch (6). The later `over` is set in the
probe only (`work/square-dance-planning/probes/star-thru-any-body/high.ts`); `starThruMove` still has it from the reach.

## All six fine, and the rules are on

2029: *"This looks great. I'm not sure there's any difference between new and more stretch."* On myco × 2 he picked New but asked *"can the arm
stretch a little bit on this?"*, so `reachStretch` is 6 (more stretch) for everyone. The gap between their hands at beat 2.1 is where they
stand, not arm length: 123 cm at 6, still 121 with no limit at all.

`starThruMove` now sets `HELD_ARM` ([ADR-1037](../adr/1037-a-held-arm-in-a-solved-star-thru-bends-and-stretches-evenly.md)) and asks for the
hands over her head only from the join. So `#review2`'s Solve button and `bake-star-thru.ts` use both. No bake is changed.

- **His keyframes still hold.** Sprout → ember with his six: within 4° and 2 cm, hands 9.1 → 2.6 cm apart, stretch 3.98 → 2.19. Ember × 2 is
  about the same as before. Measured, not saved.
- **The library solved again:** 421 couples, 5 minutes on 24 processes. Unseen couples inside his line, best of three starts:

| | like the library (48) | far from it (48) |
|---|---|---|
| 300 steps | 43 (was 46) | 36 (was 37) |
| 600 steps | 43 (was 46) | 40 (was 38) |
| full solve | 38 (was 44) | 30 (was 35) |

  The line was drawn on the old look, and too much stretch is still the usual miss. 600 steps is worth having if the time allows. The full solve
  here is two tries; the button does four. Times (0.3 to 0.6 s a couple) were taken with 16 running at once.

`pose-rules`' length rule stays as it is: a long upper arm is still stretched, and ADR-1037 says why that's all right here.

## Solve stuck on his phone

Ryan tapped Solve on sprout → ember and it sat at "Solving…" with an empty bar. The same solve takes under 8 s in a headless phone-size page.
No worker had reported at all, and `solveInWorkers` waited forever for one that neither answers nor errors. Why his didn't answer isn't
known: iOS stopping it during an app switch, or its files not loading over the phone's connection, would both look like this. Now a worker
quiet for 12 s with the page on screen is replaced once, and after that the page says the solve didn't finish. He solved it on his phone after that, and it finished.

**He kept sprout → ember**, with four of his keyframes: stretch 3.98 → 1.97, hands 9.0 → 2.7 cm apart, jerk 15.4 → 13.4 cm. It's the first bake
with the new look.

## Next

1. The live floor: the library in the repo, lookup, polish from three starts in workers, checked against his line, the floor's own pose as the
   fallback. Time it on the phone. The library isn't committed anywhere: `probes/star-thru-any-body/data.ts` in the planning notes makes it.
2. Ryan solves ember × 2 again on `#review2` if he wants the new look on it, and keeps or tosses.
