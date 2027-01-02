/**
 * 🧪 Calling by voice, where the call buttons were (2026-12-29). The words appear as they're said, faint until they've made a call the
 * floor has taken. Under them, one mark for each beat of what's being danced, going out as it's danced. The tall one is
 * the beat to start saying the next call on, so the dancers never have to stop (`when-to-call.ts`); the gold after it is time running out.
 */
import type { ReactNode } from "react";
import type { SquareCall } from "square-one";
import type { Calling } from "./calling-session";
import { pending, tooEarly } from "./calling-session";
import { aheadSays, noteSays } from "./calling-words";
import { asCall, leftover, nameOf, type Heard } from "./floor-calls";
import type { Voice } from "./voice-profile";
import { useBeats } from "./use-beats";
import { callOn } from "./when-to-call";
import "./calling-panel.css";

export interface CallingPanelProps {
  readonly session: Calling;
  /** How long the call being danced is, how far through it they are, and how long a beat lasts (s). */
  readonly beats: number;
  readonly gone: () => number;
  readonly beat: number;
  /** How many calls are waiting. With one, there's nothing to say yet. */
  readonly waiting: number;
  /** What can be called next, by who it's to. */
  readonly next: readonly { readonly who: string; readonly calls: readonly string[]; /** A level's own line, after everybody's Mainstream calls. */ readonly level?: true }[];
  /** The way to a Right and Left Grand, when it's been asked for, in place of that. */
  readonly hints: ReactNode;
  readonly saying: (call: SquareCall) => string;
  /** Whose voice it's hearing, if it's learned one. */
  readonly voice: Voice | null;
  readonly onTeach: () => void;
  /** Why these dancers don't know a call, to go after its name; null if they do. */
  readonly whyNot: (id: string) => string | null;
}

export function CallingPanel({ session, beats, gone, beat, waiting, next, hints, saying, voice, onTeach, whyNot }: CallingPanelProps) {
  const say = (h: Heard): string => { const call = asCall(h); return call === null ? nameOf(h.id) : saying(call); };
  const { now, note, taken } = session;
  const last = taken.at(-1);
  const rest = now === null ? "" : leftover(now.text, now.calls).split(" ").slice(-5).join(" ");
  const forming = [...pending(session).map(say), ...(rest === "" ? [] : [rest])].join(", ");
  const words = forming !== "" ? forming : last === undefined ? "Say a call" : saying(last.call);
  const quiet = forming === "" && last === undefined;
  const far = tooEarly(session);
  // Until they've caught up to the last one.
  const stacked = far?.early === "stacked" && waiting > 1 ? far : null;
  return (
    <section className="calling" aria-label="Calling by voice">
      <p className={`calling-words${forming !== "" || quiet ? " is-forming" : ""}`} style={{ fontSize: `clamp(15px, ${(165 / words.length).toFixed(1)}cqi, 27px)` }}>{words}</p>
      <Beats beats={beats} gone={gone} covered={waiting > 0} on={callOn(beats, voice, beat)} />
      <p className="calling-note" role="status">{note === null ? (stacked !== null ? aheadSays(stacked.by) : quiet ? "Listening. Your browser may send what it hears to Apple or Google to turn it into words." : "") : noteSays(note, say, saying, whyNot)}</p>
      {quiet && voice === null && <button className="calling-teach" onClick={onTeach}>Teach it your voice, about a minute</button>}
      {hints ?? <dl className="calling-next" aria-label="Calls that fit next" tabIndex={0}>
        {next.map(({ who, calls, level }) => <div key={who} className={level && "is-level"}><dt>{who}</dt><dd>{calls.join(", ")}</dd></div>)}
      </dl>}
    </section>
  );
}

export function Beats({ beats, gone, covered, on }: Pick<CallingPanelProps, "beats" | "gone"> & { covered: boolean; on: number }) {
  const ref = useBeats<HTMLDivElement>(gone, beats);
  return (
    <div ref={ref} className={`calling-beats${covered ? " is-covered" : ""}`} aria-hidden="true">
      {Array.from({ length: Math.round(beats) }, (_, i) => <i key={i} className={i === on ? "is-soon is-cue" : i > on ? "is-soon" : ""} />)}
    </div>
  );
}

export const Mic = () => (
  <svg width="16" height="18" viewBox="0 0 16 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <rect x="5" y="1" width="6" height="9.5" rx="3" fill="currentColor" stroke="none" /><path d="M2 8a6 6 0 0 0 12 0M8 14v3" />
  </svg>
);
