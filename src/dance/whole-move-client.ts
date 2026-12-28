/**
 * 🧪 Solve a whole move in the browser (2026-10-26, step 2): `solveBest`, with each seed in its own
 * web worker, so the tries run side by side and the page keeps drawing.
 */

import { SCHEDULE, type Frame, type Move, type SolveOptions } from "./whole-move";
import type { SolveProgress, SolveReply, SolveRequest } from "./whole-move.worker";

export interface WorkerSolve {
  frames: Frame[];
  cost: number;
  seed: number;
  /** Each seed's cost and its time inside its worker (ms), seed 1 first. */
  tries: { cost: number; ms: number }[];
  /** First post to last reply, ms. */
  wall: number;
}

/**
 * How long a worker may say nothing before it's taken for dead (s). It reports every 100 steps, a fraction of a
 * second. One that never loads, or that iOS stops, sends no error: the page waited forever (Ryan's phone, 2026-12-28).
 */
export const QUIET_SECONDS = 12;

/** Each seed gets a second worker if its first goes quiet or fails; if that one does too, this rejects. */
export async function solveInWorkers(
  move: Move,
  options: Omit<SolveOptions, "onProgress" | "guide" | "seed"> = SCHEDULE,
  tries: number = SCHEDULE.tries,
  onProgress?: (done: number) => void,
): Promise<WorkerSolve> {
  const t0 = performance.now();
  const count = Math.max(1, tries);
  const done = new Array<number>(count).fill(0);
  const attempt = (seed: number) =>
    new Promise<SolveReply>((resolve, reject) => {
      const w = new Worker(new URL("./whole-move.worker.ts", import.meta.url), { type: "module" });
      let quiet = 0;
      const end = () => {
        clearInterval(watch);
        w.terminate();
      };
      // Counted in seconds the page is on screen: a phone stops its workers while it's in the background.
      const watch = setInterval(() => {
        if (document.visibilityState === "hidden") return;
        quiet += 1;
        if (quiet < QUIET_SECONDS) return;
        end();
        reject(new Error("part of it stopped answering"));
      }, 1000);
      w.onmessage = (e: MessageEvent<SolveReply | SolveProgress>) => {
        quiet = 0;
        if ("progress" in e.data) {
          done[seed - 1] = e.data.progress;
          onProgress?.(done.reduce((a, x) => a + x, 0) / count);
          return;
        }
        end();
        resolve(e.data);
      };
      w.onerror = (e) => {
        end();
        reject(new Error(e.message === "" ? "part of it couldn't start" : e.message));
      };
      const req: SolveRequest = { move, options: { ...options, seed } };
      w.postMessage(req);
    });
  const one = (seed: number) => attempt(seed).catch(() => attempt(seed));
  const replies = await Promise.all(Array.from({ length: count }, (_, k) => one(k + 1)));
  let best = 0;
  replies.forEach((r, k) => {
    if (r.cost < (replies[best]?.cost ?? Infinity)) best = k;
  });
  const b = replies[best];
  if (b === undefined) throw new Error("solveInWorkers: no replies");
  return {
    frames: b.frames,
    cost: b.cost,
    seed: best + 1,
    tries: replies.map((r) => ({ cost: r.cost, ms: r.ms })),
    wall: performance.now() - t0,
  };
}
