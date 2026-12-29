/**
 * 🧪 **The band** (2026-12-29, exploratory): plays `tune.ts` with Web Audio, by `beat-clock.ts`. Every sound is made here, so there's
 * nothing to download, and another tempo doesn't change the pitch. Notes are sent off a little ahead, so a slow frame isn't heard.
 */
import { atTempo, beatAt, startAt, timeOf, type BeatClock } from "./beat-clock";
import { notesBetween, type Note } from "./tune";

/** How far ahead notes are sent (s), and how often there's a look (ms). */
const AHEAD = 0.2;
const EVERY = 50;

export interface Band {
  /** The beat being heard now. */
  readonly beat: () => number;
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
  if (note.part === "chuck") {
    const brush = new AudioBufferSourceNode(ctx, { buffer: noise });
    brush.connect(new BiquadFilterNode(ctx, { type: "bandpass", frequency: 5200, Q: 0.6 })).connect(level);
    fall(0.35, 0.09);
    brush.start(time, 0, 0.12);
    return;
  }
  const tone = new OscillatorNode(ctx, { type: note.part === "bass" ? "sawtooth" : "triangle" });
  const hz = note.pitch === undefined ? 0 : 440 * 2 ** ((note.pitch - 69) / 12);
  const seconds = note.part === "boom" ? 0.17 : note.part === "bass" ? long : Math.max(0.28, long * 1.3);
  if (note.part === "boom") {
    tone.frequency.setValueAtTime(190, time);
    tone.frequency.exponentialRampToValueAtTime(58, time + 0.09);
    tone.connect(level);
    fall(0.9, seconds);
  } else {
    tone.frequency.setValueAtTime(hz, time);
    // A phone's speaker can't play the bottom of the bass, so some of what's above it is let through.
    tone.connect(new BiquadFilterNode(ctx, { type: "lowpass", frequency: note.part === "bass" ? 620 : 3200 })).connect(level);
    fall(note.part === "bass" ? 0.42 : 0.34, seconds);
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
export function strikeUp(ctx: AudioContext, bpm: number): Band {
  const master = new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 6 });
  master.connect(ctx.destination);
  const [rhythm, melody] = [new GainNode(ctx, { gain: 0.8 }), new GainNode(ctx, { gain: 0.7 })];
  rhythm.connect(master);
  melody.connect(master);
  const noise = brushNoise(ctx);
  let clock: BeatClock = startAt(ctx.currentTime + 0.1, bpm);
  /** Everything before this beat has been sent. */
  let sent = 0;
  const look = () => {
    const to = beatAt(clock, ctx.currentTime + AHEAD);
    if (to <= sent) return;
    for (const n of notesBetween(sent, to)) {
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
    beat: () => Math.max(0, beatAt(clock, ctx.currentTime - (ctx.outputLatency || 0))),
    tempo: (next) => { clock = atTempo(clock, Math.max(ctx.currentTime, timeOf(clock, sent)), next); },
    volume: (r, m) => { rhythm.gain.setTargetAtTime(r, ctx.currentTime, 0.05); melody.gain.setTargetAtTime(m, ctx.currentTime, 0.05); },
    stop: () => { window.clearInterval(timer); master.disconnect(); },
  };
}
