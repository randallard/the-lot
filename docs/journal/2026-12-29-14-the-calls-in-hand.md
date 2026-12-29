# 2026-12-29 (14): the calls in hand, and too far ahead

Ryan asked to see which calls are recognised, missed and queued, and to be warned when he's too far ahead; he said yes to building it. Branch `voice-calling`.

- **The strip** (`CallStrip.tsx`) is where the status line was: the call being danced, running down; the ones waiting, outlined, which a tap takes back with everything after it; and the last miss, struck through, for five seconds. A call heard only by its sound shows the words it was heard in. It's there for the buttons too.
- **Too far ahead** (`lead.ts`, pure). A call is early if it's said more than 4 beats before they can start it: its edge is broken, and it says how many. With two or more waiting it says "You're 15 beats ahead. Let them catch up." It counts from when a call was said, not when it was taken, and uses this voice's own lag. Nothing's ever thrown away for it. The first ones from home aren't counted, and a run in one breath gets one warning. Calls from the buttons never do.
- **One log** (`calling-session.ts`): everything said, how it was heard, when, and what became of it. The strip, the warning and the list all read it. It outlives the microphone, up to 500, until it's cleared or the page is closed.
- **Your calls by voice,** in Settings: the whole list, with counts. Saving sends it to the computer that serves the page (`/__calls`, dev server only), or makes a file. That's what misses can be turned into spellings from.
- **The beat marks follow the dancers now** (`use-beats.ts`), not a CSS timer, so a new tempo won't put them out.

**Filmed** at 390 and 360 wide, light and dark, with a stand-in listener: calling Swing Thru two beats into a Square Thru 4 says 8 beats ahead, and Boys Run after it 15.

**Not known:** whether 4 is right for somebody practising. A caller who stacks two short calls on purpose will be told.
