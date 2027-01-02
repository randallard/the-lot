# 2027-01-01 (152): `#learn` opens on lessons, danced at speed

Ryan: *"we need some practice at speed to keep people interested"*. Start with Allemande Left and Right and who's the corner and the partner, then Dosado, Promenade, Pass Thru and U-Turn Back: *"every new move taught, then mixed in at speed with music"*, using the new one often for a bit, then mixing everything they know, *"and repeat that process with one or maybe two moves at a time"*.

**Ten lessons** (`src/learn/course.ts`): Allemande Left and Right; Dosado; Promenade; Pass Thru and U-Turn Back; Star Thru and California Twirl; Wheel Around; Right and Left Thru; Right and Left Grand; Square Thru and Swing; Circle Left, and Forward and Back. Each goes the same way:

1. The first lesson starts with tapping their partner and their corner, with a gold ring round them and then without.
2. Each new move's gone through once with no music: what it is, what the thumb does, and they do it.
3. To music, with a full square. The next call is said while they're still dancing this one, so nobody stands about. First the new moves, over and over, with "your partner" or "your corner" said. Then everything so far, mixed, ending at home.

A missed call doesn't stop anything. After four in a row everybody squares up and it goes on from home. How far each part has got is kept, and goes in the backup file. Building a move piece by piece is still there, one button down.

**How it's made:** `speed.ts` is one reducer, with properties over any strokes at any time. What the move builder and the lessons share moved out of `LearnScene.tsx` into `glass.ts`, `use-glass.ts` and `Hall.tsx`. Whatever it calls is danced by the engine, which now has a Dosado with your corner after an Allemande Right (square-one journal 113).

**What playing them showed up:**

- **U-Turn Back goes the other way once partners have traded places,** so it's taught both ways, and its arrow stays up for as long as it's new.
- **After a missed call the arrow stayed on the old one** while the next was being said. It moves on now.
- **A thumb still holding when the next button came up pressed it by letting go.** It hit the end of every Right and Left Grand. Those buttons wait for the thumbs to lift, in the move builder too.
- **Two stretches could meet with the same call,** and Dosado came twice running. Not any more.

Played by a script with real touches, every lesson in one part or the other, upright, and lesson 5 sideways with every fourth call missed. It learned each move from the page, and earned a star for nearly every call it didn't skip on purpose. Lessons 1, 2, 4 and 5 were danced right to the end; the others for about a minute. **Not tried:** a real finger, and the other part in lessons 2, 3, 5 to 8 and 10. The calls are read and not heard, since the voice is held aside ([148](2026-12-31-148-out-without-the-voice.md)).

**Needs** square-one `v0.27.0` before it can go out: it's on that repo's `corner-dosado`, not released.
