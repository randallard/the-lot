/**
 * 🧪 **Hands joined while they stand** (2026-12-28, exploratory): Hands Up all along a wave and across a column, and a couple's
 * inside hands in a two-faced line, and everybody's in a circle. Every call from there starts with these and every call to there ends with them (`called.ts`),
 * so a hand that's still wanted is never let go. Worked out once for each square in each place.
 */
import { DANCERS, formationOf, slotOf, type FormationId, type SquareSet as Placements } from "square-one";
import { inStar, isInStar } from "./in-star";
import { gripOf, holding, type Grip } from "./in-twos";
import { DIAMONDS, allStanding, halfOf, isInPairs, isThar, nth, TAGS, TIDAL, type Spot, type SquareSet } from "./square-set";

/** A hand between two of them, the lower number first, by each one's arm: 0 is their left. */
export interface Joined { readonly pair: readonly [number, number]; readonly sides: readonly [0 | 1, 0 | 1]; readonly up: boolean; readonly grip: Grip }

const JOINED: ReadonlySet<FormationId> = new Set<FormationId>(["rh-parallel-waves", "lh-parallel-waves", "rh-two-faced-lines", "lh-two-faced-lines", "rh-columns", "lh-columns", ...TAGS, ...TIDAL, ...DIAMONDS, "circle", "alamo-ring"]);

/** How near these two are when they turn or walk hand in hand. */
export const closeOf = (s: SquareSet, a: number, b: number): number => Math.max(2 * halfOf(s, Math.min(a, b), Math.max(a, b)), nth(nth(s.need, a), b) + 0.05);

const grips = new WeakMap<SquareSet, Map<string, Grip>>();
/** The same grip for the same two hands wherever they are: it has to do for standing, for turning close, and for meeting face to face. */
function gripFor(s: SquareSet, a: number, b: number, sides: readonly [0 | 1, 0 | 1], up: boolean, at: readonly [Spot, Spot]): Grip {
  const mine = grips.get(s) ?? new Map<string, Grip>();
  grips.set(s, mine);
  const key = [a, b, ...sides].join(" ");
  const known = mine.get(key);
  if (known !== undefined) return known;
  const [p, q] = at;
  const [x, z] = [(p.x + q.x) / 2, (p.z + q.z) / 2];
  const k = closeOf(s, a, b) / Math.hypot(p.x - q.x, p.z - q.z);
  const near = (o: Spot): Spot => ({ x: x + (o.x - x) * k, z: z + (o.z - z) * k, yaw: o.yaw });
  // Hands Up are often taken face to face, and held while they turn to stand beside each other.
  const facing = (o: Spot, to: Spot, u: number): Spot => {
    const by = Math.atan2(to.x - o.x, to.z - o.z) - o.yaw;
    return { ...near(o), yaw: o.yaw + u * Math.atan2(Math.sin(by), Math.cos(by)) };
  };
  const turned = (up ? [0, 0.25, 0.5, 0.75, 1] : [0]).map((u) => [facing(p, q, u), facing(q, p, u)] as const);
  const grip = gripOf([nth(s.shapes, a), nth(s.shapes, b)], sides, up, [at, ...turned]);
  mine.set(key, grip);
  return grip;
}

