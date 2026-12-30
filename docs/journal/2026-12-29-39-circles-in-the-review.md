# 2026-12-29 (39): circles, checked against staying in and the review

Follows the circles in (38).

- **Heads or sides stay in after a call from a circle**, as from a square. It already worked, because the engine dances it from the square the
  circle would make. `get-in.test.ts` now starts from all eight circles too.
- **The review marked the most ordinary ending there is as rough.** Allemande Left, Right and Left Grand, Promenade came out as 1¾ turns to the left or
  more without a rest, with or without a circle before it. The Grand and the Promenade were counted as turning, and so would circling be. They go
  round the whole set, which is a walk, so turns `turning.ts` calls round the "set" are left out of that count now. That's our judgment, not
  CALLERLAB's. Its own two examples in `flow.test.ts` come out as before.

**For Ryan:** there are eight circle buttons for Everyone from home, four amounts each way, so the list scrolls. `offered` in `offers.ts` is where to cut
them down.
