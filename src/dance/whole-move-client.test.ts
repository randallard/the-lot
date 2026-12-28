import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Move } from "./whole-move";
import { QUIET_SECONDS, solveInWorkers } from "./whole-move-client";

/** What each new worker does, in the order they're made. */
let script: ("answers" | "silent" | "fails")[] = [];
let ended = 0;

class FakeWorker {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: ((e: { message: string }) => void) | null = null;
  private readonly does = script.shift() ?? "answers";
  postMessage() {
    if (this.does === "silent") return;
    setTimeout(() => {
      if (this.does === "fails") this.onerror?.({ message: "" });
      else this.onmessage?.({ data: { frames: [], cost: 1, ms: 1 } });
    }, 10);
  }
  terminate() { ended += 1; }
}

const move: Move = { bodies: [] as never, frames: [], holds: [] }; // cast: the fake never reads it (ADR-0071)

describe("solveInWorkers", () => {
  beforeEach(() => {
    ended = 0;
    vi.useFakeTimers();
    vi.stubGlobal("Worker", FakeWorker);
    vi.stubGlobal("document", { visibilityState: "visible" });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it.each(["silent", "fails"] as const)("starts another worker when one %s", async (bad) => {
    script = ["answers", bad, "answers"];
    const solved = solveInWorkers(move, {}, 2);
    await vi.advanceTimersByTimeAsync((QUIET_SECONDS + 1) * 1000);
    expect((await solved).cost).toBe(1);
    expect(ended).toBe(3);
  });

  it("gives up, and says so, when the second goes quiet too", async () => {
    script = ["silent", "silent"];
    const failed = expect(solveInWorkers(move, {}, 1)).rejects.toThrow("stopped answering");
    await vi.advanceTimersByTimeAsync((2 * QUIET_SECONDS + 1) * 1000);
    await failed;
  });

  it("doesn't count time in the background", async () => {
    vi.stubGlobal("document", { visibilityState: "hidden" });
    script = ["silent"];
    let settled = false;
    void solveInWorkers(move, {}, 1).finally(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(10 * QUIET_SECONDS * 1000);
    expect(settled).toBe(false);
  });
});
