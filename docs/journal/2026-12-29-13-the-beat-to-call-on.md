# 2026-12-29 (13): the beat to call on

Ryan, once calling by voice worked on his phone: *"i like the timer but can you add a highlighted tick that's on the right beat for the next call can you see where each call is ready for the next one?"*

Yes: every call's length is known. So one mark in the row is tall now: **the beat to start saying the next call on.** It swells while its beat lasts. Once a call's been taken and is waiting, it's a mark like the rest, because there's nothing to say yet.

- **Where it is** (`src/voice/when-to-call.ts`, pure): back from the end by two beats to say it, the phone's lag (this voice's own, if it's been taught), and the pause before a call is taken. That was where the gold started, but rounded to the nearest beat; it's rounded early now.
- **Usually four from the end:** beat 7 of a Square Thru 4's 10, beat 5 of a Swing Thru's 8, beat 1 of a 4-beat Run. Sooner for a slower phone.

**Checked** in a test browser, calling on each mark with two beats to say it and 0.4 s of lag: the dancers went straight from Heads Square Thru 4 to Swing Thru to Boys Run. After Boys Run they stood 0.1 s before Bend the Line. A property checks that a call started on the mark is taken in time whenever the call it's in is long enough. 1,597 tests, types and lint pass.

**There's little to spare:** 0.05 to 0.1 s in that run. A long name takes more than two beats, so after a 4-beat call they'll sometimes stop for a moment. If Ryan finds that, the mark can move a beat sooner, or the wait can be shorter.

The marks still run on a CSS timer at a fixed tempo. That has to change with the band.
