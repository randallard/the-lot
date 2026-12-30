# 2026-12-29 (36): the searches, off the main thread

(35) is the other chat's. This follows (34).

**Seen on the page now:** the promenade after a Right and Left Grand, the star on the strip and in the saved chain, and four of the new calls
through a tidal wave and out again. All in a phone-sized headless browser. Still not tried: a real phone, a real microphone.

**The freezes.** Counting the calls to an Allemande Left, the way home and the hints all ran on the main thread, and the first had to walk every kind
of set. Now one worker does them, newest question first (`src/dance/ways.ts`, `ways.worker.ts`, `use-found.ts`). Whether an Allemande Left
is next is still worked out on the spot, because the gold button needs it. The way home is worked out ahead. If the worker can't start or
dies, the main thread answers.

With the page's speed cut to a quarter, the longest freeze:

| | before | now |
|---|---|---|
| Hint | 222 ms | none over 50 |
| Tapping a set | 441 to 755 ms | none over 50 |
| Loading and five calls | 735 ms | 324 ms |

The sets come up after about 160 ms and the ways after 200 to 370. The worker wasn't slowed for this, so a phone will take longer over
those, but the floor keeps moving. One run each.

**Next:** the 324 ms while it loads; Ryan tries the page; the other chat's tags.
