# ADR-0079: Questions to NPC Ryan are counted in a shared store, and nobody's answered without it
- Status: Accepted
- Date: 2026-12-30
- Deciders: Ryan ("$5 and 10 questions", 2026-12-30: a month's spending, and a day's questions for each person)

## Context
On the squares page and the music page, people can ask NPC Ryan a question, and a model writes the answer.
[ADR-0006](0006-npc-dialogue-through-a-serverless-proxy.md) kept its proxy stateless and named a per-player limit as
what to revisit if abuse became real. Two limits were set before this one went out, and neither can be kept by a
function that remembers nothing, or by the page, whose memory can be cleared.

ADR-0006 also promises townage's players that its proxy stores nothing, so whatever counts has to be somewhere else.

## Decision
`api/ask-ryan.ts` is a function of its own, and keeps three counts in Redis, reached over HTTPS: a browser's questions
today, a connection's questions today, and the month's spending in millionths of a dollar. The most a question could cost
is added before the model's asked, and put right afterwards. **If the counts can't be read, nobody's answered.**

Browsers and connections are counted under a keyed hash that's different every day, and those counts expire after two
days. Questions and answers are never stored or logged. `api/npc-chat.ts` is untouched, and what it promises stays true.

## Alternatives considered
- **Count in the page.** Clearing the browser starts again, and nothing holds the month's total.
- **Vercel's firewall rate limit.** It counts in windows of minutes, by region, and knows nothing about money.
- **By connection only.** A dance hall full of callers shares one, and would share ten questions.
- **Sign in to ask.** The surest count of a person, and far too much to ask of somebody with one question.

## Consequences
- "A person" is a browser. Somebody who clears it gets ten more, up to 100 a day from one connection. The month's limit
  is what protects the money, and it holds however many there are.
- There's a service to keep running. When it's down, questions are off and the lessons aren't.
- Another reader of this code has to know that a store's fault must never read as nought. A test holds that.
