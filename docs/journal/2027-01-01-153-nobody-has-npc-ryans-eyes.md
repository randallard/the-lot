# 2027-01-01 (153): nobody has NPC Ryan's eyes

Ryan: *"For the dancers - i don't want any of their eyes to match npc ryans."*

**Why they did.** NPC Ryan looks as the player used to (`RYAN_LOOK` is `PLAYER_DEFAULTS`). Made-up dancers are mixed from five stock bodies (`body-sample.ts`), the old player's among them, and take the first one's eyes, so about one in five had exactly his. His purple was also one of the colors in the dancer maker, and on one of its six looks.

**Now.**

- `src/dancers/own-eyes.ts`: `isHis` is his color or near it, or his outline in any color. `ownEyes` gives anybody like that one of the maker's four kinds of eyes in one of its six colors. Which ones goes by the body, so they're the same dancer every time.
- It's put on where the squares page (`party.ts`, dancers and watchers) and the lessons (`glass.ts`, the four who come in later) make people up. `samplePair` is as it was: the solved couples are numbered by its bodies.
- The maker has amber where the purple was. A dancer already kept with the purple is read back with amber.
- The player's own character in the lessons is left as they made it.

**Found while looking at it.** Slanted eyes on the biggest heads sank in at the inner corner, so wide eyes on big heads now stand a little further out (`dancer-eyes.ts`). On a wide window the lessons' opening words weren't under their heading (`learn.css`).
