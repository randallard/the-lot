# 2026-12-28 (1): Star Thru on bodies nobody solved

The test from [12-27 (4)](2026-12-27-4-back-to-live-calling.md): does "nearest solve, then a short polish" hold for a move other than the
twirl, and for bodies unlike the stock five? Nothing in `src/` or the bakes changed.

**Method.** 325 couples solved as a library (the 25 stock, 300 `samplePair` blends), no keyframes, torsos free, 2 seeds of
`solveUntwisted`. Then 96 more held out: 48 blends like the library's, and 48 *far* ones (`blendBody` at `spread` 0.35: each dimension
±35%). Each held-out couple starts from its nearest in the library (`features`, standardised) or its nearest three, keeping the cheapest.
No couple was left out for being hard, unlike 10-26 (4).

**OK** here means no clip over 0.5 cm, held hands within 5 cm and worst arm jerk within 20 cm. These are my numbers, not Ryan's eye: the
sprout → ember he kept has hands 9 cm apart and wouldn't pass.

| | like the library (48) | far (48) | time per couple |
|---|---|---|---|
| full solve | 34 OK | 27 OK | about 9 s |
| nearest + 300 | 24 | 20 | 0.08 s |
| nearest 3 + 300 | 35 | 23 | 0.25 s |
| **nearest 3 + 600** | **37** | **27** | **0.5 s** |

- **Three starts matter more than a longer polish.** One start polished for 1000 steps gets 27 and 23.
- **From three starts, 600 steps does as well as the full solve**, at about a twentieth of the time. Median cost 1.12× and 1.07× the full one's.
- **What fails is mostly what the full solve fails too:** 14 of 48 and 21 of 48. Clipping remains in 6 and 12 of them. So the limit now
  is the move on those bodies, not the lookup.
- **Speed, estimated:** 20 couples is 5 s of work at 300 steps and 10 s at 600, on one desktop thread. Over 4 workers that's about 1.2 s
  and 2.5 s, and a call gives 1 to 2 s. Not timed in a browser or on a phone. A couple needs it once: after that it can be kept.
- Times were taken with 8 processes running. The paths take 1 to 2 ms a couple.

The scripts are in `work/square-dance-planning/probes/star-thru-any-body/`; the library takes a few minutes to make again on 24 processes.

## Next

1. Ryan looks at a few that pass and a few that fail, in `#review2`, to say whether OK is the right line.
2. The library in the repo, and lookup and polish (three starts, in workers) for a couple with no bake. Check the result and use the
   floor's own pose when it fails. Time it on the phone.
3. Solve a couple when the dancers arrive, not when the call comes, so the time matters less.
4. The bodies that fail even a full solve: a style that suits them, from his keyframes stored relative to the partner.

## `#judge`: eight of them for Ryan's eye

Ryan: *"Yes"* to eight made-up couples to judge. They're on their own page, `#judge` (`JudgeScene.tsx`, dev server only), not in `#review2`,
which is built round the 25 stock pairings. One couple at a time: play or scrub, then looks fine / almost / wrong and a note. **Send** writes
`~/Downloads/townage-judge-*.json` (format `townage-judge`). Nothing on the page says how a couple measured.

The key, for whoever reads the answers (**Ryan: judge first**). By sample number, "nearest 3 + 600":

| sample | my line | why |
|---|---|---|
| 1035, 2018 | OK | easily |
| 2029 | OK | just: hands 4.8 cm, stretch 4.1× |
| 1044 | OK | just: jerk 20 cm, stretch 3.1× |
| 1014 | not | hands 7.1 cm |
| 2008 | not | jerk 33 cm |
| 1041 | not | clip 2.0 cm |
| 2025 | not | clip 6.3 cm |

The set is `src/dance/judge/star-thru.json`, made by the probe's `judge.ts`.
