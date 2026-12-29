/**
 * 🧪 **Coming and going** (2026-12-28, exploratory): people come in by the door and gather, leave by it, or go from one place
 * to another round everyone else. Couples go together and watchers on their own; at the start of the evening some stop by
 * another group before they go and stand with theirs. It's the walk of `walking.ts`, worked out once: a minute or two of it
 * played back fast and slowing to real time, or as it is when there's dancing going on.
 */
import type { CharacterBodyShape } from "../services/body-shapes";
import { rng } from "./body-sample";
import { cornerOf, doorOf } from "./floor-plan";
import type { Spot } from "./square-set";
import { byGroup, roomBetween, type Crowd, type Floor } from "./squaring-up";
import { nth, routes, step, STEP, type Walk, type Walker, type Way } from "./walking";

/** How far behind the wall they come from, and how far in from it they've come through. */
const BEHIND = 1.2;
const THROUGH = 0.9;
/** Anyone still on the way this long after the last has set off (s, evening time) is put in their place. */
const LONGEST = 75;
/** How long the start of the evening takes on screen (s), the last of it slowing down. */
export const LAPSE = 20;
const SLOWING = 4;

export interface Moves {
  /** One for each body. `home` is when they're standing where they'll stay, or gone. */
  readonly walks: readonly Walk[];
  /** When each comes in: 0 for someone who's there already. */
  readonly enters: readonly number[];
  /** When each has gone out by the door; Infinity for anyone who stays. */
  readonly leaves: readonly number[];
  /** How long it is, in evening time (s), and on screen. */
  readonly long: number;
  readonly lapse: number;
  readonly stuck: number;
}
export interface Moving {
  readonly floor: Floor;
  /** Everybody on the floor while it goes on. */
  readonly bodies: readonly CharacterBodyShape[];
  /** Where each is, or undefined if they've yet to come in. */
  readonly from: readonly (Spot | undefined)[];
  /** Where each is going, or undefined if they're leaving. */
  readonly to: readonly (Spot | undefined)[];
  /** Who sets off together. */
  readonly units: readonly (readonly number[])[];
  readonly groups?: readonly (readonly number[])[];
  /** Anyone whose walk is settled already, for the others to go round: where they are `t` seconds in. */
  readonly settled?: ReadonlyMap<number, (t: number) => Spot>;
  /** Where people are dancing. */
  readonly dancing?: readonly { readonly x: number; readonly z: number; readonly r: number }[];
  /** Over how long they set off (s), and whether some stop by another group on the way. */
  readonly spread: number;
  readonly visiting?: boolean;
  readonly seed: number;
}

/** Evening time `t` seconds after it starts on screen, and how much faster than real time that's going. */
export function eveningAt(t: number, long: number, lapse = LAPSE): { at: number; rate: number } {
  const slowing = Math.min(SLOWING, lapse / 2);
  const fast = Math.max(1, (long - slowing / 2) / (lapse - slowing / 2));
  const u = Math.min(lapse, Math.max(0, t));
  const slow = Math.max(0, u - (lapse - slowing));
  const at = fast * u - ((fast - 1) * slow * slow) / (2 * slowing);
  return { at: u >= lapse ? long : Math.min(long, at), rate: fast - ((fast - 1) * slow) / slowing };
}

/** The start of an evening: an empty floor, and everyone in the crowd coming in. */
export function arrival(floor: Floor, watchers: readonly CharacterBodyShape[], crowd: Crowd, seed: number): Moves {
  const units = [...Array.from({ length: 4 * floor.sets.length }, (_, c) => [2 * c, 2 * c + 1]), ...watchers.map((_, i) => [8 * floor.sets.length + i])];
  const moves = moving({ floor, bodies: [...floor.sets.flatMap((s) => s.shapes), ...watchers], from: crowd.spots.map(() => undefined), to: crowd.spots, units, groups: crowd.groups, spread: Math.min(105, 28 + 4 * units.length), visiting: true, seed });
  return { ...moves, lapse: LAPSE };
}

