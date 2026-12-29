/**
 * 🧪 Where the squares are in the hall (2026-12-28). Everything is worked out on a floor with its middle at 0, but the hall
 * itself doesn't move: the corner where the back wall meets the wall people gather along is where it always is, so a place
 * seen from the {@link cornerOf corner} is the same place whatever the number of squares. Squares are added away from it.
 */
import { squarePlaces, type SquareSet } from "./square-set";
import { BACK, EDGE, halfFloor, SIDE, sizeOf, type Floor } from "./squaring-up";

export interface Place { readonly x: number; readonly z: number }

/** The door, wide enough for a body with room to sway, and how far along the back wall from the corner it is (m). */
export const DOOR = { wide: 2.4, high: 2.8, along: 11 } as const;

/** Where the squares go, one apart, when they're all set out at once. */
export const setOut = (count: number): Place[] => squarePlaces(count, 1);

/** One more square, without moving any that are dancing: two across, toward the stage, never nearer the walls. */
export function oneMore(places: readonly Place[]): Place[] {
  const right = Math.max(...places.map((p) => p.x));
  const back = Math.min(...places.map((p) => p.z));
  let best = { cost: Infinity, x: right, z: back };
  for (const p of places) for (const [dx, dz] of [[-1, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 1], [-1, 1], [1, 1]] as const) {
    const at = { x: p.x + dx, z: p.z + dz };
    if (at.x > right + 1e-6 || at.z < back - 1e-6) continue;
    if (places.some((q) => Math.abs(q.x - at.x) < 1 - 1e-6 && Math.abs(q.z - at.z) < 1 - 1e-6)) continue;
    const all = [...places, at];
    const left = Math.min(...all.map((q) => q.x));
    const wide = right - left + 1;
    const cost = Math.max(...all.map((q) => q.z)) - back + 3 * Math.max(0, wide - 2) + 0.05 * Math.abs(at.x - (left + right) / 2) + 0.1 * wide;
    if (cost < best.cost) best = { cost, ...at };
  }
  return [...places, { x: best.x, z: best.z }];
}

/** The floor for these squares, set out like `plan`, `aisle` metres between them. */
export function floorOf(sets: readonly SquareSet[], plan: readonly Place[], aisle: number, size = sizeOf(sets)): Floor {
  const apart = 2 * size + aisle;
  const middle = (k: "x" | "z") => (Math.min(...plan.map((p) => p[k])) + Math.max(...plan.map((p) => p[k]))) / 2;
  const [x, z] = [middle("x"), middle("z")];
  return { sets, size, places: plan.map((p) => ({ x: (p.x - x) * apart, z: (p.z - z) * apart })) };
}

/** Where the two walls meet, from the middle of the floor. */
export function cornerOf(floor: Pick<Floor, "places" | "size">): Place {
  const half = halfFloor(floor);
  return { x: half.x + EDGE + SIDE, z: -(half.z + EDGE + BACK) };
}
export function doorOf(floor: Pick<Floor, "places" | "size">): Place {
  const corner = cornerOf(floor);
  return { x: corner.x - DOOR.along, z: corner.z };
}
/** The same place in the hall, from one floor's middle and from another's. */
export const seenFrom = <T extends Place>(p: T, from: Place, to: Place): T => ({ ...p, x: p.x - from.x + to.x, z: p.z - from.z + to.z });
