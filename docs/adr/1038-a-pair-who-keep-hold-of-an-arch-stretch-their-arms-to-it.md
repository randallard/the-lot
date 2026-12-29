# ADR-1038: A pair who keep hold of an arch stretch their arms as far as it takes
- Status: Accepted
- Date: 2026-12-29
- Deciders: Ryan, Claude
- Extends: [ADR-0028](0028-an-arch-a-pair-cannot-make-is-accommodated-two-ways.md)

## Context
[ADR-0028](0028-an-arch-a-pair-cannot-make-is-accommodated-two-ways.md) gives a pair who can't make an arch two ways to manage, at even
odds: reshape and keep hold, or let go. It also says what a reshape can't do. A torso can bring one dancer's hand over the other's head, but
nobody's own hand over their own head, and then the hold "breaks by the remainder".

On the shipped cast that was one pair in a few. On the squares, where every dancer is made up, it's nearly everybody: of the belles measured,
8% can get a hand over their own head (journal [12-29 (1)](../journal/2026-12-29-1-right-and-left-thru.md)). So the half who were meant to keep hold would mostly end with their hands apart, and
the two ways would look like one.

Ryan had already passed stretched arms by eye for a Star Thru ([ADR-1037](1037-a-held-arm-in-a-solved-star-thru-bends-and-stretches-evenly.md)). Asked whether they stretch here too when a couple keeps hold, so
that the hands stay together: yes (journal [12-29 (5)](../journal/2026-12-29-5-hurrying-home-for-a-call.md)).

## Decision
When a pair draw the way that keeps hold, their torsos reshape as ADR-0028 has it, and **their arms stretch for whatever's left, so their
hands stay together.** There's no length past which they let go: letting go is the other way, and it's drawn, not fallen back on.

## Alternatives considered
- **Let the hold break by the remainder,** as ADR-0028 had it. Then for most made-up couples both ways end with the hands apart.
- **Stretch only as far as Ryan passed for a Star Thru** (3.2 times), and let go past that. Tried first for Box the Gnat and Dive Thru: three
  pairs in four let go, and one arch in sixteen stood. It made letting go the fallback, which ADR-0028 rules out.
- **Stretch the arms and leave the torsos.** Arms come out longer than they need to be, and it drops the half of ADR-0028 Ryan asked for.

## Consequences
- Every arch has a pair who might keep it, whoever they are, so a Dive Thru can look like one.
- Some arms are drawn very long, for a small dancer reaching over a tall one. How the reach is shared between torsos and arms is a matter for
  the eye, and lives in the code and the journal, not here.
- An arm that long can brush a head on its way. The drawing keeps that as small as it can, and it isn't always nothing.
- A pair who can reach as they are still just do: nobody draws for an arch they can make.

**Promotion condition:** if Ryan finds the longest arms wrong on screen, a limit is a new decision, and it has to say what the pair does past
it without making letting go the default.
