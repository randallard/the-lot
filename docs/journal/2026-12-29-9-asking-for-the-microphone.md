# 2026-12-29 (9): asking for the microphone

Ryan tapped the microphone on `#squares` and got the error, with no pop-up to allow it. `#beat-test` had worked on the same phone that morning.

**The likely cause:** `#beat-test` opens the microphone with `getUserMedia` and then starts the recogniser. `#squares` only started the recogniser, from an effect after the tap. It's likely, not proven: it can only be seen on the phone.

- **`use-calling.ts`** now asks with `getUserMedia` in the tap itself, starts the recogniser once that's allowed, and holds the microphone open until it stops, as `#beat-test` does.
- If the caller leaves the floor before answering, the microphone is given straight back.
- **The message says which thing is off:** the microphone, or turning speech into words (Dictation, on an iPhone). Before, both said the microphone was blocked.

**Checked** in a test browser with a stand-in recogniser: it asks before it listens; stopping, a refusal and leaving while it asks all leave no microphone open. 1,584 tests, types and lint pass. **Not checked:** his phone.
