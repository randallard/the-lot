/** What the bench says as somebody makes a tune: a line or two for each step, about what they've just chosen. Pure. */
import type { Bench } from "./bench";
import { chordName, keyName, looseness, noteName, pullOf, type Pull, type Slot } from "./song";

export const PULLS: Readonly<Record<Pull, string>> = { home: "home", away: "away", back: "wants home" };
export const SLOT_NAMES: Readonly<Record<Slot, string>> = { tune: "Your tune", home: "Comes home", high: "Up high", band: "Just the band" };
/** What fiddlers and guitar players find easiest, since these tunes come from them. */
const EASY = { major: [7, 2, 9, 0], minor: [9, 4, 2] };

export function coach({ step, song, recording, picked }: Bench): string {
  const name = `${keyName(song)} ${song.minor ? "minor" : "major"}`;
  switch (step) {
    case "Key": {
      const easy = EASY[song.minor ? "minor" : "major"].includes(song.key);
      return `This note is home for your tune. Hum along, and pick one that's easy to sing: neighbours on the ring sound alike. ${name} sounds ${song.minor ? "darker" : "bright"}${easy ? ", and fiddles and guitars love it" : ""}.`;
    }
    case "Chords": {
      const last = song.chords.at(-1) ?? 0;
      const pull = pullOf(song.minor, last);
      return `Chords take a trip away from home and back. ${pull === "home" ? `Yours ends on ${chordName(song, last)}, which is home, so it sounds finished each time.` : pull === "back" ? `Yours ends on ${chordName(song, last)}, which wants to go home, so it pulls you round again.` : `Yours ends on ${chordName(song, last)}, away from home, so it floats on into the next time.`}`;
    }
    case "Beat": {
      const off = song.beat.steps.filter((s) => s === "off").length;
      return off > 0 ? `Dancers take a step on every beat. You've left out ${String(off)} of 8, so listen for whether you'd still know when to step.` : `Dancers step on every beat, and the strong ones tell them where the phrase starts. Tap a beat to make it strong, soft or silent.`;
    }
    case "Melody":
      if (recording) return "Play! It stops by itself at the end of the phrase.";
      return song.melody.length === 0
        ? "Pluck the strings along with the band, or slide across them. The coloured ones fit the chord. Record gives you four beats to get ready."
        : "Leave some gaps: the caller has to be heard too. You can change single notes in the next step.";
    case "Clean up": {
      if (song.melody.length === 0) return "There's no melody to clean up yet. Go back a step and play one, or have one suggested.";
      if (picked !== null) return `That's ${noteName(song, song.melody[picked]?.step ?? 0)}. Move it, or take it out. Tap away from it when you're done.`;
      const { off, lean } = looseness(song.melody);
      const how = off < 0.03 ? "You were right on the beat" : `You were ${off < 0.09 ? "a little" : "quite a bit"} off the beat${Math.abs(lean) > off * 0.6 ? `, mostly ${lean > 0 ? "late" : "early"}` : ""}`;
      return `${how}. Pick what to snap to: half beats suit most tunes. The thin lines show what you played, and it's kept. Tap a note to change it.`;
    }
    case "Loop": return "Once round is 64 beats, as long as one figure of a singing call. Each quarter is a phrase. Coming home at the end is what makes it feel finished.";
  }
}
