# 2026-12-31 (135): the docs brought up to date, and a review

Ryan: *"make sure docs are all up to date and everything is committed to home then do a security and compliance review on all related projects - we've covered a lot of ground so let's do this one now regardless of due date"*.

**The docs.** What had fallen behind:

- `openapi.yaml` had two functions and there are three. `/ask-ryan` is in it now, with its limits. Writing it down showed two ways it isn't to standard, recorded in `.spectral.yaml`: a failure isn't RFC 9457, and the 429 doesn't say when to try again.
- NPC Ryan was still told that `#learn` starts with four moves and music (`api/_ask/book.ts`).
- The README didn't mention the dance pages at all.
- PROGRESS's pick-up block was from 12-29.
- Four casts had no row in the registry, or no reason beside them.

**The review** is [the note](../compliance/2026-12-31.md). The gap that matters: `/api/npc-chat` has no limits of its own. ADR-0006 knew that and said to look again if there was abuse. What's changed since is how much is public, and that `/api/ask-ryan` shows how to limit it.

Nothing the review found has been fixed, apart from the docs above.
