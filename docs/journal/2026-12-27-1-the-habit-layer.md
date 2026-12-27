# 2026-12-27 (1) — the habit layer: a plan, and where it is

Docs only. No code, and nothing is built.

Ryan wants one more layer, shared with [cycle-in](https://rk-cycle-in.github.io/cycle-in/): the town teaches how to
**build a habit**. cycle-in keeps the record of what you did.

**The plan is `the-lot-game/habit-layer.md`**, in the `work` repo with the rest of the game planning. In short:

- **One pet.** It eats when you turn up, come back after a gap, or notice what got in the way. It can miss you. It never
  sickens, shrinks or dies.
- **NPCs who ask first, then pass you on.** Tell Ryan you'd like to learn an instrument, and he sends you to whoever
  knows about it. How to hold or play something comes from a real source, with its link.
- **Achievements for know-how,** given afterwards and unannounced. They buy nothing.
- **A link each way with cycle-in,** tapped by the player, with counts only coming in. There's still no server and no
  account ([ADR-0007](../adr/0007-localstorage-with-a-versioned-backup-file.md)).

It rests on research whose seven decisions Ryan agreed on 2026-12-27. That will be published once there's something to
reference it from.

## What it would build on here

- NPC chat, opt-in, playable without it ([ADR-0006](../adr/0006-npc-dialogue-through-a-serverless-proxy.md)). So the
  first conversation is written by hand.
- [`npc-documentation-lookup.md`](../plans/npc-documentation-lookup.md), for answers that come from checked pages.
- `npc-friendliness.ts` and `town-happiness.ts`, the nearest things to a pet's mood.
- Anything the pet saves must go in `backup.ts` too. ADR-0007 notes that new keys get missed.

## Open

1. Does the pet live only here, or show up in cycle-in too?
2. Does this come before or after the first-run flow?

`docs/PROGRESS.md` doesn't mention this yet: it has uncommitted changes on waed-7771 (keep or toss). Add a line once
that lands.
