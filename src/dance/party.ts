/**
 * 🧪 **Who's in the hall** (2026-12-28), and what changing the number of squares does to them: Ryan, "would be really cool if
 * changing the number of squares caused people to leave or arrive rather than reset". While they're chatting, more come in or
 * some go, and everyone else stays where they are. While there's calling nobody leaves; a new square walks in, stands ready,
 * and dances from the top of the next figure. Pure: a new {@link Party} each time, played back by a {@link Clock}.
 *
 * Every place that comes out of here is measured from the corner of the hall (`floor-plan.ts`).
 */
import type { Danced, SquareSet as Placements } from "square-one";
import type { CharacterBodyShape } from "../services/body-shapes";
import { arrival, eveningAt, moving, type Moves } from "./arrival";
import { samplePair } from "./body-sample";
import { cornerOf, floorOf, oneMore, seenFrom, setOut, type Place } from "./floor-plan";
import { fallenBack } from "./fall-back";
import { drawnNow, OUT, type In } from "./get-in";
import { called } from "./called";
import type { Cast } from "../dancers/cast";
import { ownEyes } from "../dancers/own-eyes";
import { rolledBy, type Rolling } from "./rolling";
import { goneBy, leftOver } from "./star-turns";
import { allStanding, squareOf, type Spot, type SquareSet } from "./square-set";
import { byGroup, gathering, halfFloor, homesOf, hurryHome, roomBetween, squaringUp, wavesOf, type Crowd, type Floor, type SquaringUp } from "./squaring-up";
import { nth, walkAt, type Walk } from "./walking";

/** Past every made-up dancer. */
const WATCHERS = 20000;
/** Two people watching, and one more for each square. */
const watching = (squares: number) => 2 + squares;

/** Squaring up, once they've been told to, for the first `squares` squares. */
export interface Up { readonly squares: number; readonly corner: Place; readonly walks: SquaringUp; readonly waves: readonly (number | undefined)[]; readonly settled: number; /** When a call cut it short. */ readonly cut?: number }
/** Squares that came in while there was calling, and who came to watch: their walks, from `clock`. */
export interface Late { readonly clock: number; readonly corner: Place; readonly squares: readonly number[]; readonly watchers: readonly number[]; readonly moves: Moves }
/** People coming, going or moving over while the rest chat. Bodies are dancers, watchers, then whoever's leaving. */
export interface Change { readonly corner: Place; readonly moves: Moves; readonly leaving: readonly { readonly shape: CharacterBodyShape; readonly who: Who }[]; readonly why: "opening" | "more" | "fewer" | "over" }

export interface Party {
  readonly first: number;
  readonly cast: Cast;
  readonly aisle: number;
  readonly sets: readonly SquareSet[];
  readonly watchers: readonly CharacterBodyShape[];
  readonly plan: readonly Place[];
  readonly floor: Floor;
  readonly corner: Place;
  /** Where they chat, and who with, from `crowdCorner`. Undefined for a dancer who came in to dance. */
  readonly crowd: { readonly spots: readonly (Spot | undefined)[]; readonly groups: Crowd["groups"] };
  readonly crowdCorner: Place;
  readonly change?: Change | undefined;
  readonly up?: Up;
  readonly late: readonly Late[];
}
/** What the hall is doing, written every frame. */
export interface Clock {
  /** Seconds on screen. */
  clock: number;
  /** Seconds into a {@link Change}, or null once it's over. */
  arriving: number | null;
  /** Seconds since "square up", or null before it. */
  since: number | null;
  /** Where everyone stood before the call they're dancing, or stands now if there isn't one; the call; and how far into it they are. */
  stand: Placements;
  call: Danced | null;
  beat: number;
  /** Whether heads or sides are waiting in the middle, and whether they're backing out, `beat` beats into it (`get-in.ts`). */
  in?: In | null;
  out?: boolean;
  /** How far facing lines have fallen back while they wait, 0 to 1 (`fall-back.ts`). */
  apart?: number;
  /** How far round a thar's star has backed up while they wait, and how fast it's going, or was when the call began (`star-turns.ts`). */
  turned?: number;
  turning?: number;
  /** Who's already into an & Roll that's coming, or was as it began (`rolling.ts`). */
  rolling?: Rolling | null;
  /** 1 at ease, 0 standing still for the call. */
  ease: number;
  /** Late squares that are dancing now. */
  readonly joined: Set<number>;
}
export type Who = { readonly dancer: number } | { readonly watcher: number };

