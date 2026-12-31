# 2026-12-30 (94): NPC Ryan teaches the picture, and a move at a time

Ryan: carry on from where the first lesson stops, after they've got home twice by themselves. Two more steps of the plan, both on `#squares`.

**The set's picture** (`src/guide/picture.ts`). He says what the squares, circles and points are, and that an Allemande Left wants everyone in sequence and
everyone with their corner. Then he calls a few and stops, and they say whether it's time. Three right with the words beside the picture, then two from the
picture alone. The first one he shows has their corners and is out of sequence, which is the one people fall for. He only stops in an Eight Chain Thru,
where those two things are exactly when it's right; a survey of every set in a Chicken Plucker says so.

**A move at a time** (`src/guide/moves.ts`): Square Thru, Right and Left Thru, Dive Thru, Pass Thru. He says what it's for and sets them up, they call it, he says
what it did, and they take them home; then the next way of calling it. Then home with it by themselves, two different ways.

- **Everything he says a call does is checked** against square-one in `tour.test.ts`: who they end up with, the sequence, and where it leaves them.
- **They only have the calls they've met,** and always the one he'd call next, so nobody's stuck.
- **His own way home.** The page's search will use an Allemande Left as just another move, and the first try had him suggest one when they hadn't their
  corners. A new search (`lesson` in `ways.ts`) goes to a right Allemande Left, or straight home if that's as near.
- **What he says goes beside him,** under the picture. The first try covered the picture he was talking about.
- **A menu for somebody who's met him:** where they'd got to, the Chicken Plucker, the picture, or one move at a time. How far they are is kept on the device.

**Checked on the page:** the picture lesson with every answer right and with one wrong, all four moves to the end, a wrong Allemande in the middle of one, and
coming back after a reload.

**Next:** music, then calling out loud, then review. After that, more moves.
