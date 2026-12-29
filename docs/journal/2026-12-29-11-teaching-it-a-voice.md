# 2026-12-29 (11): teaching it a voice

Ryan: *"I wonder if we should have a calibrate step for everyperson when they want to voice call seems like different voices and different devices will need it"*. Yes, and optional: calling works without it. Branch `voice-calling`. **Nobody has done it with a real voice yet.**

Ten calls, one at a time, in the call buttons' place (`TeachPanel.tsx`, `teaching.ts`). The browser's recogniser can't be trained, but what it writes for one person on one phone can be learned:

- **Spellings.** A call it doesn't hear is asked for once more, and what was written is kept as a way to spell it. After that it counts as spelled right, word for word.
- **Lag,** from the end of talking to the call being written down. The gold beats start by it now, so a slower phone gets more warning.
- **Pause.** If the words stood still at some other call on the way ("square thru two", then "three"), it waits a fifth longer than that. Never less than the usual 450 ms: ten calls are too few to say quicker is safe.

**It won't learn** anything nearer to another call they dance, anything with one of those in it, a single very short word, or something that sounds nothing like the call. A property checks that whatever it's taught, every call on offer, said properly, is still heard as itself.

**Kept on the device** (`voice-profile.ts`), by name, so several people can share a phone. Settings has whose voice it is, Forget, and Teach it a voice.

The microphone code is in one place now (`listen.ts`), with (9)'s fix: teaching asks for the microphone in the tap too.

**Not done:** learning while somebody calls (a miss, then the same call said again and heard). Next to try, with real misses to look at.
