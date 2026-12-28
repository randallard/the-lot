# 2026-12-28 (3) — How fast on the phone

#54 is merged (`86cf094`). The live floor is next, and its first question is speed on the phone, so that's timed before the rest is built.
Branch `star-thru-live`, uncommitted.

## Built

- **`star-thru-quick.ts`:** the library, packed (325 couples, 1 MB, 0.7 MB compressed), the nearest three, 300 steps from each, the cheapest kept,
  and whether it's inside Ryan's line. `star-thru-quick.worker.ts` runs it off the main thread.
- **`scripts/whole-move/star-thru-library.ts`** solves the library and packs it (5 minutes on 24 processes).
- **`#time`** (dev server only): five couples on one worker, then twenty on two, on four, and on four with twice the steps, while a couple
  dances. It shows the times and the floor's frame rate, and sends them to `~/Downloads/townage-timing-*.json`.
- **`all-bakes.ts`:** the list of every bake moved out of `baked-tracks.ts`. The worker had carried all of them: 9.2 MB, now 1.2.

## On this machine

Headless Chromium, phone-size page: twenty couples in 2.6 s on two workers, 1.7 s on four, 3.2 s on four with twice the steps. First
couple in 0.3 to 0.7 s. 60 frames a second throughout. 18 of 20 inside his line at either length.

## On his iPhone

Over the tailnet the dev server's page barely loaded (more than 250 files, nothing compressed), so he ran a packed copy.

| | all | first couple | floor |
|---|---|---|---|
| 5 couples, 1 worker | 0.8 s | 0.2 s | 60 fps |
| 20 couples, 2 workers | 1.9 s | 0.3 s | 60 fps |
| 20 couples, 4 workers | 1.8 s | 0.5 s | 59 fps, one 37 ms frame |
| 20 couples, 4 workers, 600 steps | 3.0 s | 0.8 s | 60 fps |

Fast enough. Two workers and 300 steps.

## On the floor

- **`quick-floor.ts`:** a couple with no Star Thru bake is asked for once, worked out in one of two workers, and remembered while the page is
  open. A worker quiet for 12 s is replaced; a couple gets two tries. Outside his line, the floor's own pose stays.
- **`DanceFloor`** draws the answer from the start of the next call, so nobody jumps mid-move and the dance isn't started again.
- **`#live`:** 1, 4 or 20 made-up couples, and a button for new ones. Not limited to the dev server, so a Vercel preview has it.
- **Which answer:** on 120 more unseen couples the cheapest of three passed 98. The solver's cost and his line don't always agree, so it now
  takes the cheapest that passes (102), and three more starts if none does (108). Nine of the first 22 misses were on clip, all within about a centimetre
  of a line that's only the worst he's seen and passed, so some may look fine to him.

Headless, four couples hold 60 fps. Twenty held 34 to 39 with software drawing, so that number needs his phone.

## Arms that never moved

Ryan, on `#live`: *"The floors pose seems to be no arm movement"*. The floor has never had a Star Thru pose of its own, so the fallback was
arms hanging. Now every couple gets their best answer, inside his line or not, and `none` is only for one that couldn't be worked out. On
`#live` a couple waits until theirs is ready, and a ring marks any outside his line. Real dancers arrive before the call, so theirs should
be ready by then; a call that comes sooner still starts without arms.

## Next

1. Ryan tries `#live` on his phone: does it look right, does it switch cleanly, and how smooth are 20 couples?
2. He judges the ringed ones, to see whether his line is too strict.
3. The other calls: a library and a quick solve each. Then the spoken call driving the floor.
