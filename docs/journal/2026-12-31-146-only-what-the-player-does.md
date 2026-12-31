# 2026-12-31 (146): only what the player does, and calls the band can play through

Ryan, on his phone: *"Music did cut out when a call vocalized - check and make sure there's no dragging through - the character shouldn't move until the player enters a command and the wrong command should result in the wrong move"*.

**The voice.** It was the phone's own voice stopping the band ([144](2026-12-31-144-when-the-voice-stops-the-band.md)). So over music he doesn't use it: the calls are clips of our own, a word to a beat, played by the band with the melody down under them (`music/call-words.ts`). `scripts/make-call-words.mjs` makes them with eSpeak NG, 191 of them in a 690 KB file that's only fetched with the voice and the music both on. How high it is follows the voice they've made; who it is doesn't. With no music, it's still the phone's voice.

**Dancing to music,** in `learn/lesson.ts`:

- **The player's dancer has a beat of their own** (`myBeat`). It doesn't leave the start of a part till they've done it, and drawing on the floor takes them as far as the finger's got. The others still wait a beat, and then go without them.
- **Something else does something else** (`learn/did.ts`): a swipe walks them, a curve or a flick turns them, the other hand's held out, and a path on the floor is where they go. The first thing they do is what they've done; it can't be put right in the same call.
- **A swipe up isn't taken for a walk till it's gone 80 pixels or been lifted,** since a curve starts straight. Before, a turn drawn for a Pass Thru could count as one.
- **The call stops at the part that's missed.** Everybody goes back to where it was called from, and it's called again, up to three times, and then something else is. Before, it went on from where they'd have ended up. If the player's gone wrong they walk back with the rest; that's the only time they move without being told to.
- With no music, a wrong path or turn drawn on the floor now shows as well.

**Played by a script with real touches,** for Pass Thru and U-Turn Back: doing nothing, turning the wrong way, and doing it right. **Not heard by anybody yet:** the clips, on a phone. They're a plain machine's voice, and somebody's own recordings could take their place.
