# 2026-12-28 (6) — shaking hands

Ryan on the walk home: *"looks great like strolling"*. #57 (squaring up) is merged. Now, once people are home, one or two in a square go round and shake hands with up to three
others each, then come back. The heads' call waits for them; "Skip" doesn't.

## How

- **Who** (`greeting.ts`): everyone is a hugger, a handshaker, a waver, or keeps to themselves, and two people do the *lesser* of what each likes (consent is the
  receiver's, planning ADR-0010). There are no hugs yet, so two huggers shake hands. Never your own partner.
- **Where hands meet** is a contact move (ADR-0016), authored as `handshakeMove` with the fist bump's rules: right to right, at the height between their elbows, nearer
  whoever reaches less far. New here: an elbow that bends (back when the arm hangs, down when it reaches), in the same dials as everything on this floor.
- **How far apart:** far enough that the noses `Dancer` draws keep 16 cm of air. Without that they stood nose to nose. Arms too short for it are drawn longer; past
  twice their length the two don't shake (8% of 600 pairs).
- **The going round** is the same walk, with somebody at the end of it. The one being greeted turns to whoever is coming, and is greeted by one at a time.
- A wave isn't given if either of the two is shaking hands or away then.

## Checked

- 300 pairs in tests: palms together all through the shake, arms start and end hanging, nothing jumps.
- 200 made-up evenings: everyone gets back, nobody touches. Three handshakes a square is typical, six the most; 79 of 600 squares have none.
- From "Square up" to the call, median: 18.6 s for one square, 25.6 s for five (31.3 s the longest).
- Looked at close up in four pairs, matched, tall with short, wide, and the most stretched; and one square from start to finish.

## Next

- Ryan on his phone: the handshake, and whether 20 to 25 s is too long. Then hugs. Then the arrival.

## Later the same day: the etiquette, and hugs

Ryan, on the version above: *"typically beau will handshake for beau and hug for belle, belle hug both, either might just handshake both, but never just one of a couple and ignore the
other - sometimes they might run out of time but most people if they go to shake hands or hug they'll go around the whole square and chat a little with each couple in turn - ... it
usually works out to just one person per square will be the one to go around and the others stay in place and wave across if anything to the other couples"*.

So this replaces who greets whom, above:

- **One person a square** goes round (one square in ten has nobody). Couple by couple, one way round: greet both, chat 1.6 to 3.2 s, next couple, home.
- **A beau** shakes hands with the beau and hugs the belle; **a belle** hugs both; three in ten shake hands with everyone.
- **Both or neither.** Someone who'd rather not hug gets a handshake (14%). If either of a couple would rather not be touched (4% of dancers), the couple gets a chat and
  nobody is touched. The stretch limit on handshakes is gone, since it could leave one of a couple out; the most in 400 pairs is 2.5 times.
- **Out of time:** each square has 14 to 40 s from its last one home. A couple that's been started on is finished; the next isn't started.
- **The hug** (`hug`): as near as two bodies go without touching, each with the other 29° off to the same side, heads turned to look past. Each arm is
  tried at twelve places round the other's back and three ways for the elbow, and the one that clips and stretches least is kept: 0.13 ms a pair. Over 400 pairs,
  arms go 2 cm into a body at the median and 18 cm at the worst; the stretch is 1.4 times at the median and 3.2 at the worst.

Over 200 evenings (600 squares): 358 go right round with both greeted everywhere, 171 greet two couples, 10 one, 61 none. No standoffs, nobody walks through anybody.
**The first call is about 39 s after "Square up" for one square and 44 s for five** (50 s the longest).
