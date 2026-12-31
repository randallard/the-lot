# 2026-12-31 (144): when the voice stops the band

Ryan, on his phone, with the music on and NPC Ryan's voice on: *"Building it was fine but now it's not picking up my input at all"*. In his picture, U-Turn Back's been said, its step's been marked done, and nobody's moved.

- **What it looks like it was:** an iPhone can stop a page's sound while its own voice talks. Everything with music goes by the audio's clock, and `beat()` was null while it wasn't running. So the dancers stood still, a finger was ignored, and as the page still thought it was playing, there was no button to start it again. A browser made to stop the sound whenever he speaks froze on the same screen. **It hasn't been seen on the phone itself,** so that he's put right is for Ryan to say.
- **The beat goes on through a gap** of up to 4 seconds, by the wall clock (`behind` and `heardAgain` in `music/beat-clock.ts`), and the notes come back in on it. This is the band everywhere: `#squares` and `#timing` too.
- **The band's asked to go on** every fifth of a second, and if it won't in 6 seconds it's stopped, and the page offers "Start the music".
- **A step that's done has a tick.** It was dimmed, which looked like it hadn't been taken.

**Still to hear:** whether the phone drops the music for a moment under each call. If it does, that's the phone's voice, and the way round it is calls that are recorded sound of our own.
