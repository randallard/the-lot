/**
 * 🧪 **The searches, off the main thread** (2026-12-29, exploratory): how far it is to an Allemande Left, the way home, and the hints. On a
 * phone each can take most of a second, and the first has to go through every kind of set there is, so the floor would stop for it. One
 * worker does them in turn. What's asked is remembered for as long as anybody holds on to the set it was asked about.
 */
import { toAllemande, wayHome, type Danced, type SquareCall, type SquareSet as Placements } from "square-one";
import { swapsFor, type Swap } from "../chains/swaps";
import { knows, type Taught } from "../lessons/classes";
import { mayBy, beyond, routesTo, targetsFrom, type Route, type Target } from "./towards";

/** `taught` is the only moves there are, while a class is being taught. */
export type Ask = { readonly taught?: Taught } & (
  | { readonly what: "away"; readonly at: Placements }
  | { readonly what: "home"; readonly at: Placements }
  | { readonly what: "lesson"; readonly at: Placements }
  | { readonly what: "targets"; readonly at: Placements }
  | { readonly what: "routes"; readonly at: Placements; readonly target: Target; readonly danced: readonly Danced[] }
  | { readonly what: "swaps"; readonly calls: readonly SquareCall[]; readonly n: number });
export interface Answers {
  /** How many calls to an Allemande Left, or null if there's no way. */
  readonly away: number | null;
  readonly home: readonly Danced[];
  /** As a teacher would: to an Allemande Left that's right, or straight home if that's as near. */
  readonly lesson: readonly Danced[];
  readonly targets: readonly Target[];
  readonly routes: readonly Route[];
  readonly swaps: readonly Swap[];
}
export type Answer = Answers[Ask["what"]];
export interface WayRequest { readonly id: number; readonly ask: Ask }
export interface WayReply { readonly id: number; readonly answer: Answer }

/** The work itself, wherever it's done. */
export function work(ask: Ask): Answer {
  const { taught = null } = ask;
  switch (ask.what) {
    case "away": return knows(taught, "allemande-left") ? toAllemande(ask.at, 12, mayBy(taught), beyond(taught))?.length ?? null : null;
    case "home": return wayHome(ask.at, 12, mayBy(taught), beyond(taught)) ?? [];
    case "lesson": {
      const may = mayBy(taught);
      const [straight, corners] = [wayHome(ask.at, 8, may, beyond(taught)), toAllemande(ask.at, 8, may, beyond(taught))];
      return (straight !== null && (corners === null || straight.length <= corners.length) ? straight : corners) ?? [];
    }
    case "targets": return targetsFrom(ask.at, taught);
    case "routes": return routesTo(ask.at, ask.target, ask.danced, taught);
    case "swaps": return swapsFor(ask.calls, ask.n, taught);
  }
}

interface Job { readonly id: number; readonly ask: Ask; readonly done: (answer: Answer) => void }
export interface Ways { readonly find: <W extends Ask["what"]>(ask: Extract<Ask, { what: W }>) => Promise<Answers[W]> }
/** One at a time, the newest first: he's waiting for where they'll be now, not for where they'd have been two calls ago. */
export function ways(make: () => Worker): Ways {
  const waiting: Job[] = [];
  let worker: Worker | null = null;
  let broken = false;
  let doing: Job | null = null;
  let ids = 0;
  const next = () => {
    if (doing !== null) return;
    doing = waiting.pop() ?? null;
    if (doing === null) return;
    const job = doing;
    // Without a worker it still has to be answered, if with a stutter.
    if (broken) { doing = null; job.done(work(job.ask)); next(); return; }
    try {
      worker ??= hire();
      worker.postMessage({ id: job.id, ask: job.ask } satisfies WayRequest);
    } catch { lost(); }
  };
  const lost = () => {
    worker?.terminate();
    worker = null;
    broken = true;
    if (doing !== null) waiting.push(doing);
    doing = null;
    next();
  };
  const hire = () => {
    const w = make();
    w.onmessage = ({ data }: MessageEvent<WayReply>) => {
      if (doing?.id !== data.id) return;
      const { done } = doing;
      doing = null;
      done(data.answer);
      next();
    };
    w.onerror = lost;
    return w;
  };
  return {
    find: <W extends Ask["what"]>(ask: Extract<Ask, { what: W }>) => new Promise<Answers[W]>((resolve) => {
      waiting.push({ id: ++ids, ask, done: (answer) => { resolve(answer as Answers[W]) /* cast: `work` answers what was asked (ADR-0071) */; } });
      next();
    }),
  };
}
const theWays = ways(() => new Worker(new URL("./ways.worker.ts", import.meta.url), { type: "module" }));

const nothing = () => ({ away: new WeakMap<Placements, Promise<number | null>>(), home: new WeakMap<Placements, Promise<readonly Danced[]>>(), lesson: new WeakMap<Placements, Promise<readonly Danced[]>>(), targets: new WeakMap<Placements, Promise<readonly Target[]>>() });
/** What's been found with every move there is, and with each list of moves a class has been taught. */
const withAll = nothing();
const withTaught = new WeakMap<readonly string[], ReturnType<typeof nothing>>();
const found = (taught: Taught) => {
  if (taught === null) return withAll;
  const mine = withTaught.get(taught) ?? nothing();
  withTaught.set(taught, mine);
  return mine;
};
const once = <T>(all: WeakMap<Placements, Promise<T>>, at: Placements, find: () => Promise<T>): Promise<T> => {
  const mine = all.get(at) ?? find();
  all.set(at, mine);
  return mine;
};
export const findAway = (at: Placements, taught: Taught) => once(found(taught).away, at, () => theWays.find<"away">({ what: "away", at, taught }));
export const findHome = (at: Placements, taught: Taught) => once(found(taught).home, at, () => theWays.find<"home">({ what: "home", at, taught }));
export const findLesson = (at: Placements, taught: Taught) => once(found(taught).lesson, at, () => theWays.find<"lesson">({ what: "lesson", at, taught }));
export const findTargets = (at: Placements, taught: Taught) => once(found(taught).targets, at, () => theWays.find<"targets">({ what: "targets", at, taught }));
export const findRoutes = (at: Placements, target: Target, danced: readonly Danced[], taught: Taught) => theWays.find<"routes">({ what: "routes", at, target, danced, taught });
export const findSwaps = (calls: readonly SquareCall[], n: number, taught: Taught) => theWays.find<"swaps">({ what: "swaps", calls, n, taught });
