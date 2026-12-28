# ADR-1037: A held arm in a solved Star Thru bends, stretches evenly and stays in front
- Status: Accepted
- Date: 2026-12-28
- Deciders: Ryan, Claude
- Extends: [ADR-0048](0048-a-pair-reach-with-the-forearm.md)

## Context
[ADR-0048](0048-a-pair-reach-with-the-forearm.md) has a pair reach with the forearm. That decision is about the engine's own poses, where the
forearm is the segment that widens the stance. The whole-move solver took the same habit: it capped the upper arm at its built length, so a
held arm that had to be longer was all forearm. Nothing told it an elbow bends, so it drew the leading arm almost straight.

A viewer can't see the upper arm ([ADR-0017](0017-an-arm-is-two-segments-with-a-pinned-shoulder.md)), which makes this look like a free choice.
It isn't: Ryan, judging made-up couples without being told what to look for, saw the forearm doing all the stretching, the missing elbow
bend, and a hand trailing behind its owner.

## Decision
In a solved Star Thru, a held arm keeps to one look, `HELD_ARM` in `src/dance/whole-move-star-thru.ts`:

- the upper arm and forearm stretch by the same proportion;
- the elbow bends at least 55°;
- it stretches little while the two only reach for each other, and freely from the last beat before they join;
- the hand stays in front of its own shoulder.

The amounts are Ryan's picks by eye. They're costs, not walls: clearance and his keyframes can still win.

## Alternatives considered
- **Keep the forearm-only reach.** Its reason was the engine's stance width, which the solver doesn't cut from the arm.
- **A smaller bend** (none, 25°, 40°). He had all four side by side and picked the strongest on all six couples.
- **No limit on stretch while reaching.** One beau's arm started the call at 1.8 times its length, for a partner two metres away.
- **Every solved figure at once.** Only Star Thru has been judged.

## Consequences
- The engine's own poses still follow ADR-0048, and `pose-rules`' length rule still calls a long upper arm stretched. That's true of a solved
  arm too, now by design.
- Bakes made before this keep their old look until they're solved again, so the two looks stand side by side for a while.
- Hands stay a little further apart on the hardest bodies than a straight arm would leave them.

**Promotion condition:** when a second figure has been judged with these amounts, decide whether they belong to every held arm.
