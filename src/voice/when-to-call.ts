/**
 * 🧪 The beat to start saying the next call on (2026-12-29), so that it's been said, heard and taken just as the dancers finish
 * the one they're in. Every call's length is known, so this is that far back from its end. Pure.
 */
import { PAUSE } from "./calling-session";
import type { Voice } from "./voice-profile";

/** Beats to say a call in, and the most warning there's any use in. */
export const [SAYING, MOST] = [2, 8];
/** How long a phone takes to write a call down, for somebody whose hasn't been timed (s): the median in October. */
const LAG = 0.4;

/** Beats from starting to say a call to its being taken, with a beat of `beat` seconds. */
export const lead = (voice: Pick<Voice, "lag" | "pause"> | null, beat: number): number => SAYING + ((voice?.lag == null ? LAG : voice.lag / 1000) + (voice?.pause ?? PAUSE) / 1000) / beat;

/** Which beat of a call, counting from 0, to start saying the next one on. Early rather than late; at once, if the call's too short for that. */
export const callOn = (beats: number, voice: Pick<Voice, "lag" | "pause"> | null, beat: number): number => Math.max(0, Math.round(beats) - Math.min(MOST, Math.ceil(lead(voice, beat) - 1e-9)));
