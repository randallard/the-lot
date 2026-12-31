# 2026-12-31 (139): a voice of his own

Ryan: *"Let's start with the voice off and change it a bit - it sounds like a default voice ... can you add a tool so the user can create the voice they like?"*

- **Off to start with.** `loadAloud` is on only where somebody's turned it on. The speaker button in `#learn` does that, and so does keeping a voice.
- **`#voice`** (`src/learn/VoiceMaker.tsx`), also opened from `#learn`'s first page and from Tools on `#squares`. They start from any English voice their device has, then change its pitch, speed and lilt. Each change is heard as it's made, on a line of a lesson or on a call. "Surprise me" makes one up.
- **Lilt** is how much he rises and falls. A browser's voice only changes pitch between one utterance and the next, so his words are said a sentence at a time, each a little higher or lower. At level he's said whole, as before. A call is one piece, so all lilt does to it is raise it slightly.
- **A slow talker still calls in time:** a call is never said slower than the voice's ordinary pace.
- **Online voices** are listed last and marked, because they send what he says to whoever makes the voice. One's never used unless it's chosen.
- **Kept** in `townage-voice`, and in the backup (1.3.0). Whether he's speaking isn't: that's this device's own. On a device without the voice they chose, he gets one from the same place if there is one, and the page says so.
- **What it can't do:** make a voice out of nothing. It changes the ones the device has, so it can only sound as good as they do, and some voices may ignore pitch. A voice made in the browser itself, or the caller's own recorded calls, would be the next step up.
- **Checked** in Chromium with stand-in voices, since headless has none: upright, sideways, short, light and dark, and kept through to a lesson. Not heard by anybody yet.
- Merged with the peer's "Go through a move" from Tools on `#squares`; its one-move first page has the voice button too.