const setsOf = (first: number, from: number, to: number, cast: Cast): SquareSet[] =>
  Array.from({ length: Math.max(0, to - from) }, (_, k) => squareOf([0, 1, 2, 3].flatMap((c) => samplePair(first + 4 * (from + k) + c).shapes).map((made, i) => cast[8 * (from + k) + i] ?? ownEyes(made))));
const watchersOf = (first: number, count: number) => Array.from({ length: watching(count) }, (_, i) => ownEyes(samplePair(WATCHERS + first + i).shapes[0]));
const ORIGIN: Place = { x: 0, z: 0 };

/** The start of an evening, with everyone still to come. */
export function newParty(count: number, first: number, aisle: number, cast: Cast = []): Party {
  const sets = setsOf(first, 0, count, cast);
  const watchers = watchersOf(first, count);
  const plan = setOut(count);
  const floor = floorOf(sets, plan, aisle);
  const corner = cornerOf(floor);
  const crowd = gathering(floor, watchers, first);
  return { first, cast, aisle, sets, watchers, plan, floor, corner, crowd, crowdCorner: corner, late: [], change: { corner, moves: arrival(floor, watchers, crowd, first), leaving: [], why: "opening" } };
}

/** Where someone is, from the corner of the hall, and what they've been doing; undefined if they aren't in it. */
export interface Here { readonly p: Spot; readonly gone: number; readonly speed: number; readonly doing: "chatting" | "coming" | "squaring" | "late" | "dancing" }
const along = (walk: Walk, t: number, corner: Place, doing: Here["doing"]): Here => {
  const { gone, speed, ...p } = walkAt(walk, t);
  return { p: seenFrom(p, corner, ORIGIN), gone, speed, doing };
};
/** Where one of a square's eight is, dancing or waiting for the next call. */
export const danceAt = (s: SquareSet, now: Pick<Clock, "stand" | "call" | "beat" | "in" | "out" | "apart" | "turned" | "turning" | "rolling">, d: number): Spot => {
  const { from, danced } = drawnNow(now);
  const there = danced === null ? fallenBack(nth(allStanding(s, from), d), now.apart ?? 0) : called(s, from, danced).spot(d, now.beat);
  const facing = now.call?.call.call === "and-roll" ? nth(allStanding(s, from), d).yaw : there.yaw;
  const spot = { ...there, yaw: facing + rolledBy(now.rolling, d, now.call, now.beat) };
  const star = { turned: now.turned ?? 0, turning: now.turning ?? 0 };
  const round = now.out === true ? leftOver(star, now.beat, OUT) : now.call === null || danced === null ? star.turned : leftOver(star, now.beat, called(s, from, danced).beats);
  const by = goneBy(now.stand, d, round, now.in ?? null);
  if (by === 0) return spot;
  // Everybody round the middle of the set.
  const [sin, cos] = [Math.sin(by), Math.cos(by)];
  return { x: spot.x * cos + spot.z * sin, z: spot.z * cos - spot.x * sin, yaw: spot.yaw + by };
};
const bodyOfWho = (party: Party, who: Who) => ("dancer" in who ? who.dancer : 8 * party.sets.length + who.watcher);

/** Where one of the bodies in a change is, `rate` times as fast as real. */
export function changing({ corner, moves }: Change, body: number, arriving: number): (Here & { readonly rate: number }) | undefined {
  const { at, rate } = eveningAt(arriving, moves.long, moves.lapse);
  if (at < nth(moves.enters, body) || at >= nth(moves.leaves, body)) return undefined;
  return { ...along(nth(moves.walks, body), at, corner, "coming"), rate };
}

