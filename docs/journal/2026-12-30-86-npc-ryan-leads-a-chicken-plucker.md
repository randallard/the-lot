# 2026-12-30 (86): NPC Ryan leads a Chicken Plucker

Ryan's new story: somebody who wants to learn calling is led through the page a part at a time, by a floating NPC Ryan who points, talks in a bubble, can
be thrown about, and goes away while they practise. His word on it: start with the Chicken Plucker, as callers have nearly always danced the moves
already; he's on the squares and music pages only; and he has the player's look here, while townage's NPC Ryan stays as he is.

- **`src/guide/plucker.ts`** is the lesson, with nothing drawn in it: the nine calls and what he says about each, what they're offered by themselves, what
  to call next from anywhere they can get to, and why an Allemande Left was wrong. There are two ways to get that wrong, and he tells them apart: it wasn't
  their corner, or it was, with the couples out of order.
- **`src/guide/fling.ts`** is how he flies, and **`Guide.tsx`** him and his bubble, moved from a frame loop. With reduced motion he's just there.
- **The page:** while he leads there's only the picture, the calls and a way out. He says hello to somebody with no chains, classes or voices kept, and
  again if they leave before he's done. After that he's in the settings. What they're offered goes through `offersNow`, as a class's moves do.

**Checked on the page:** led all the way round and home, home twice by themselves, a wrong Allemande explained and got home from, a nudge, and nobody met by
him who's been here before. The tests walk every place a learner can get to in six calls and find a way home from each.

**Not yet:** each move's own lesson, the set's picture and hints, music, voice, review, asking him questions, and the music page.
