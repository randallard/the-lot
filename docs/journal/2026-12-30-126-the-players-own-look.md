# 2026-12-30 (126): the player has a look of their own, and Ryan's the same everywhere

NPC Ryan in the dance lessons was drawn as the player, so in townage the two were twins of different people. Ryan's ask: have NPC Ryan the same in both, and give the player something else. They picked it from four, by picture, and then had it slimmed and darkened to go with Ryan's teal.

- **NPC Ryan** is teal in townage too (`RYAN_LOOK`), as he is in the lessons.
- **The player** is round-headed and purple (`PLAYER_LOOK`), about as deep a color as the teal. It's drawn darker than it's written, since townage's light is dim. The eyes are near the middle of the head: they're flat, and any higher the head bulges out over the bottom of them.
- **Two lists now.** Townage asks `getLook`. `getBodyShape` still has the bodies as they were, because the dance floor's made-up dancers and the arms worked out ahead of time come from them.
- **Anybody who's changed the player, or Ryan, in the editor keeps what they made.** A saved look that's just the old one, which is what Reset used to leave, gives way to the new one.

**Checked:** in townage itself, both of them standing and the player walking, on a wide screen. The fist bump's tests have the new player in them; the bump itself wasn't looked at.
