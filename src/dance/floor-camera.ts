/**
 * Where the floor of squares is seen from: the stage, at +z, behind couple 1 in every square. It's the height and distance
 * Ryan picked (2026-12-28, measured from a screenshot of his phone), and it's there from the start and stays put: a camera
 * that moved by itself was disorienting.
 */
import type { Vec } from "./whole-move";

/** What the camera looks at: the middle of the floor. */
export const LOOK_AT: Vec = [0, 0.6, 0];
export const FOV = 45;
/** His screenshot measures 23.8° up. */
const UP = (23.8 * Math.PI) / 180;

/** An upright phone's picture, width over height: his. */
const PHONE = 0.76;

/** How far in front of where a square stands a dancer can go in the middle of a call, and still be seen to their feet (m): the widest of them is a Teacup Chain, or a Track 2. */
const OUT_FRONT = 1.5;
/** How far below straight ahead the bottom of the picture is. */
const DOWN = UP + (FOV * Math.PI) / 360;
/** How far back it has to stand to see the floor that far toward it (m). */
const backToSee = (z: number) => (z + LOOK_AT[1] / Math.tan(DOWN)) / (Math.cos(UP) - Math.sin(UP) / Math.tan(DOWN));
/** How far back it stands (m). Three metres more each side, for the people round the edge: that matters most for one square. A short, wide picture sees less of the floor in front, so there it's that which counts. */
const backFor = (half: { readonly x: number; readonly z: number }, screen: number) => Math.max((1.965 * (half.x + 3)) / Math.min(1.6, screen), 2.2 * half.z, backToSee(half.z + OUT_FRONT));

/** How far to either side of the middle of the floor an upright phone sees from the stage, `z` toward it (m). */
export const seenAt = (half: { readonly x: number; readonly z: number }, z: number): number =>
  Math.tan((FOV * Math.PI) / 360) * PHONE * (backFor(half, PHONE) - z * Math.cos(UP));

/**
 * Where the camera stands, for a floor `half` as wide and deep as this and a picture `screen` times as wide as it's high.
 * His screenshot's floor comes out 24.4 m back, as it was; a bigger or smaller one is seen from as much farther or nearer.
 */
export function stageView(half: { readonly x: number; readonly z: number }, screen: number): Vec {
  const back = backFor(half, screen);
  return [LOOK_AT[0], LOOK_AT[1] + back * Math.sin(UP), LOOK_AT[2] + back * Math.cos(UP)];
}

/** The farthest up or down anyone can look (radians). */
const MOST_TILT = (80 * Math.PI) / 180;

/**
 * Looking round from where the camera stands: what it looks at once a finger has moved `dx`, `dy` pixels over a picture
 * `height` pixels high. The floor goes with the finger, so a drag to the right looks left, and a drag down looks up.
 */
export function look(from: Vec, at: Vec, dx: number, dy: number, height: number): Vec {
  const d: Vec = [at[0] - from[0], at[1] - from[1], at[2] - from[2]];
  const far = Math.max(1e-6, Math.hypot(...d));
  const pixel = (FOV * Math.PI) / 180 / Math.max(1, height);
  const round = Math.atan2(d[0], d[2]) + dx * pixel;
  const tilt = Math.min(MOST_TILT, Math.max(-MOST_TILT, Math.asin(d[1] / far) + dy * pixel));
  return [from[0] + far * Math.cos(tilt) * Math.sin(round), from[1] + far * Math.sin(tilt), from[2] + far * Math.cos(tilt) * Math.cos(round)];
}
