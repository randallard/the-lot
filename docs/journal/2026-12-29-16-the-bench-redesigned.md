# 2026-12-29 (16): the music bench, redesigned

Ryan asked whether the design skill had been used on `#music`. It hadn't, so it was run: a plan, a check of the plan against the brief, the build, and a critique from pictures. Branch `music-bench`. **Ryan hasn't seen it.** What a tune is, and how it's saved, haven't changed from [(10)](2026-12-29-10-a-music-bench.md).

**The idea:** square dance music was sold on 45s. So the picture is the page's one bold thing, and it's what's tapped (`bench-pictures.tsx`):

- **Key:** twelve in a ring by fifths, so neighbours sound alike and the fiddle keys sit together.
- **Chords:** the four bars, with the six chords right under them. That was below the fold before.
- **Beat:** eight dots, big, small or empty.
- **Melody:** strings, played where they're drawn, so a note's put down where it was plucked. A finger can slide across them.
- **Clean up:** the same strings. What was played is a thin line under each note, never hidden behind it. Single notes are changed here only, since a tap in Melody plays.
- **Loop:** a record. Once round is 64 beats, the rim is the chords, the groove is the melody, and its label has the tune's name. "Comes home" and "Up high" can be seen in it.

**Rules to keep:** colour only says what a chord does (gold home, blue away, red wants home), and everything else is ink. Slab lettering (Superclarendon, on iPhones already) for keys, chords and names. No font is downloaded.

**First plan, dropped:** a dark grid of pads, like any beat maker.

**Critique, fixed:** headings too big, a button's words running out of it, short notes like tall pills, chord names on the top string, small print off the label, wordy coaching, a broken-looking mark on the picked bar, and ticks round the key ring that said nothing.

**Checked** in a test browser at 360 wide, light and dark: a tune made with real touches and a slide, cleaned up, changed, named, saved, and opened after a reload. Nothing spills. 1,583 tests, types and lint pass. **Not checked:** a phone, and the slab itself: this machine hasn't got it, so the pictures show another. A fast slide can lose a note in Clean up, when two land on the same half beat; quarters keep more.
