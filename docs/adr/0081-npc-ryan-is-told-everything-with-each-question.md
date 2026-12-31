# ADR-0081: NPC Ryan is told everything he knows with each question, and looks nothing up
- Status: Accepted
- Date: 2026-12-30
- Deciders: Ryan (questions answered by a small model from our own docs, 2026-12-30), Claude (how)

## Context
The [documentation lookup plan](../plans/npc-documentation-lookup.md) has the model ask for a page of our docs by its
topic, and answer in a second call. It was written when a call cost ten times as much, to keep the prompt small.

What a new caller could ask about these two pages comes to about 20,000 characters: how the pages work, how calling
works, and a line for each call.

## Decision
All of it goes with every question, from `api/_ask/book.ts` and `calls.ts`, along with what's been called and how the set
stands. One call to `claude-haiku-5-5`, at low effort, and no tools.

## Alternatives considered
- **Look it up,** as planned. Twice the wait, a page of keywords to keep right, and a wrong page when a question's put in
  words nobody thought of. It's still the plan for townage's own docs, which are longer.
- **CALLERLAB's definitions in the prompt.** They're theirs, and long. He gives a reminder in our words and sends people
  to them for the rest.

## Consequences
- About a fifteenth of a cent a question, so $5 is some 7,000 a month.
- The book is one more place that describes the pages, and it has to change when they do. A test holds that every call on
  the page has its line; nothing checks the rest.
- If it grows past about 60,000 characters, look at this again.
