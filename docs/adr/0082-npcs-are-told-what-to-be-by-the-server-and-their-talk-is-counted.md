# ADR-0082: The server writes what NPCs are told, and their talk is counted and limited
- Status: Accepted
- Date: 2026-12-31
- Deciders: Ryan (said yes to closing the gap; the numbers are Claude's proposal)

## Context
[ADR-0006](0006-npc-dialogue-through-a-serverless-proxy.md) left `api/npc-chat.ts` open: any site could call it, with instructions of its own, as often as
it liked. That ADR named a limit as what to revisit. The [2026-12-31 review](../compliance/2026-12-31.md) put it first.

[ADR-0079](0079-questions-to-npc-ryan-are-counted-in-a-shared-store.md) has since built counts that hold for NPC Ryan's answers.

## Decision
- **The page says who, not what to be.** It sends the NPC, the player's mood, how well they know each other, and what's been said. `api/_npc/prompts.ts` writes
  the instructions. Anything else is refused, and long messages are cut.
- **Only this site's pages** are answered.
- **It's counted before it's asked,** in the same store as ADR-0079: 200 a day from one connection, 500 a day from everybody, and $5 a month. **If the counts
  can't be read, or there's nowhere to keep them, no NPC answers,** and they reply with an emoji as for a player who said no.

This departs from ADR-0006 in one thing: the proxy isn't stateless now. It still stores and logs nothing anybody says. A connection is counted under a
keyed hash that changes daily and is gone in two days, and the chat's privacy page says so.

## Alternatives considered
- **Only check the site.** A program can claim to be a page. It stops other sites, and not somebody who means to.
- **Answer anyway when it can't count.** The chat would never go quiet, and the limit would be off whenever the store is down or was never set up.
- **A spending limit at Anthropic alone.** Worth having too, but one busy stranger would then turn the chat off for everybody for the month.

## Consequences
- The deployment needs the Redis settings (`KV_REST_API_URL`, `KV_REST_API_TOKEN`). **Without them the chat goes quiet at the next release.**
- A page left open over the release sends the old kind of question and gets an emoji until it's loaded again.
- A new kind of thing to say to an NPC needs the server's side as well as the page's. A test holds the two together.
- The price in `api/_npc/limits.ts` has to change with the model.
