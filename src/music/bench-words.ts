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
      return `The key is the note your tune calls home. Tap a few and hum along: pick one that's easy to sing. You're in ${name}, ${song.minor ? "which sounds darker" : "which sounds bright"}.${easy ? " Fiddles and guitars love this one." : ""}`;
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
      if (picked !== null) return `That's ${noteName(song, song.melody[picked]?.step ?? 0)}. Move it up or down, or take it out.`;
      return song.melody.length === 0
        ? "Tap the pads with the band until something sticks. The lit ones belong to the chord that's playing, so they're safe to land on. Then record: you get four beats to get ready."
        : "Leave some gaps: the caller has to be heard too. Tap a note in the picture to change it, or record again.";
    case "Clean up": {
      if (song.melody.length === 0) return "There's no melody to clean up yet. Go back a step and play one, or ask for an idea.";
      if (picked !== null) return "Move it to another beat, or take it out.";
      const { off, lean } = looseness(song.melody);
      const how = off < 0.03 ? "You were right on the beat" : `You were ${off < 0.09 ? "a little" : "quite a bit"} off the beat${Math.abs(lean) > off * 0.6 ? `, mostly ${lean > 0 ? "late" : "early"}` : ""}`;
      return `${how}. Pick what to snap to: half beats suit most tunes. The outlines show where you played, and nothing's lost, so try them all.`;
    }
    case "Loop": return "Four phrases make 64 beats, as long as one figure of a singing call. Saying it twice and coming home at the end is what makes it stick.";
  }
}
