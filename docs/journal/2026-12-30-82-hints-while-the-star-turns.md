# 2026-12-30 (82): hints while the star turns

The turning star (81) is merged onto `lessons`. Looked at on the page, three things were wrong round it, and are put right:

- **The hints blinked every quarter,** and one that had been tapped open would have shut, as each quarter was a new place to ask from. How far it is
  to an Allemande Left, and which sets are nearer, are the same from all four, so they're asked from where the star was when they got there
  (`asTheyCame`), and `add` works a call out again from where they are when it's picked.
- **In a thar, a hint tapped open had no calls under it.** This one is live, since `v0.21.0`. The ways were looked for on the charts, and a thar isn't
  on them. With nothing there, the first call is now anything legal. Only the two thars were like that.
- **A call worked out again wasn't known to the voice,** which remembers what it picked, if it was taken back or given on the beat. `asPicked` says
  which it was.

**Checked:** on the page, the words and an open hint stay as they are while the star goes round; a hint's call is danced from where they'd got to; and
five squares turn, Slip the Clutch and get home. A call said at the very moment of a quarter is only tested, as there's no real microphone here.
