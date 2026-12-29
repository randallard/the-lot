# 2026-12-28 (14): any call after any other

`#squares` has no set routines any more. The buttons are the calls that fit where the dancers will be, a tap adds one to the line, and each call starts from wherever the last one left everybody. **Take back** drops
the last one, and **Take them home** adds the shortest way home. Branch `call-from-anywhere`, committed on Ryan's yes, with square-one re-pinned from `v0.11.0` to `v0.12.0`.

- **square-one says what** (its `square.ts`, journal 44 there): where all eight are, what can be called, who gives which hand to whom.
- **`called.ts` walks it** for any eight bodies, from any formation. It replaces `grand.ts`, `square-thru.ts` and `run.ts`, which were each written for one call from home. The pull by, forearm hold and Star Thru arms are the same ones.
- **Eight of square-one's ten calls** are drawn. Right and Left Thru and California Twirl wait for arms that work for eight. The eight: Pass Thru, Star Thru, Square Thru 2, 3 and 4, Dosado, Partner Trade, Allemande Left, Right and Left Grand (four hands, as CALLERLAB has it, not all the way round) and **Promenade Home**.
- **The promenade** has him on the inside, right hands over left in front of them, and turns in together at his home.
- **Making room:** passing a line of four side by side needs more room than standing in one. Everyone bows away from whoever's nearest beside them, and if that isn't enough, everybody dancing opens out from the middle for that call and comes back.
- **They wait** where they are when the line's empty. A square that came in late joins when everyone's home. A Star Thru waits for its arms if they aren't worked out; nothing else does.

Measured on 40 random squares:

| | before (12-28 (13)) | now |
|---|---|---|
| random calls danced | one run | 1,000 |
| anybody short of room | none | none |
| longest arm, in times its own | 1.41 | 1.27 |
| arms into the one they're holding, of the time held | about 4% | 2.2%, worst 26 cm |
| arms into anybody else | none | none |

Working a call out takes up to 20 ms a square the first time. One square runs at 60 frames a second in a software-drawn phone-sized browser, and three at 47.

**Found on the way:** `tsc -p .` checks nothing here (the root config only has references); `tsc -b` is the check. And a headless browser with a new profile can mark its own tab hidden and stop drawing, which looks just like the page hanging.

**Not done:** Right and Left Thru, California Twirl, anything from a wave. The promenade's arms haven't been measured against bodies. A Partner Trade is danced with no hands.
