/**
 * 🧪 Which note a voice is on (2026-12-29), from a few hundredths of a second of sound: YIN (de Cheveigné and Kawahara, 2002), which looks
 * for how far the sound has to be moved along to match itself. The first good match is taken, not the best, or it's an octave out. Pure.
 */
/** The lowest and highest a caller's voice is looked for (Hz): C2 to C5. */
export const [LOWEST, HIGHEST] = [65, 530];
/** How unlike itself a sound can be and still be a note: talk between notes, breath and a noisy room are more. */
const ENOUGH = 0.15;
/** Quieter than this isn't somebody calling (RMS). */
const QUIET = 0.006;

/** The note as MIDI numbers it, with the part of a semitone, or null if there isn't one. */
export function noteIn(samples: Float32Array, rate: number): number | null {
  // Every other sample's plenty for a voice, and it's four times quicker.
  const n = Math.floor(samples.length / 2);
  const x = new Float32Array(n);
  let power = 0;
  for (let i = 0; i < n; i++) { const v = ((samples[2 * i] ?? 0) + (samples[2 * i + 1] ?? 0)) / 2; x[i] = v; power += v * v; }
  if (Math.sqrt(power / n) < QUIET) return null;
  const hz = rate / 2;
  const [short, long] = [Math.max(2, Math.floor(hz / HIGHEST)), Math.min(Math.ceil(hz / LOWEST), Math.floor(n / 2))];
  const window = n - long;
  const unlike = new Float32Array(long + 1);
  let sum = 0;
  unlike[0] = 1;
  for (let lag = 1; lag <= long; lag++) {
    let d = 0;
    for (let i = 0; i < window; i++) { const e = (x[i] ?? 0) - (x[i + lag] ?? 0); d += e * e; }
    sum += d;
    unlike[lag] = sum === 0 ? 1 : (d * lag) / sum;
  }
  for (let lag = short; lag < long; lag++) {
    if ((unlike[lag] ?? 1) > ENOUGH) continue;
    while (lag + 1 < long && (unlike[lag + 1] ?? 1) < (unlike[lag] ?? 1)) lag++;
    // Between two samples, by the curve through the three about the bottom.
    const [a, b, c] = [unlike[lag - 1] ?? 1, unlike[lag] ?? 1, unlike[lag + 1] ?? 1];
    const bend = a - 2 * b + c;
    const at = lag + (bend === 0 ? 0 : (a - c) / (2 * bend));
    return 69 + 12 * Math.log2(hz / at / 440);
  }
  return null;
}
