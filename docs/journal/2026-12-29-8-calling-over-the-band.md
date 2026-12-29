# 2026-12-29 (8): calling over the band, on Ryan's phone

Ryan did the three rounds of `#beat-test` on an iPhone, at 126 with the melody on. **The phone still hears calls with music playing.** All ten were heard in every round, some on a second try.

| | First try | What went wrong the first time |
|---|---|---|
| No music | 9 of 10 | Right and Left Thru, written "right through" |
| Headphones | 8 of 10 | Right and Left Thru, "right now through"; Square Thru, our matching (below) |
| Speaker | 7 of 10 | Swing Thru, "swinging through"; Bend the Line, "and the line" and "in the line"; Square Thru, our matching |

First tries are read from what the recogniser wrote: the page only counts a call as heard or missed. Ten calls a round is too few to call the difference between rounds real, and two of the misses had nothing to do with the music.

- **Delay:** on first tries, about 1.7 to 2.3 s from the call showing to its being named, no slower with music. By the level meter, where it caught the end of the call, that was 0.4 to 0.7 s after he stopped: about a beat.
- **The speaker round had the quietest room of the three.** Either the phone takes its own sound out of the microphone very well, or the music was turned down or silent. The page can't tell; Ryan has to say whether he could hear it.

**Our matching swallows a call.** "Allemande left, square thru four" is heard as Left Square Thru: the "left" goes to the second call because its spelling is exact, and Allemande Left is lost. It happens in `sound-alike.ts` (`hearCalls`), and in `voice-calling`'s `floor-calls.ts` with "Allaman left" and "Hellman left". From a squared set, `floor-calls.ts` also hears "swinging through", "right through" and "left through four" as Trade. Those are the voice branch's to fix, with these transcripts as tests.

⏳ **Next:** the band and its clock on `#squares`.
