# 2026-12-29 (15): the band on the squares

Ryan asked for music on the page the squares are on, with a designed way to choose it. Branch `squares-music`: `voice-calling` and `music-bench` together. **Nobody's heard it on a phone yet.**

- **A music button** at the end of the call strip, from when people arrive. It opens a sheet over the buttons, so the dancers stay in view.
- **Every tune is drawn,** its whole 64 beats: gold where it's home, blue where it's away, red where it wants to go home, as on the bench, with the melody over it. A line goes through the one that's playing. A tap plays one. The bench's records suit one tune; in a list, a strip shows more of its shape.
- **What there is:** tunes made on this device first, then the band's own (House tune), and four made with the bench's chord trips and ideas (`floor-music.ts`): Front porch, Singalong, Mountain and Old ballad. A link opens the bench in a tab of its own.
- **Tempo** (110 to 136) and two volumes. The melody drops to a third while somebody's calling. Which tune, how fast and how loud are remembered on the device.
- **The dancers go by the band's beat** (`stepOn`, `startsAt`). From standing, a call starts on the next beat. After a Star Thru, which ends on a half, they wait for it. Another tune comes in on a whole beat and the count goes on, so nobody dancing is put out. With no music it's 120, as it was.
- **With the microphone** it does what `#beat-test` did: "play-and-record" while it's open, "playback" when it isn't.

**Measured** in a test browser, with voice and music together: calls began on the band's beats 13, 23 and 31, to a thousandth. Every call but Star Thru, from all 3,648 positions, lasts a whole number of beats. A property checks that a call always starts on a beat, and never more than one late, however slow the frames; it found one that was.

**To find out on a phone:** whether it's loud enough with the microphone open, and whether opening the microphone while the band's playing stops it or changes how it sounds. How the four tunes sound: they were put together by rule, and nobody's listened to them.
