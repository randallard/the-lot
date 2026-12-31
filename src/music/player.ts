/**
 * 🧪 **The band** (2026-12-29, exploratory): plays `tune.ts` with Web Audio, by `beat-clock.ts`. Every sound is made here, so there's
 * nothing to download, and another tempo doesn't change the pitch. Notes are sent off a little ahead, so a slow frame isn't heard.
 */
import { atTempo, beatAt, behind, heardAgain, LOST, startAt, timeOf, type BeatClock, type Heard } from "./beat-clock";
import { notesBetween, type Note } from "./tune";

/** How far ahead notes are sent (s), and how often there's a look (ms). */
const AHEAD = 0.2;
const EVERY = 50;

export interface Band {
  /** The beat being heard now. */
  readonly beat: () => number;
  /** Whether there's a beat to go by. A phone can stop the sound for a moment, for its own voice, and the beat goes on through that. */
  readonly going: () => boolean;
  readonly tempo: (bpm: number) => void;
  /** The drum and bass, and the melody, from 0 to 1. */
  readonly volume: (rhythm: number, melody: number) => void;
  readonly stop: () => void;
}

/** One note, on `out`, at `time` for `long` seconds. */
export function play(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, note: Note, time: number, long: number): void {
  const level = ctx.createGain();
  level.connect(out);
  const fall = (peak: number, seconds: number) => {
    level.gain.setValueAtTime(0.0001, time);
    level.gain.exponentialRampToValueAtTime(peak * note.loud, time + 0.005);
    level.gain.exponentialRampToValueAtTime(0.0001, time + seconds);
  };
  const clap = note.part === "boom" && note.sound === "clap";
  if (note.part === "chuck" || clap) {
    const brush = new AudioBufferSourceNode(ctx, { buffer: noise });
    brush.connect(new BiquadFilterNode(ctx, { type: "bandpass", frequency: clap ? 1500 : 5200, Q: clap ? 0.9 : 0.6 })).connect(level);
    fall(clap ? 1.6 : 0.35, clap ? 0.13 : 0.09);
    brush.start(time, 0, 0.12);
    return;
  }
  const tone = new OscillatorNode(ctx, { type: note.part === "bass" ? "sawtooth" : "triangle" });
  const hz = note.pitch === undefined ? 0 : 440 * 2 ** ((note.pitch - 69) / 12);
  const seconds = note.part === "boom" ? (note.sound === "stomp" ? 0.26 : note.sound === "block" ? 0.07 : 0.17) : note.part === "bass" ? long : note.part === "strum" ? Math.max(0.2, long) : Math.max(0.28, long * 1.3);
  if (note.part === "boom") {
    const [from, to] = note.sound === "stomp" ? [120, 42] : note.sound === "block" ? [980, 860] : [190, 58];
    tone.frequency.setValueAtTime(from, time);
    tone.frequency.exponentialRampToValueAtTime(to, time + 0.09);
    tone.connect(level);
    fall(0.9, seconds);
  } else {
    tone.frequency.setValueAtTime(hz, time);
    // A phone's speaker can't play the bottom of the bass, so some of what's above it is let through.
    tone.connect(new BiquadFilterNode(ctx, { type: "lowpass", frequency: note.part === "bass" ? 620 : 3200 })).connect(level);
    fall(note.part === "bass" ? 0.42 : note.part === "strum" ? 0.11 : 0.34, seconds);
  }
  tone.start(time);
  tone.stop(time + seconds + 0.02);
}

export function brushNoise(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.15), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let r = 12345;
  for (let i = 0; i < data.length; i++) { r = (r * 1103515245 + 12345) % 2147483648; data[i] = r / 1073741824 - 1; }
  return buffer;
}

/** Starts the band, on a context that a tap has already let make a sound. */
export function strikeUp(ctx: AudioContext, bpm: number, notes: (from: number, to: number) => readonly Note[] = notesBetween): Band {
  const master = new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 6 });
  // Down a little, so everything at once on a strong beat doesn't clip.
  master.connect(new GainNode(ctx, { gain: 0.85 })).connect(ctx.destination);
  const [rhythm, melody] = [new GainNode(ctx, { gain: 0.8 }), new GainNode(ctx, { gain: 0.7 })];
  rhythm.connect(master);
  melody.connect(master);
  const noise = brushNoise(ctx);
  let clock: BeatClock = startAt(ctx.currentTime + 0.1, bpm);
  const at = (): Heard => ({ wall: performance.now() / 1000, audio: ctx.currentTime });
  let heard = at();
  /** Everything before this beat has been sent. */
  let sent = 0;
  const look = () => {
    ({ clock, heard } = heardAgain(clock, heard, at()));
    const to = beatAt(clock, ctx.currentTime + AHEAD);
    if (to <= sent) return;
    for (const n of notes(sent, to)) {
      const time = timeOf(clock, n.beat);
      // After a long sleep there's no use playing what was missed.
      if (time > ctx.currentTime - 0.05) play(ctx, n.part === "melody" ? melody : rhythm, noise, n, Math.max(time, ctx.currentTime), timeOf(clock, n.beat + n.long) - time);
    }
    sent = to;
  };
  const timer = window.setInterval(look, EVERY);
  look();
  return {
    // What's coming out of the speaker now was sent a moment ago.
    beat: () => Math.max(0, beatAt(clock, ctx.currentTime + behind(heard, at()) - (ctx.outputLatency || 0))),
    going: () => ctx.state === "running" || (ctx.state !== "closed" && behind(heard, at()) < LOST),
    tempo: (next) => { clock = atTempo(clock, Math.max(ctx.currentTime, timeOf(clock, sent)), next); },
    volume: (r, m) => { rhythm.gain.setTargetAtTime(r, ctx.currentTime, 0.05); melody.gain.setTargetAtTime(m, ctx.currentTime, 0.05); },
    stop: () => { window.clearInterval(timer); master.disconnect(); },
  };
}

/** Plays a note the moment it's asked for, for somebody at the pads. */
export function byHand(ctx: AudioContext): (note: Omit<Note, "beat">, after?: number) => void {
  const out = new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 6 });
  out.connect(ctx.destination);
  const noise = brushNoise(ctx);
  return (note, after = 0) => { play(ctx, out, noise, { ...note, beat: 0 }, ctx.currentTime + after, note.long); };
}

/** Safari's say in how a page's sound and its microphone share the phone. "playback" is also heard with the ring switch off. */
const phone = navigator as unknown as { audioSession?: { type: string } } /* cast: only Safari has it, checked before use (ADR-0071) */;
export const share = (type: "playback" | "play-and-record"): void => { if (phone.audioSession !== undefined) phone.audioSession.type = type; };
export const shared = (): string | null => phone.audioSession?.type ?? null;