export function whereIs(party: Party, now: Clock, who: Who): (Here & { readonly rate?: number }) | undefined {
  const body = bodyOfWho(party, who);
  if (now.arriving !== null && party.change !== undefined) return changing(party.change, body, now.arriving);
  if (now.since !== null && party.up !== undefined) {
    const { up } = party;
    if ("dancer" in who) {
      const square = Math.floor(who.dancer / 8);
      const late = party.late.find((l) => l.squares.includes(square));
      if (late === undefined ? now.ease <= 0 : now.joined.has(square)) {
        const p = danceAt(nth(party.sets, square), now, who.dancer % 8);
        const at = nth(party.floor.places, square);
        return { p: { x: p.x + at.x - party.corner.x, z: p.z + at.z - party.corner.z, yaw: p.yaw }, gone: 0, speed: 0, doing: "dancing" };
      }
      if (late === undefined) return along(nth(up.walks.walks, who.dancer), now.since, up.corner, "squaring");
      return lately(late, 8 * late.squares.indexOf(square) + (who.dancer % 8), now.clock);
    }
    const late = party.late.find((l) => l.watchers.includes(who.watcher));
    if (late !== undefined) return lately(late, 8 * late.squares.length + late.watchers.indexOf(who.watcher), now.clock);
  }
  const spot = party.crowd.spots[body];
  return spot === undefined ? undefined : { p: seenFrom(spot, party.crowdCorner, ORIGIN), gone: 0, speed: 0, doing: "chatting" };
}
function lately({ clock, corner, moves }: Late, body: number, now: number): Here | undefined {
  const t = now - clock;
  return t < nth(moves.enters, body) ? undefined : along(nth(moves.walks, body), t, corner, "late");
}

/** How long someone who came in late has been standing in their place (s); below 0, still on the way. */
export function readyFor(party: Party, square: number, now: number): number {
  const late = party.late.find((l) => l.squares.includes(square));
  if (late === undefined) return Infinity;
  const from = 8 * late.squares.indexOf(square);
  return now - late.clock - Math.max(...late.moves.walks.slice(from, from + 8).map((w) => w.home));
}

const everyone = (sets: readonly SquareSet[], watchers: readonly CharacterBodyShape[]) => [...sets.flatMap((s) => s.shapes), ...watchers];

