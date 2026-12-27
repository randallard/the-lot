/**
 * 🧪 Keeps two held hands on the same side of each other (2026-12-26).
 *
 * The solve holds two hand centres a palm apart but doesn't say which way round, and neither does
 * anything that keeps a move smooth: sprout → ember's Star Thru came back with her hand circling his
 * two full turns over the hold, on every one of 32 seeds (Ryan: *"her hand does a full rotation around
 * his through his wrist"*). So after the solve, the direction from his hand to hers is averaged over
 * neighbouring samples. The point between the hands and all the elbows stay where the solve put them;
 * each hand moves at most a few centimetres.
 */
import { armPoints, armThrough, toFloor, WEIGHTS, wornBody, type Body, type Frame, type Vec } from "./whole-move";

/** How many samples either side the direction is averaged over (a Gaussian's sigma). */
const SPREAD = 4;
/** Samples after the hands join over which the averaged direction comes in, so joining doesn't jump. */
const EASE_IN = 3;

const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: Vec, b: Vec, k: number): Vec => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const size = (a: Vec) => Math.hypot(a[0], a[1], a[2]);

interface Held { readonly from: number; readonly beau: 0 | 1; readonly belle: 0 | 1 }

/** `frames` with the hold from `hold.from` to the end steadied. A frame before it comes back untouched. */
export function steadyHold(frames: readonly Frame[], bodies: readonly [Body, Body], hold: Held): Frame[] {
  const last = Math.max(1, frames.length - 1);
  const palm = WEIGHTS.clasp * (bodies[0].handR + bodies[1].handR);
  const sides = [hold.beau, hold.belle] as const;
  const at = frames.map((f, i) => {
    if (i / last < hold.from) return null;
    const point = (d: 0 | 1) => {
      const body = wornBody(bodies[d], f[d].grow ?? 0);
      const p = armPoints(body, sides[d], f[d].arms[sides[d]]);
      return { body, elbow: toFloor(p.e, f[d]), hand: toFloor(p.h, f[d]) };
    };
    const beau = point(0);
    const belle = point(1);
    return { beau, belle, apart: minus(belle.hand, beau.hand) };
  });
  const first = at.findIndex((p) => p !== null);
  return frames.map((f, i) => {
    const here = at[i];
    if (here === undefined || here === null) return f;
    let sum: Vec = [0, 0, 0];
    at.forEach((p, j) => { if (p !== null) sum = plus(sum, p.apart, Math.exp(-((i - j) ** 2) / (2 * SPREAD * SPREAD))); });
    const l = size(sum);
    if (l < 1e-9) return f;
    // Never further apart than the solve had them, nor than a palm and a centimetre.
    const steady = plus([0, 0, 0], sum, Math.min(size(here.apart), palm + 0.01) / l);
    const u = Math.min(1, (i - first) / EASE_IN);
    const apart = plus(here.apart, minus(steady, here.apart), u);
    const mid = plus(here.beau.hand, here.apart, 0.5);
    const reach = (d: 0 | 1, p: { body: Body; elbow: Vec }, hand: Vec): Frame[0] => {
      const arms: Frame[0]["arms"] = [f[d].arms[0], f[d].arms[1]];
      arms[sides[d]] = armThrough(p.body, sides[d], f[d], p.elbow, hand);
      return { ...f[d], arms };
    };
    return [reach(0, here.beau, plus(mid, apart, -0.5)), reach(1, here.belle, plus(mid, apart, 0.5))];
  });
}
