/**
 * 🧪 The calls in hand (2026-12-29), oldest first: the one they're dancing, running down; the ones waiting, which a tap takes back; and
 * the last thing said that wasn't taken, struck through. Each kind has its own shape, not only its colour.
 */
import { useEffect, useRef } from "react";
import type { Danced, SquareCall } from "square-one";
import { everything, type Calling, type Said } from "./calling-session";
import { MISSED } from "./calling-words";
import { early } from "./lead";
import { useBeats } from "./use-beats";
import "./call-strip.css";

export interface CallStripProps {
  readonly session: Calling;
  readonly dancing: Danced | null;
  readonly beats: number;
  readonly gone: () => number;
  readonly line: readonly Danced[];
  /** What's going on, when they aren't dancing. */
  readonly doing: string;
  /** A call as it's said after the one before it. */
  readonly saying: (before: SquareCall | undefined, call: SquareCall) => string;
  /** Those given right on the beat. */
  readonly starred: ReadonlySet<Danced>;
  /** Takes back this call and every one after it. */
  readonly onBack: (from: Danced) => void;
}

const isMiss = ({ became: { kind } }: Said) => kind !== "taken" && kind !== "talk";

export function CallStrip({ session, dancing, beats, gone, line, doing, saying, starred, onBack }: CallStripProps) {
  const said = everything(session);
  const about = (d: Danced) => said.find((x) => x.became.kind === "taken" && x.became.danced === d);
  // Only the newest, and only until something's been taken since.
  const newest = said.filter((x) => x.became.kind !== "talk").at(-1);
  const miss = session.on && newest !== undefined && isMiss(newest) ? newest : null;
  const endRef = useRef<HTMLDivElement>(null);
  const count = line.length + (miss === null ? 0 : 1);
  useEffect(() => { const row = endRef.current; if (row !== null) row.scrollTo({ left: count === 0 ? 0 : row.scrollWidth, behavior: "smooth" }); }, [count]);
  return (
    <div className="strip" role="group" aria-label="Calls in hand" ref={endRef}>
      {dancing === null ? <span className="strip-doing">{doing}</span> : <Dancing key={saying(undefined, dancing.call)} beats={beats} gone={gone} say={`${starred.has(dancing) ? "★ " : ""}${saying(undefined, dancing.call)}`} words={asHeard(about(dancing))} />}
      {line.map((d, i) => {
        const from = about(d);
        const lead = from?.became.kind === "taken" ? from.became.lead : null;
        const far = lead !== null && early(lead) !== "no";
        const small = far ? `${String(Math.round(lead.ahead))} beats ahead` : asHeard(from);
        const say = saying((line[i - 1] ?? dancing)?.call, d.call);
        const star = starred.has(d);
        return (
          <button key={`${say}-${String(i)}`} className={`strip-chip is-waiting${far ? " is-far" : ""}`} aria-label={`${say}, waiting${star ? ", right on the beat" : ""}${small === null ? "" : `, ${small}`}. Take back${i < line.length - 1 ? " with the ones after it" : ""}`} onClick={() => { onBack(d); }}>
            <span><b>{star ? "★ " : ""}{say}</b>{small !== null && <small>{small}</small>}</span><i aria-hidden="true">×</i>
          </button>
        );
      })}
      {miss !== null && <span key={miss.n} className="strip-chip is-missed"><span><b>{miss.words}</b><small>{MISSED[miss.became.kind]}</small></span></span>}
    </div>
  );
}
/** The words, if it went by the sound of them. */
const asHeard = (x: Said | undefined): string | null => (x?.how === "sound" ? `“${x.words}”` : null);

function Dancing({ beats, gone, say, words }: { beats: number; gone: () => number; say: string; words: string | null }) {
  const ref = useBeats<HTMLSpanElement>(gone, beats);
  return <span className="strip-chip is-dancing" ref={ref}><span><b>{say}</b>{words !== null && <small>{words}</small>}</span></span>;
}
