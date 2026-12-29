/**
 * 🧪 Calling by voice, where the call buttons were (2026-12-29). The words appear as they're said, faint until they've made a call the
 * floor has taken. Under them, one mark for each beat of what's being danced, going out as it's danced: the last few are the time
 * there is to call the next one, so the dancers never have to stop.
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { Danced, SquareCall } from "square-one";
import type { Calling } from "./calling-session";
import { PAUSE, pending } from "./calling-session";
import { noteSays } from "./calling-words";
import { asCall, leftover, nameOf, type Heard } from "./floor-calls";
import type { Voice } from "./voice-profile";
import "./calling-panel.css";

/** Beats to say a call in, and the least and most to turn gold (it's never no warning, or all of a long call). */
const [SAYING, LEAST, MOST] = [2, 3, 8];
/** How long a phone takes to write a call down, for somebody whose hasn't been timed (s): the median in October. */
const LAG = 0.4;
/** Beats it takes to say a call and have it taken: how far before the end the marks turn gold. */
const soonFor = (voice: Voice | null, beat: number): number => Math.min(MOST, Math.max(LEAST, Math.round(SAYING + ((voice?.lag == null ? LAG : voice.lag / 1000) + (voice?.pause ?? PAUSE) / 1000) / beat)));

export interface CallingPanelProps {
  readonly session: Calling;
  /** The call being danced, how long it is, how far through it they are, and how long a beat lasts (s). */
  readonly dancing: Danced | null;
  readonly beats: number;
  readonly gone: () => number;
  readonly beat: number;
  /** What can be called next, by who it's to. */
  readonly next: readonly { readonly who: string; readonly calls: readonly string[] }[];
  readonly saying: (call: SquareCall) => string;
  /** Whose voice it's hearing, if it's learned one. */
  readonly voice: Voice | null;
  readonly onTeach: () => void;
}

export function CallingPanel({ session, dancing, beats, gone, beat, next, saying, voice, onTeach }: CallingPanelProps) {
  const say = (h: Heard): string => { const call = asCall(h); return call === null ? nameOf(h.id) : saying(call); };
  const { now, note, taken } = session;
  const last = taken.at(-1);
  const rest = now === null ? "" : leftover(now.text, now.calls).split(" ").slice(-5).join(" ");
  const forming = [...pending(session).map(say), ...(rest === "" ? [] : [rest])].join(", ");
  const words = forming !== "" ? forming : last === undefined ? "Say a call" : saying(last.call);
  const quiet = forming === "" && last === undefined;
  return (
    <section className="calling" aria-label="Calling by voice">
      <p className={`calling-words${forming !== "" || quiet ? " is-forming" : ""}${words.length > 24 ? " is-long" : ""}`}>{words}</p>
      <Beats dancing={dancing} beats={beats} gone={gone} beat={beat} soon={soonFor(voice, beat)} />
      <p className="calling-note" role="status">{note === null ? (quiet ? "Listening. Your browser may send what it hears to Apple or Google to turn it into words." : "") : noteSays(note, say, saying)}</p>
      {quiet && voice === null && <button className="calling-teach" onClick={onTeach}>Teach it your voice, about a minute</button>}
      <dl className="calling-next" aria-label="Calls that fit next" tabIndex={0}>
        {next.map(({ who, calls }) => <div key={who}><dt>{who}</dt><dd>{calls.join(", ")}</dd></div>)}
      </dl>
    </section>
  );
}

function Beats({ dancing, beats, gone, beat, soon }: Pick<CallingPanelProps, "dancing" | "beats" | "gone" | "beat"> & { soon: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState({ dancing, n: 0 });
  if (run.dancing !== dancing) setRun({ dancing, n: run.n + 1 });
  // They may be part way through when the panel opens.
  useLayoutEffect(() => { ref.current?.style.setProperty("--gone", String(gone())); }, [run.n, gone]);
  const all = Math.round(beats);
  return (
    <div key={run.n} ref={ref} className="calling-beats" style={{ "--beat": `${String(beat)}s` } as React.CSSProperties /* cast: a custom property, which `CSSProperties` doesn't list (ADR-0071) */} aria-hidden="true">
      {Array.from({ length: all }, (_, i) => <i key={i} className={all - i <= soon ? "is-soon" : ""} style={{ "--at": i + 1 } as React.CSSProperties /* cast: a custom property, which `CSSProperties` doesn't list (ADR-0071) */} />)}
    </div>
  );
}

export const Mic = () => (
  <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <rect x="5" y="1" width="6" height="9.5" rx="3" fill="currentColor" stroke="none" /><path d="M2 8a6 6 0 0 0 12 0M8 14v3" />
  </svg>
);