/** Now and then somebody gets boxed in while they dodge someone else; that one's thrown away and drawn again. */
export function moving(all: Moving): Moves {
  let moves = draw(all, all.seed + 77);
  for (let k = 1; k < 5 && moves.stuck > 0; k++) moves = draw(all, all.seed + 77 + 1000 * k);
  return moves;
}

function draw({ floor, bodies, from, to, units: sets, groups = [], settled = new Map(), dancing = [], spread, visiting = false }: Moving, seed: number): Moves {
  const r = rng(seed);
  const near = (a: Spot | undefined, b: Spot | undefined) => (a === undefined || b === undefined ? Infinity : Math.hypot(a.x - b.x, a.z - b.z) - 1e-4);
  const table = roomBetween(bodies).map((row, i) => row.map((room, j) => (i === j ? room : Math.min(room, near(from[i], from[j]), near(to[i], to[j])))));
  const need = (i: number, j: number) => nth(nth(table, i), j);
  const door = doorOf(floor);
  const corner = cornerOf(floor);
  const outside: Spot = { x: door.x, z: door.z - BEHIND, yaw: Math.PI };
  const inside: Spot = { x: door.x, z: door.z + THROUGH, yaw: Math.PI };
  const middle = (g: readonly number[]) => {
    const at = g.flatMap((i) => to[i] ?? []);
    return { at, x: at.reduce((s, p) => s + p.x, 0) / Math.max(1, at.length), z: at.reduce((s, p) => s + p.z, 0) / Math.max(1, at.length) };
  };
  // Nobody cuts through the middle of a group, even one that's still gathering: it would close round them. Nor through a square.
  const talking = [...groups.map((g) => { const { at, x, z } = middle(g); return { x, z, r: Math.max(0, ...at.map((p) => Math.hypot(p.x - x, p.z - z))) }; }), ...dancing.map((d) => ({ ...d, cost: 40 }))];
  const w = corner.x - 0.5;
  const h = -corner.z - 1;

  const units = sets.map((who) => ({ who, k: r() })).sort((a, b) => a.k - b.k).map(({ who }) => who);
  const goes = bodies.map(() => 0);
  units.forEach((who, k) => { const t = 0.5 + ((k + 0.6 * r()) / units.length) * spread; who.forEach((i, n) => { goes[i] = t + 0.9 * n; }); });

  // Some stop by a group that's already begun, on the side toward the floor, before they go to their own.
  const visits: (Spot | undefined)[] = bodies.map(() => undefined);
  const lingers = bodies.map(() => 0);
  const groupOf = (i: number) => groups.findIndex((g) => g.includes(i));
  if (visiting) units.forEach((who, k) => {
    if (k < 1 || k > units.length * 0.75 || r() > 0.55) return;
    const own = groupOf(nth(who, 0));
    const begun = [...new Set(units.slice(0, k).flat().map(groupOf))].filter((g) => g !== own && g >= 0);
    if (begun.length === 0) return;
    const c = middle(nth(groups, nth(begun, Math.floor(r() * begun.length))));
    const taken: { i: number; spot: Spot }[] = [];
    for (const i of who) {
      const others = [...visits.flatMap((s, j) => (s === undefined ? [] : [{ i: j, spot: s }])), ...taken];
      const spot = byGroup(i, c, to, need, (p) => others.every(({ i: j, spot: s }) => Math.hypot(p.x - s.x, p.z - s.z) > need(i, j) + 0.1));
      if (spot === undefined) return;
      taken.push({ i, spot });
    }
    const long = 10 + 14 * r();
    for (const { i, spot } of taken) { visits[i] = spot; lingers[i] = long; }
  });

  const now = bodies.map((_, i): Walker & { goals: Spot[]; way: Way | undefined; until: number; home: number; looked: number } => {
    const here = from[i];
    const end = to[i];
    const visit = visits[i];
    const still = here !== undefined && end !== undefined && Math.hypot(here.x - end.x, here.z - end.z) < 1e-6 && Math.cos(here.yaw - end.yaw) > 1 - 1e-9;
    const on = [...(visit === undefined ? [] : [visit]), ...[end ?? outside]];
    return {
      ...(here ?? { ...outside, yaw: 0 }), vx: 0, vz: 0, gone: 0, held: 0, aside: 0, asideWay: 0, there: here !== undefined, pace: 1.3 + 0.35 * r(), absent: here === undefined,
      goals: still ? [here] : here === undefined ? on : [here, ...on], way: undefined, until: still ? 0 : nth(goes, i), home: settled.has(i) ? 0 : -1, looked: 0,
    };
  });
  const walk = (i: number, goal: Spot, spare: number): Way => {
    // Round where people will stand, or where they've stopped on the way.
    const still = now.map((q, j): Spot => (q.there && q.absent !== true && !settled.has(j) ? q : (to[j] ?? { x: 1e3, z: 1e3, yaw: 0 })));
    const leaving = goal === outside;
    const on = routes(i, leaving ? inside : goal, still, (a, b) => need(a, b) + spare, w, h, talking);
    // On the way out they go on through the door; on the way in, clear of it before they turn.
    if (leaving) return (x, z) => (Math.hypot(x - inside.x, z - inside.z) < 0.8 || (z < inside.z && Math.abs(x - door.x) < 0.8) ? { x: door.x + 0.6 * (x - door.x), z: outside.z } : on(x, z));
    return (x, z) => (z < door.z + THROUGH - 0.1 ? inside : on(x, z));
  };
  const at = now.map((p) => [[p.x, p.z, p.yaw, 0] as [number, number, number, number]]);
  const enters = from.map((p) => (p === undefined ? Infinity : 0));
  const leaves = bodies.map(() => Infinity);
  let t = 0;
  while (now.some((p) => p.home < 0) && t < spread + LONGEST) {
    t += STEP;
    now.forEach((p, i) => {
      const known = settled.get(i);
      if (known !== undefined) {
        const q = known(t);
        Object.assign(p, { vx: (q.x - p.x) / STEP, vz: (q.z - p.z) / STEP, x: q.x, z: q.z, yaw: q.yaw });
        return;
      }
      if (p.home >= 0) return;
      if (p.absent === true) {
        // In when it's their turn and the doorway is clear.
        if (t < nth(goes, i) || now.some((q, j) => q.absent !== true && Math.hypot(q.x - p.x, q.z - p.z) < need(i, j) + 0.1)) return;
        p.absent = false;
        enters[i] = t;
      }
      const goal = p.goals[0];
      if (goal === undefined) return;
      // Held up, they look for another way, with room to spare: the grid finds gaps that a body doesn't quite fit.
      if (p.aside > p.looked) { p.looked = p.aside; p.way = undefined; }
      if (!p.there) {
        p.way ??= walk(i, goal, p.looked > 0 ? 0.15 : 0);
        if (step(p, i, goal, p.way, now, need, t, r)) p.until = t + (p.goals.length > 1 ? nth(lingers, i) : 0);
        // Out of the door and gone.
        if (goal === outside && p.z < door.z - 0.7) { p.home = t; p.absent = true; leaves[i] = t; }
        return;
      }
      if (t < p.until) return;
      p.goals.shift();
      p.way = undefined;
      p.looked = 0;
      p.aside = 0;
      if (p.goals.length > 0) { p.there = false; return; }
      p.home = t;
    });
    at.forEach((track, i) => { const p = nth(now, i); track.push([p.x, p.z, p.yaw, p.gone]); });
  }
  let stuck = 0;
  now.forEach((p, i) => {
    if (p.home >= 0) return;
    stuck += 1;
    p.home = t;
    const e = to[i];
    if (e === undefined) leaves[i] = t;
    else { nth(at, i).push([e.x, e.z, e.yaw, p.gone]); enters[i] = Math.min(t, nth(enters, i)); }
  });
  return { walks: now.map((p, i) => ({ at: nth(at, i), home: p.home })), enters, leaves, long: t, lapse: Math.min(12, Math.max(5, t / 5)), stuck };
}
