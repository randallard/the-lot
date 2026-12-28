# 2026-12-28 (4) — squares of eight

Ryan asked for squares, and for people arriving, chatting and squaring up while the solves run. This is the first part: a square.

## What there is

- **`square-set.ts`** (pure): where eight dancers of any size stand, and a 12-beat figure. Two beats in, four of Star Thru with the dancer opposite, four home
  passing right shoulders, two standing. The heads, then the sides. The Star Thru is the engine's path for that pair. **The walk in and the walk home
  are the-lot's**, because square-one has no path from a static square yet.
- **Sizes come from the bodies.** Partners stand their own handhold apart. The gap between the two dancing pairs and the distance to the middle
  open 10 cm at a time until nobody comes within 20 cm of touching anyone they aren't dancing with (partners may stand closer).
- **`#squares`**: one to five squares, on one beat. The floor holds at home until every pair in the next figure is solved, the heads' first. That's the
  wait squaring up and greeting will fill.
- Arms rise out of a hang in the beat before the call and drop in the beat after (`blendPoses`).

## Checked

- Six made-up squares in tests: nobody's body touches anyone else's, nobody jumps. The pair in the call is left out, since they pass under their arch.
- With the real solves for the five squares the page opens with: all 20 pairs inside Ryan's line, a solve moves nobody more than 10 cm off the path,
  and the closest two bodies are 4 cm apart (partners standing at home).
- Headless: five squares were ready 1.8 s after they were asked for, no page errors in what was looked at. Frame rate not measured there (software drawing); the
  phone is the test.

## Next

- Ryan on his phone: the walk, and 40 dancers' smoothness.
- Squaring up from the edge, with watchers. Greetings. The arrival.

## Later the same day

- Ryan tried it on his phone: *"all looks great!"*
- With two squares, the headless browser drew one of the floor's two huge triangles over the dancers. The floor is 20 × 20 tiles now, and it's gone.