const known = new WeakMap<SquareSet, WeakMap<Placements, readonly Joined[]>>();
/** Every hand joined between two of them, standing here. None in a formation that doesn't. */
export function joinedIn(s: SquareSet, at: Placements): readonly Joined[] {
  const mine = known.get(s) ?? new WeakMap<Placements, readonly Joined[]>();
  known.set(s, mine);
  const list = mine.get(at) ?? work(s, at);
  mine.set(at, list);
  return list;
}
function work(s: SquareSet, at: Placements): readonly Joined[] {
  const formation = formationOf(at);
  // Hands across the middle, two and two: the boys' left, or the girls' right.
  const star = inStar(at);
  if (star !== null) {
    const by = star === "boys" ? 0 : 1;
    const spots = allStanding(s, at);
    return DANCERS.flatMap((me, a) => DANCERS.flatMap((you, b): Joined[] => (a < b && isInStar(a, star) && isInStar(b, star) && at[me].x === -at[you].x && at[me].y === -at[you].y ? [{ pair: [a, b], sides: [by, by], up: true, grip: gripFor(s, a, b, [by, by], true, [nth(spots, a), nth(spots, b)]) }] : [])));
  }
  if (isInPairs(formation)) {
    // Each couple's inside hands, down between them.
    const spots = allStanding(s, at);
    return DANCERS.flatMap((me, a) => DANCERS.flatMap((you, b): Joined[] => {
      const [p, q] = [at[me], at[you]];
      if (a >= b || Math.sign(p.x) !== Math.sign(q.x) || Math.sign(p.y) !== Math.sign(q.y)) return [];
      // Counterclockwise the inside one's on the left, with the other by the right.
      const left = (Math.max(Math.abs(p.x), Math.abs(p.y)) === 1) === (formation === "promenade");
      const sides = left ? [1, 0] as const : [0, 1] as const;
      return [{ pair: [a, b], sides, up: false, grip: gripFor(s, a, b, sides, false, [nth(spots, a), nth(spots, b)]) }];
    }));
  }
  if (isThar(formation)) {
    // Two and two across the star, and each of them with whoever's outside, by the other hand.
    const [star, arm] = formation === "thar" ? [1, 0] as const : [0, 1] as const;
    const spots = allStanding(s, at);
    return DANCERS.flatMap((me, a) => DANCERS.flatMap((you, b): Joined[] => {
      const [p, q] = [at[me], at[you]];
      const across = p.x === -q.x && p.y === -q.y && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;
      if (a >= b || !(across || (Math.sign(p.x) === Math.sign(q.x) && Math.sign(p.y) === Math.sign(q.y)))) return [];
      const sides = across ? [star, star] as const : [arm, arm] as const;
      return [{ pair: [a, b], sides, up: true, grip: gripFor(s, a, b, sides, true, [nth(spots, a), nth(spots, b)]) }];
    }));
  }
  if (formation === null || !JOINED.has(formation)) return [];
  const spots = allStanding(s, at);
  return DANCERS.flatMap((me, a) => DANCERS.flatMap((you, b): Joined[] => {
    const [p, q] = [at[me], at[you]];
    // Next to each other round a circle; or anywhere else, across the way they both face.
    const apart = Math.abs((slotOf(p) ?? 0) - (slotOf(q) ?? 0));
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    const rad = (p.facing * Math.PI) / 180;
    if (b <= a || (formation === "circle" || formation === "alamo-ring" ? apart !== 1 && apart !== 7 : Math.abs(dx) + Math.abs(dy) !== 2 || Math.abs(dx * Math.cos(rad) + dy * Math.sin(rad)) > 0.1)) return [];
    // The nearer two of two diamonds are only back to back, more or less.
    if (DIAMONDS.has(formation) && Math.sign(p.x + p.y) !== Math.sign(q.x + q.y)) return [];
    const [u, v] = [nth(spots, a), nth(spots, b)];
    const side = (o: Spot, to: Spot): 0 | 1 => ((to.x - o.x) * Math.cos(o.yaw) - (to.z - o.z) * Math.sin(o.yaw) > 0 ? 0 : 1);
    const sides = [side(u, v), side(v, u)] as const;
    const up = sides[0] === sides[1];
    // The couples outside a tag stand as they do beside any four who are dancing.
    if (!up && TAGS.has(formation)) return [];
    return [{ pair: [a, b], sides, up, grip: gripFor(s, a, b, sides, up, [u, v]) }];
  }));
}

const poses = new WeakMap<SquareSet, WeakMap<Placements, readonly Record<string, number>[]>>();
/** Each dancer's arms, standing here, in dials for dancer 0. */
export function standingHands(s: SquareSet, at: Placements): readonly Readonly<Record<string, number>>[] {
  const mine = poses.get(s) ?? new WeakMap<Placements, readonly Record<string, number>[]>();
  poses.set(s, mine);
  const known8 = mine.get(at);
  if (known8 !== undefined) return known8;
  const spots = allStanding(s, at);
  const hands: Record<string, number>[] = DANCERS.map(() => ({}));
  for (const { pair: [a, b], sides, up, grip } of joinedIn(s, at)) {
    const dials = holding([nth(s.shapes, a), nth(s.shapes, b)], sides, up, () => [nth(spots, a), nth(spots, b)], -Infinity, Infinity, grip);
    Object.assign(nth(hands, a), dials[0](0, 0));
    Object.assign(nth(hands, b), dials[1](0, 0));
  }
  mine.set(at, hands);
  return hands;
}
