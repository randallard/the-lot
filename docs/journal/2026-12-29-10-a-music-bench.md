# 2026-12-29 (10): a music bench

Ryan: *"i like the example music you created and would like to build a music bench where players can create their own with help from you, talking them through first choosing key and cord changes [...] then melody creation and finally looping? Maybe even add a cleanup step where you put the notes exactly on the beat - oh make sure to include the down beat as well and maybe allow some customization there"*. Branch `music-bench`, on `last-arms`. **Ryan hasn't seen it.**

`#music` has six steps, with one picture of the tune at the top that fills in on the way:

1. **Key:** twelve, major or minor. A tap plays its home chord.
2. **Chords:** six progressions in major, four in minor, one chord a bar for four bars. Any bar can be changed to one of the key's six plain chords. Colour and a word say what each does: home, away, wants home.
3. **Beat:** eight beats, each strong, soft or silent, though the first can't be silent. What the down beat sounds like, what's between the beats, the bass, a run at the end, and the tempo (110 to 136).
4. **Melody:** eight pads, five notes that always fit or the whole scale; the ones in the chord light up. Record over the band after four beats' count, add to it, change a note, or ask for an idea.
5. **Clean up:** snap to beats, half beats or quarters, all the way or half way, and move strong notes onto the chord. What was played is kept, and shown as an outline.
6. **Loop:** four phrases of 16 beats, each the tune, the tune coming home, up high, or just the band. 64 in all. Saved by name on the device.

**How it's made:** `song.ts` (keys, chords, cleaning up, notes; pure), `bench.ts` (one reducer), `bench-words.ts` (what it says), `saved-songs.ts`, `BenchScene.tsx`. The band and its clock are (6)'s, now able to play any tune, with a strum and three more down beats. The melody is kept in steps of the scale, so another key moves it.

**The help is written in, not a live Claude.** It goes by what's been chosen ("mostly late", "yours ends on D, which wants to go home"). A live one would need a server and a key that can't be in a public page.

**Checked** in a test browser at 360 wide, light and dark: made a tune from start to finish, with eight touches played late, and every one cleaned up onto its beat; saved, reloaded and opened it. Properties: spelling in all 24 keys, cleaning up twice changes nothing, every note in the key, and whatever's done, the tune can be saved and opened. It doesn't clip. 1,583 tests, types and lint pass. **Not checked:** how it sounds, and how late a phone's touch is. Clean up covers half a grid step of that.

⏳ **Next:** what Ryan thinks. Then a saved tune playing for the squares, by the band's clock. Possible: starting from the example tune, sending a tune to somebody, phrases longer than four bars, a second tune for the middle.
