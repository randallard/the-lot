# 2026-12-29 (6): a band, and a page to call over it

Ryan asked for *"some audio of a drum beat and a simple melody / bass line"* with a tempo he can change. The risk is his phone: whether it still hears a call with music playing. So this is the band, and `#beat-test` to find out. The squares don't dance to it yet. Branch `last-arms`, work in progress: Ryan hasn't seen it, and it isn't on GitHub.

- **`src/music/tune.ts`:** 64 beats of our own, in G: a boom on every step, a brush between, root and fifth, and a melody. Pure.
- **`beat-clock.ts`:** which beat it is by the audio clock, through changes of tempo, without a jump. 110 to 136 a minute, from 126; CALLERLAB's guidelines put most dancing at 124 to 130. This is what the squares will take their beat from. Pure.
- **`player.ts`:** makes every sound with Web Audio, sent off 0.2 s ahead. A new tempo doesn't change the pitch.
- **`#beat-test`:** the same ten calls with no music, on the speaker, and in headphones, matched by `#voice-test`'s code. A call moves on when it's heard; he taps when it's missed. It keeps what the recogniser wrote, when speech ended, and the room's quietest second, which shows how much music gets into the microphone. "Send the results" goes to this machine's Downloads (`/__beat-test`, dev server only).
- **Safari** is told that the page plays and records at once (`navigator.audioSession`), where it has that.

**Checked:** drawn offline, the band never clips (peak 0.89) and every step sounds within 11 ms of its beat, about 6 of them the compressor's own delay. In a test browser with a stand-in listener, 10 beats went by in 5 s, and a round of ten was heard and counted. 1,568 tests, types and lint pass. **Not checked:** how it sounds, a real voice, or any phone.

`BeatTestScene.tsx` declares the Web Speech types it uses. `voice-calling` moves those to one file; use that once it's merged.

⏳ **Next:** Ryan does the three rounds. Then the clock and the band on `#squares`, by the plan in the square dance planning notes (`calling-to-music.md`).
