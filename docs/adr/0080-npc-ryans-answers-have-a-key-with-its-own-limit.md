# ADR-0080: NPC Ryan's answers use a key of their own, with the month's limit set at Anthropic too
- Status: Proposed
- Date: 2026-12-30
- Deciders: Ryan (to set up; proposed by Claude)

## Context
[ADR-0079](0079-questions-to-npc-ryan-are-counted-in-a-shared-store.md) adds up what's been spent from a price list
written in the code. That's wrong the day the price changes, or if there's a mistake in the sum. townage's NPCs talk
through `api/npc-chat.ts`, which has no limit at all, so a cap on the key they share would stop them as well.

## Decision
The answers use `ASK_RYAN_API_KEY`, made in an Anthropic workspace that's only for this, whose monthly spend limit is $5.
The function never falls back to `ANTHROPIC_API_KEY`: without its own, it answers nobody.

## Alternatives considered
- **The key that's there.** Nothing to set up, and nothing outside our own code that holds the $5.
- **A limit on the whole account.** It would count, and stop, everything else that uses it.

## Consequences
- Two limits, by two parties, and either stops it.
- One more secret to look after, in Vercel's settings.
- `api/npc-chat.ts` stays as open as ADR-0006 left it. This doesn't mend that.
