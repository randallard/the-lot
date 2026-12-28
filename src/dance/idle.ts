/**
 * 🧪 What a dancer does with their arms and head when they aren't dancing (2026-12-28): chat, walk, fidget, wave. Dial
 * values, as `applyToRigs` takes them, so they blend with a solved pose. The wave is the parade wave's shape
 * (`arm-actions.ts`: upper arm out, forearm up).
 */
export interface Idle {
  /** Degrees, for each arm: left then right. */
  readonly arms: readonly [IdleArm, IdleArm];
  readonly turn: number;
  readonly nod: number;
  /** Added to the way they face, in radians. */
  readonly sway: number;
}
interface IdleArm { readonly raise: number; readonly toward: number; readonly pitch: number; readonly heading: number }

const HANG: IdleArm = { raise: 0, toward: 0, pitch: -90, heading: 0 };
export const STILL: Idle = { arms: [HANG, HANG], turn: 0, nod: 0, sway: 0 };
export const WAVE = 2.2;
const smooth = (u: number) => { const t = Math.min(1, Math.max(0, u)); return t * t * (3 - 2 * t); };
/** Up from 0 and back over `long` seconds. */
const bump = (t: number, long: number, edge = 0.4) => smooth(t / edge) * smooth((long - t) / edge);
/** A number from 0 to 1 that belongs to `n`. */
export const own = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Talking with their hands every few seconds, looking from one to the next. */
export function chat(t: number, who: number): Idle {
  const every = 4 + 4 * own(who);
  const s = (t + every * own(who + 50)) % every;
  const up = bump(s, 1.8);
  const talk: IdleArm = { raise: 18 * up, toward: 20, pitch: -90 + (85 + 12 * Math.sin(s * 9)) * up, heading: 10 * up };
  const right = own(who + 9 + Math.floor((t + every * own(who + 50)) / every)) < 0.5;
  return { arms: right ? [HANG, talk] : [talk, HANG], turn: 28 * Math.sin(t * 0.7 + 6 * own(who + 3)), nod: 7 * Math.sin(t * 1.9 + 6 * own(who + 4)) * own(who + 5), sway: 0.08 * Math.sin(t * 0.9 + 6 * own(who + 6)) };
}

/** Arms swinging by how far they've walked, so they stop when the walker does. */
export function stride(gone: number, speed: number): Idle {
  const s = Math.sin((gone / 0.62) * Math.PI) * Math.min(1, speed);
  const arm = (x: number): IdleArm => ({ raise: 24 * Math.abs(x), toward: x > 0 ? 0 : 180, pitch: -90 + 30 * Math.abs(x), heading: x > 0 ? 0 : 180 });
  return { arms: [arm(s), arm(-s)], turn: 0, nod: 0, sway: 0 };
}

/** Standing at home, not quite still. Some hardly move. */
export function fidget(t: number, who: number): Idle {
  const much = 0.25 + 0.75 * own(who + 20);
  return { arms: [HANG, HANG], turn: 30 * much * Math.sin(t * 0.8 + 6 * own(who + 21)) * Math.sin(t * 0.33 + who), nod: 0, sway: 0.14 * much * Math.sin(t * 1.5 + 6 * own(who + 22)) };
}

/** A wave across the square with the right hand, `t` seconds into {@link WAVE}, over whatever else they're doing. */
export function wave(t: number, under: Idle): Idle {
  if (t <= 0 || t >= WAVE) return under;
  const up = bump(t, WAVE);
  return { ...under, turn: under.turn * (1 - up), arms: [under.arms[0], { raise: 95 * up, toward: 75, pitch: -90 + 165 * up, heading: 75 + 90 * Math.sin(t * 13) * up * up }] };
}

/** `idle`, faded toward standing still. */
export function fade(idle: Idle, much: number): Idle {
  const arm = (a: IdleArm): IdleArm => ({ raise: a.raise * much, toward: a.toward, pitch: -90 + (a.pitch + 90) * much, heading: a.heading });
  return { arms: [arm(idle.arms[0]), arm(idle.arms[1])], turn: idle.turn * much, nod: idle.nod * much, sway: idle.sway * much };
}

/** The dials for dancer `d` of whatever list of rigs they're applied to. */
export function idleDials(idle: Idle, d: number): Record<string, number> {
  const out: Record<string, number> = { [`${String(d)}.head.turn`]: idle.turn, [`${String(d)}.head.nod`]: idle.nod };
  (["left", "right"] as const).forEach((side, i) => {
    const a = idle.arms[i === 0 ? 0 : 1];
    out[`${String(d)}.upper-arm-${side}.raise`] = a.raise;
    out[`${String(d)}.upper-arm-${side}.toward`] = a.toward;
    out[`${String(d)}.forearm-${side}.pitch`] = a.pitch;
    out[`${String(d)}.forearm-${side}.heading`] = a.heading;
  });
  return out;
}
