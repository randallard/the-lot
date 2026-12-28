/**
 * 🧪 The floor's Star Thrus for couples with no bake (2026-12-28): asked for when a couple arrives, worked out by
 * `star-thru-quick.ts` in two workers, and remembered for as long as the page is open. Two, because on Ryan's phone
 * two do twenty couples in 1.9 s and four in 1.8, and with four the floor missed a frame.
 */
import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { CharacterBodyShape } from "../services/body-shapes";
import { bodyPrint, type BakedTrack } from "./baked-tracks";
import { QUICK } from "./star-thru-quick";
import type { QuickMessage, QuickRequest } from "./star-thru-quick.worker";

type Couple = readonly [CharacterBodyShape, CharacterBodyShape];
/**
 * `none`: it couldn't be worked out. One outside Ryan's line (`ok` false) is still drawn: the floor has no Star Thru pose
 * of its own, so the other choice is arms that never move (Ryan, 2026-12-28).
 */
export type QuickAnswer = "asked" | "none" | { readonly bake: BakedTrack; readonly ok: boolean };

interface Job { readonly key: string; readonly shapes: Couple; tries: number }
interface Hand { worker: Worker; job: Job | null; quiet: number }

const WORKERS = 2;
/** How long one may say nothing with a couple in hand before it's replaced, in seconds on screen (`whole-move-client.ts`). */
export const QUIET_SECONDS = 12;

export const coupleKey = ([a, b]: Couple) => `${bodyPrint(a)}|${bodyPrint(b)}`;

export interface QuickFloor {
  readonly ask: (shapes: Couple) => void;
  readonly answer: (key: string) => QuickAnswer | undefined;
  readonly subscribe: (f: () => void) => () => void;
}

export function quickFloor(make: () => Worker): QuickFloor {
  const answers = new Map<string, QuickAnswer>();
  const queue: Job[] = [];
  const hands: Hand[] = [];
  const listeners = new Set<() => void>();
  let watch: ReturnType<typeof setInterval> | undefined;

  const settle = (key: string, a: QuickAnswer) => {
    answers.set(key, a);
    for (const f of listeners) f();
  };
  const next = (h: Hand) => {
    h.quiet = 0;
    h.job = queue.shift() ?? null;
    if (h.job !== null) h.worker.postMessage({ id: 0, shapes: h.job.shapes, iterations: QUICK.iterations } satisfies QuickRequest);
    if (watch !== undefined && hands.every((x) => x.job === null)) {
      clearInterval(watch);
      watch = undefined;
    }
  };
  /** Its worker is gone: the couple gets one more try, on whichever is free first. */
  const drop = (h: Hand) => {
    h.worker.terminate();
    hands.splice(hands.indexOf(h), 1);
    if (h.job !== null) {
      h.job.tries += 1;
      if (h.job.tries < 2) queue.unshift(h.job);
      else settle(h.job.key, "none");
    }
    staff();
  };
  const hire = () => {
    const h: Hand = { worker: make(), job: null, quiet: 0 };
    h.worker.onmessage = ({ data }: MessageEvent<QuickMessage>) => {
      h.quiet = 0;
      if (data === "ready" || h.job === null) return;
      settle(h.job.key, { bake: data.bake, ok: data.ok });
      next(h);
    };
    h.worker.onerror = () => { drop(h); };
    hands.push(h);
    return h;
  };
  /** Everyone free takes a couple, and another worker starts if there are still couples waiting. */
  function staff() {
    for (const h of hands) if (h.job === null && queue.length > 0) next(h);
    while (queue.length > 0 && hands.length < WORKERS) next(hire());
    if (watch === undefined && hands.some((h) => h.job !== null)) {
      watch = setInterval(() => {
        if (document.visibilityState === "hidden") return;
        for (const h of [...hands]) if (h.job !== null && ++h.quiet >= QUIET_SECONDS) drop(h);
      }, 1000);
    }
  }

  return {
    ask: (shapes) => {
      const key = coupleKey(shapes);
      if (answers.has(key)) return;
      answers.set(key, "asked");
      queue.push({ key, shapes, tries: 0 });
      staff();
    },
    answer: (key) => answers.get(key),
    subscribe: (f) => {
      listeners.add(f);
      return () => { listeners.delete(f); };
    },
  };
}

export const theQuickFloor = quickFloor(() => new Worker(new URL("./star-thru-quick.worker.ts", import.meta.url), { type: "module" }));

/** This couple's worked-out Star Thru once there is one. `null` asks for nothing. */
export function useQuickStarThru(shapes: Couple | null): BakedTrack | undefined {
  const key = shapes === null ? null : coupleKey(shapes);
  useEffect(() => { if (shapes !== null) theQuickFloor.ask(shapes); }, [shapes]);
  const answer = useSyncExternalStore(theQuickFloor.subscribe, useCallback(() => (key === null ? undefined : theQuickFloor.answer(key)), [key]));
  return typeof answer === "object" ? answer.bake : undefined;
}
