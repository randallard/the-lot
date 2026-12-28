/**
 * 🧪 `#time` (2026-12-28, dev server only): how long this device takes to work out a Star Thru for couples nobody has
 * solved, on 1, 2 and 4 workers, and whether the floor keeps moving meanwhile. One tap, then Send.
 */
import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { samplePair } from "./body-sample";
import { DanceFloor } from "./DanceFloor";
import type { QuickMessage, QuickReply, QuickRequest } from "./star-thru-quick.worker";
import "./review2-phone.css";

/** Held out of the library, which stops at 325. Twenty couples is five squares. */
const FIRST_SAMPLE = 1000;
interface Run { readonly workers: number; readonly couples: number; readonly iterations: number }
const RUNS: readonly Run[] = [
  { workers: 1, couples: 5, iterations: 300 },
  { workers: 2, couples: 20, iterations: 300 },
  { workers: 4, couples: 20, iterations: 300 },
  { workers: 4, couples: 20, iterations: 600 },
];
/** A worker that says nothing this long is dead (`whole-move-client.ts`). */
const QUIET_MS = 20_000;

interface Result extends Run {
  /** Until every worker had loaded, ms. */
  readonly loadMs: number;
  /** From the first couple asked for to the last one back, ms. */
  readonly allMs: number;
  readonly firstMs: number;
  /** The middle couple's own time in its worker, ms. */
  readonly coupleMs: number;
  readonly ok: number;
  readonly fps: number;
  /** The longest the floor stood still, ms. */
  readonly worstFrameMs: number;
}

const middle = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
const FLOOR = samplePair(0).shapes;

function time(run: Run, frames: number[]): Promise<Result> {
  const pool = Array.from({ length: run.workers }, () => new Worker(new URL("./star-thru-quick.worker.ts", import.meta.url), { type: "module" }));
  return new Promise<Result>((resolve, reject) => {
    const made = performance.now();
    let heard = made;
    let asked = 0;
    let firstMs = 0;
    let ready = 0;
    let next = 0;
    const replies: QuickReply[] = [];
    const watch = setInterval(() => { if (performance.now() - heard > QUIET_MS) end(() => { reject(new Error("a worker stopped answering")); }); }, 1000);
    const end = (then: () => void) => {
      clearInterval(watch);
      for (const w of pool) w.terminate();
      then();
    };
    const give = (w: Worker) => {
      if (next >= run.couples) return;
      w.postMessage({ id: next, shapes: samplePair(FIRST_SAMPLE + next).shapes, iterations: run.iterations } satisfies QuickRequest);
      next += 1;
    };
    for (const w of pool) {
      w.onerror = (e) => { end(() => { reject(new Error(e.message === "" ? "a worker couldn't start" : e.message)); }); };
      w.onmessage = ({ data }: MessageEvent<QuickMessage>) => {
        heard = performance.now();
        if (data === "ready") {
          ready += 1;
          if (ready < pool.length) return;
          asked = heard;
          frames.length = 0;
          pool.forEach(give);
          return;
        }
        if (replies.length === 0) firstMs = heard - asked;
        replies.push(data);
        give(w);
        if (replies.length < run.couples) return;
        const allMs = heard - asked;
        end(() => {
          resolve({ ...run, loadMs: asked - made, allMs, firstMs, coupleMs: middle(replies.map((r) => r.ms)), ok: replies.filter((r) => r.ok).length, fps: (1000 * frames.length) / allMs, worstFrameMs: Math.max(0, ...frames) });
        });
      };
    }
  });
}

function Frames({ into }: { into: { readonly current: number[] } }) {
  useFrame((_, delta) => { into.current.push(delta * 1000); });
  return null;
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function TimeScene() {
  const frames = useRef<number[]>([]);
  const [results, setResults] = useState<readonly Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  /** Times the page has gone to the background. */
  const left = useRef(0);
  useEffect(() => {
    const seen = () => { if (document.visibilityState === "hidden") left.current += 1; };
    document.addEventListener("visibilitychange", seen);
    return () => { document.removeEventListener("visibilitychange", seen); };
  }, []);

  const go = async () => {
    setBusy(true);
    setResults([]);
    setNotice("");
    left.current = 0;
    try {
      const out: Result[] = [];
      for (const run of RUNS) {
        out.push(await time(run, frames.current));
        setResults([...out]);
      }
      setNotice(left.current > 0 ? "The page was in the background for part of that, so the times are off. Please run it again." : "Done. Now send it.");
    } catch (e) {
      setNotice(`It stopped: ${e instanceof Error ? e.message : String(e)}. Try again.`);
    }
    setBusy(false);
  };
  const send = async () => {
    try {
      const body = { format: "townage-timing", version: 1, call: "star-thru", device: navigator.userAgent, cores: navigator.hardwareConcurrency, interrupted: left.current > 0, results };
      const r = await fetch("/__timing", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error(await r.text());
      setNotice("Sent.");
    } catch (e) {
      setNotice(`Not sent: ${e instanceof Error ? e.message : String(e)}. The times are still here.`);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, height: "100dvh", display: "flex", flexDirection: "column", fontFamily: "system-ui, sans-serif", background: "#e8e8e4" }}>
      <div style={{ flex: "1 1 0", minHeight: 0 }}>
        <Canvas shadows camera={{ position: [0, 2.6, 5], fov: 45 }}>
          <ambientLight intensity={0.75} />
          <directionalLight position={[4, 8, 4]} intensity={1.4} castShadow />
          <gridHelper args={[40, 40, "#b9b9b3", "#d6d6d0"]} />
          <DanceFloor call="star-thru" shapes={FLOOR} accommodation="reshape" />
          <Frames into={frames} />
        </Canvas>
      </div>
      <div className="r2p">
        <button className="r2p-solve" disabled={busy} style={{ flex: "none", minHeight: 50, backgroundSize: `${String((results.length / RUNS.length) * 100)}% 100%` }} onClick={() => { void go(); }}>{busy ? `Timing ${String(results.length + 1)} of ${String(RUNS.length)}…` : "Time it"}</button>
        <table className="r2p-compare">
          <thead><tr><td style={{ width: "52%" }} />{["All", "First", "Floor"].map((h) => <th key={h} style={{ width: "16%" }}>{h}</th>)}</tr></thead>
          <tbody>
            {RUNS.map((r, i) => {
              const got = results[i];
              return (
                <tr key={`${String(r.workers)}|${String(r.iterations)}`}>
                  <th>{r.couples} couples, {r.workers} at once{r.iterations === 300 ? "" : ", twice the steps"}</th>
                  <td>{got === undefined ? "–" : seconds(got.allMs)}</td>
                  <td>{got === undefined ? "–" : seconds(got.firstMs)}</td>
                  <td>{got === undefined ? "–" : `${got.fps.toFixed(0)} fps`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button disabled={busy || results.length < RUNS.length} onClick={() => { void send(); }}>Send times</button>
        {notice !== "" && <p role="status" style={{ margin: 0 }}>{notice}</p>}
      </div>
    </div>
  );
}