/** Back to chatting, if they weren't, with this many squares: some come, some go, and whoever can stays where they are. */
export function gathered(party: Party, now: Clock, count: number, aisle = party.aisle): Party {
  const old = party.sets.length;
  const sets = [...party.sets.slice(0, count), ...setsOf(party.first, old, count, party.cast)];
  const watchers = [...party.watchers.slice(0, watching(count)), ...watchersOf(party.first, count).slice(party.watchers.length)];
  const plan = setOut(count);
  const floor = floorOf(sets, plan, aisle);
  const corner = cornerOf(floor);
  const people: Who[] = [...Array.from({ length: 8 * count }, (_, dancer) => ({ dancer })), ...watchers.map((_, watcher) => ({ watcher }))];
  const known = (who: Who) => ("dancer" in who ? who.dancer < 8 * old : who.watcher < party.watchers.length);
  // The same people by their numbers in the old party, and in this one.
  const was = new Map(people.flatMap((who, i) => (known(who) ? [[bodyOfWho(party, who), i] as const] : [])));
  const kept = people.map((who): Spot | undefined => {
    const spot = known(who) ? party.crowd.spots[bodyOfWho(party, who)] : undefined;
    return spot && seenFrom(spot, party.crowdCorner, corner);
  });
  const groups = party.crowd.groups.map((g) => g.flatMap((i) => was.get(i) ?? [])).filter((g) => g.length > 0);
  const crowd = gathering(floor, watchers, party.first + 1000 * count + Math.floor(now.clock * 10), { spots: kept, groups });
  const here = (who: Who): Spot | undefined => { const at = whereIs(party, now, who); return at && seenFrom(at.p, ORIGIN, corner); };
  const from = people.map((who) => (known(who) ? here(who) : undefined));
  const gone: Who[] = [...Array.from({ length: Math.max(0, 8 * (old - count)) }, (_, k) => ({ dancer: 8 * count + k })), ...party.watchers.slice(watchers.length).map((_, k) => ({ watcher: watchers.length + k }))];
  const leaving = gone.flatMap((who) => {
    const spot = here(who);
    return spot === undefined ? [] : [{ who, spot, shape: "dancer" in who ? nth(nth(party.sets, Math.floor(who.dancer / 8)).shapes, who.dancer % 8) : nth(party.watchers, who.watcher) }];
  });
  const next = { first: party.first, cast: party.cast, aisle, sets, watchers, plan, floor, corner, crowd, crowdCorner: corner, late: [] };
  const all = [...from, ...leaving.map(({ spot }) => spot)];
  const to = [...crowd.spots, ...leaving.map(() => undefined)];
  if (all.every((p, i) => { const q = to[i]; return p !== undefined && q !== undefined && Math.hypot(p.x - q.x, p.z - q.z) < 1e-6; })) return next;
  // Couples together, both of them already here or both still outside.
  const units: number[][] = [];
  const couple = new Map<string, number[]>();
  [...people, ...leaving.map(({ who }) => who)].forEach((who, i) => {
    if (!("dancer" in who)) { units.push([i]); return; }
    const key = `${String(Math.floor(who.dancer / 2))} ${String(all[i] === undefined)}`;
    const mine = couple.get(key);
    if (mine === undefined) { const unit = [i]; couple.set(key, unit); units.push(unit); } else mine.push(i);
  });
  const busy = units.filter((u) => u.some((i) => { const [p, q] = [all[i], to[i]]; return p === undefined || q === undefined || Math.hypot(p.x - q.x, p.z - q.z) > 1e-6; }));
  const coming = busy.filter((u) => u.some((i) => all[i] === undefined)).length;
  const going = busy.filter((u) => u.some((i) => to[i] === undefined)).length;
  const moves = moving({ floor, bodies: [...everyone(sets, watchers), ...leaving.map(({ shape }) => shape)], from: all, to, units: busy, groups: crowd.groups, spread: Math.min(105, 4 + 3.5 * coming + 2.5 * going + 0.8 * (busy.length - coming - going)), seed: party.first + count });
  return { ...next, change: { corner, moves, leaving, why: count > old ? "more" : leaving.length > 0 ? "fewer" : "over" } };
}

/** Told to square up. */
export function squared(party: Party): Party {
  const { floor, corner, watchers, crowd } = party;
  const walks = squaringUp(floor, watchers, party.first, { spots: crowd.spots.map((s) => { if (s === undefined) throw new RangeError("party: nowhere to square up from"); return s; }), groups: crowd.groups });
  const { waves, settled } = wavesOf(walks, party.sets.length);
  return { ...party, change: undefined, late: [], up: { squares: party.sets.length, corner, walks, waves, settled } };
}

/** There's a call and they're still squaring up: everyone hurries home. Nothing changes if they're all there, or hurrying already. */
export function hurried(party: Party, now: Clock): Party {
  const { up } = party;
  if (up === undefined || now.since === null || now.since >= up.settled || up.cut !== undefined) return party;
  const cut = now.since;
  const walks = hurryHome(up.walks, cut, party.first + Math.round(cut * 10));
  return { ...party, up: { ...up, walks, cut, waves: up.waves.map((at) => (at !== undefined && at < cut ? at : undefined)), settled: walks.done } };
}

