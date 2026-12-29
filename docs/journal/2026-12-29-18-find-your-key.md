# 2026-12-29 (18): find your key

Ryan: *"I want to be able to change the key of the music playing - can you create a page that helps people choose the key that they're voice is generally calling in?"* Branch `squares-music`. **Tested with a made-up voice only.**

- **Key, in the music sheet:** each tune's own, yours once it's been found, or any of the twelve. It changes while the band's playing, without losing its place. Minor tunes stay minor. A tune that was made on the bench isn't changed, only what's played.
- **Find your key** (`src/key/`), from the sheet or by itself at `#key`. You call for about ten seconds, with patter to read if nothing comes to mind. A bar grows over a keyboard for each note you're on, and home turns gold. It gives the best key and two more, plays the band in any of them, and keeps the one you pick on the device (`square-dance-key`).
- **How it chooses** (`voice-key.ts`, pure): the note you're on most counts most, as home; then the fifth and the third. A note that's held counts for five times one that's slid through. Callers who talk and don't settle anywhere are told that most keys will do.
- **What that's from:** CALLERLAB's [*Music as Used by Callers*](https://knowledge.callerlab.org/wp-content/uploads/2023/09/2023-09-30-MusicAsUsedByCallers-1994.pdf) (1994) has the notes of the chord as "the notes on which you can deliver the call", and says to avoid being off pitch by talking a call. Tim Marriner's [*Vocal Delivery*](https://knowledge.callerlab.org/wp-content/uploads/2021/10/2020-10-16-Marriner-Vocal-Delivery.pdf) (2016) has chanting on "the root key of the music being used with at least four core notes above and below". How much each note counts is ours.
- **The note** is found on the device (`pitch.ts`, YIN). Nothing's sent or recorded. It asks for its own microphone, without the cleaning up that suits speech, and the band stops while it listens.

**Checked:** the right note in the right octave from D2 to B♭4 at both rates phones use, nothing in noise, and the key moves up by as much as the voice does (properties). Every tune in every key keeps its rhythm and starts with home in the bass. It first offered B to somebody on D, whose D sharp would have clashed; only a major chord's notes count now.

**Not known:** a real caller, a phone's microphone, and whether ten seconds is enough.
