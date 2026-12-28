import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { samplePair } from "./body-sample";
import { coupleKey, quickFloor, QUIET_SECONDS } from "./quick-floor";

type Does = "good" | "poor" | "silent" | "fails";
let script: Does[] = [];
let made = 0;

/** Answers its couples in turn, each as the script says next. */
class FakeWorker {
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  postMessage() {
    const does = script.shift() ?? "good";
    if (does === "silent") return;
    setTimeout(() => {
      if (does === "fails") this.onerror?.();
      else this.onmessage?.({ data: { id: 0, bake: { made: does }, ok: does === "good", ms: 1 } });
    }, 100);
  }
  terminate() { this.onmessage = null; }
}
const floor = () => quickFloor(() => { made += 1; return new FakeWorker() as unknown as Worker; }); // cast: only what the floor uses of one (ADR-0071)
const couple = (k: number) => samplePair(k).shapes;

describe("the floor's quick Star Thrus", () => {
  beforeEach(() => {
    script = [];
    made = 0;
    vi.useFakeTimers();
    vi.stubGlobal("document", { visibilityState: "visible" });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("answers twenty couples with two workers, and never works one out twice", async () => {
    const f = floor();
    const heard = vi.fn();
    f.subscribe(heard);
    for (let k = 0; k < 20; k++) { f.ask(couple(k)); f.ask(couple(k)); }
    expect(f.answer(coupleKey(couple(19)))).toBe("asked");
    await vi.advanceTimersByTimeAsync(1100);
    for (let k = 0; k < 20; k++) expect(f.answer(coupleKey(couple(k)))).toEqual({ bake: { made: "good" }, ok: true });
    expect(made).toBe(2);
    expect(heard).toHaveBeenCalledTimes(20);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps an answer outside Ryan's line, and says so", async () => {
    script = ["poor"];
    const f = floor();
    f.ask(couple(1));
    await vi.advanceTimersByTimeAsync(200);
    expect(f.answer(coupleKey(couple(1)))).toEqual({ bake: { made: "poor" }, ok: false });
  });

  it.each(["silent", "fails"] as const)("replaces a worker that %s and tries the couple once more", async (bad) => {
    script = [bad, "good"];
    const f = floor();
    f.ask(couple(1));
    await vi.advanceTimersByTimeAsync((QUIET_SECONDS + 1) * 1000);
    expect(f.answer(coupleKey(couple(1)))).toEqual({ bake: { made: "good" }, ok: true });
    expect(made).toBe(2);
  });

  it("gives up on a couple after two, and still does the next", async () => {
    script = ["fails", "fails", "good"];
    const f = floor();
    f.ask(couple(1));
    await vi.advanceTimersByTimeAsync(300);
    f.ask(couple(2));
    await vi.advanceTimersByTimeAsync(300);
    expect(f.answer(coupleKey(couple(1)))).toBe("none");
    expect(f.answer(coupleKey(couple(2)))).toEqual({ bake: { made: "good" }, ok: true });
  });
});