/** More squares while there's calling: they come in, go round the dancing, and stand ready. Nobody else is disturbed. */
export function joined(party: Party, now: Clock, count: number): Party {
  const old = party.sets.length;
  if (count <= old || party.up === undefined || now.since === null) return party;
  const fresh = setsOf(party.first, old, count, party.cast);
  const sets = [...party.sets, ...fresh];
  const watchers = [...party.watchers.slice(0, watching(count)), ...watchersOf(party.first, count).slice(party.watchers.length)];
  let { plan } = party;
  for (let k = old; k < count; k++) plan = oneMore(plan);
  // Set out by the size it was: a bigger dancer among the new ones doesn't move everyone else.
  const floor = floorOf(sets, plan, party.aisle, party.floor.size);
  const corner = cornerOf(floor);
  const half = halfFloor(floor);
  const homes = homesOf(floor);
  const newWatchers = watchers.slice(party.watchers.length);
  const settled: Who[] = [...Array.from({ length: 8 * old }, (_, dancer) => ({ dancer })), ...party.watchers.map((_, watcher) => ({ watcher }))];
  const bodies = [...everyone(fresh, newWatchers), ...everyone(party.sets, party.watchers)];
  const n = 8 * fresh.length + newWatchers.length;
  const since = now.since;
  // Where they'll be as it goes on. Dancers count as standing at home: nobody walks through a square.
  const path = (who: Who) => (t: number): Spot => {
    const ahead: Clock = { ...now, clock: now.clock + t, since: since + t, ease: 1, joined: new Set() };
    const at = whereIs(party, ahead, who);
    // Not in yet: well out of the way.
    return at === undefined ? { x: 1e3 + bodyOfWho(party, who) * 10, z: 1e3, yaw: 0 } : seenFrom(at.p, ORIGIN, corner);
  };
  const paths = new Map(settled.map((who, k) => [n + k, path(who)]));
  const LAST = 1e4;
  const ends = settled.map((_, k) => nth([...paths.values()], k)(LAST));
  const table = roomBetween(bodies);
  const need = (i: number, j: number) => nth(nth(table, i), j);
  // A new watcher stands with those who are there already.
  const to: (Spot | undefined)[] = [...homes.slice(8 * old), ...newWatchers.map(() => undefined), ...ends];
  const crowdSpots = party.crowd.spots.map((s) => s && seenFrom(s, party.crowdCorner, corner));
  newWatchers.forEach((_, k) => {
    const me = 8 * fresh.length + k;
    const clear = (p: Spot) => p.x < half.x + 3 && p.z > -half.z - 3 && (Math.abs(p.x) > half.x || Math.abs(p.z) > half.z);
    const by = party.crowd.groups.map((g) => g.filter((i) => i >= 8 * old).flatMap((i) => crowdSpots[i] ?? [])).filter((g) => g.length > 0)
      .map((g) => ({ x: g.reduce((s, p) => s + p.x, 0) / g.length, z: g.reduce((s, p) => s + p.z, 0) / g.length }));
    for (const c of [...by, { x: half.x + 1, z: -half.z }]) to[me] ??= byGroup(me, c, to, need, clear);
    to[me] ??= { x: half.x + 1.2, z: half.z * 0.3 + 1.2 * k, yaw: -Math.PI / 2 };
  });
  const units = [...Array.from({ length: 4 * fresh.length }, (_, c) => [2 * c, 2 * c + 1]), ...newWatchers.map((_, k) => [8 * fresh.length + k])];
  const moves = moving({
    floor, bodies, from: [...Array.from({ length: n }, () => undefined), ...settled.map((_, k) => nth([...paths.values()], k)(0))], to, units, settled: paths,
    dancing: floor.places.slice(0, old).map((p) => ({ ...p, r: party.floor.size + 0.3 })), spread: 1.6 * units.length, seed: party.first + 50 + count,
  });
  // Everyone's numbers move up: the new dancers come before the watchers.
  const up1 = (i: number) => (i < 8 * old ? i : i + 8 * fresh.length);
  return {
    ...party, sets, watchers, plan, floor, corner, crowdCorner: corner,
    crowd: {
      spots: [...crowdSpots.slice(0, 8 * old), ...Array.from({ length: 8 * fresh.length }, () => undefined), ...crowdSpots.slice(8 * old), ...newWatchers.map((_, k) => to[8 * fresh.length + k])],
      groups: [...party.crowd.groups.map((g) => g.map(up1)), ...newWatchers.map((_, k) => [8 * count + party.watchers.length + k])],
    },
    late: [...party.late, { clock: now.clock, corner, squares: fresh.map((_, k) => old + k), watchers: newWatchers.map((_, k) => party.watchers.length + k), moves }],
  };
}
