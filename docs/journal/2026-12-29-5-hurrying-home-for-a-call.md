# 2026-12-29 (5): Hurrying home for a call

Ryan: *"we really need to get the squares moving as soon as theres a call - if more time is needed to solve then that's ok but a dancer should hustle back to their spot and do the call when its called"*. On `#squares`, the first call used to wait for every greeting, chat and wave in every square, and 1.2 s more. Now it cuts them short. Branch `last-arms`, work in progress: Ryan hasn't seen it, and it isn't on GitHub.

- **`hurried` (`party.ts`), `hurryHome` (`squaring-up.ts`):** from wherever they are, everybody not in their place goes there at about 2.8 m/s, twice a stroll, round each other as before. Hands let go from where they'd got to, talk tails off, and no new greeting or wave starts.
- **They stand still in 0.3 s,** not 0.6, while the last one's getting there. The breath before it is gone.
- **Any call does it,** through `add` in `SquaresScene.tsx`: a button, or the voice once that's in.

| Squares | Called at once | A tenth of the way in | Halfway |
|---|---|---|---|
| 1 | 3.9 s, was 37 | 3.1, was 33 | 2.0, was 19 |
| 3 | 8.0, was 45 | 6.5, was 40 | 2.2, was 23 |
| 5 | 10.5, was 52 | 9.3, was 46 | 2.4, was 26 |

Averages of 6 evenings, or 3 with five squares. Nobody stuck, overlapping or jumping; 81 ms at most to work out here, not timed on a phone. On `live-next`, a call 2 s in was being danced 4 s later.

**Still waits:** all the squares start together, so they wait for the last dancer in the hall, and a Star Thru waits for its arms in every square. A square that comes in while there's calling still joins from home only. Somebody hurrying doesn't look out for one of those on its way in, if both happen at once.

**California Twirl, decided:** when a couple keeps hold (ADR-0028's one half), their arms stretch so that the hands stay together. Ryan, 12-29: yes. Not built yet.
