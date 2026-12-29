# 2026-12-29 (3): calling by voice on `#squares`

Tap the microphone and the squares dance what's said. Branch `voice-calling`, on `last-arms`. Ryan hasn't tried it, and **nobody has spoken to it yet**: it was tested with October's transcripts and a stand-in recogniser.

**What it does**

- **The voice takes the buttons' place**, in the same height, so the picture doesn't change size. A tap on the microphone brings them back.
- **Words show as they're said**, faint until the floor has taken the call, then solid under its proper name.
- **One mark for each beat of the call being danced**, going out as it's danced. The last four are gold: about what it takes to say the next call and have it heard, by October's numbers.
- **It says what went wrong:** the call doesn't fit here, they don't know it yet, or it needs a who ("Run").
- It keeps listening until it's tapped again, the dancers go back to chatting, or the page is hidden.

**How it hears** (`src/voice/floor-calls.ts`, `calling-session.ts`)

- It uses the October keys and limits (`sound-alike.ts`), with who a call is to and how many hands added, and goes by what's on offer from where all eight stand, not by the formation. A call that can't be danced is still heard as itself.
- **A call is taken** when another follows it, on the final, or when the words have stood still for 450 ms; 900 ms for a Square Thru with no number yet. Waiting for the final could take many seconds (10-30 (10)).
- **Once taken, it stays taken.** A later guess that changes an early word doesn't dance it again. The cost: if "two" turns into "three" after it's taken, it's still two. Take back fixes it until it starts.
- "Square thru to" and "for" are two and four.

**Checked:** the property that every call on offer, said as the page says it, is heard as itself, from wherever the calls reach; and that only calls that can be danced are taken, one after another, whatever is said. Filmed at 390 and 360 wide, light and dark.

**Not known until it's spoken to:** whether 450 ms is right, how it does with music or a room, whether a phone lets it listen for a whole tip, and whether four beats is enough warning.

**Ryan's to decide:** recognition is the browser's own, which may send the sound to Apple or Google. The page says so. On-device recognition is still open from the north star brief.

**Merged with [(4)](2026-12-29-4-the-checkers-explained.md) and [(5)](2026-12-29-5-hurrying-home-for-a-call.md):** a spoken call goes in by the page's own `add`, so it brings everyone home in a hurry too.

**Next:** the call strip and the warning when the caller's too far ahead (the plan is in the work repo, `calling-to-music.md`). The beat marks run on a CSS timer at a fixed tempo; they have to read the beat from `nightRef` before the tempo can change.
