/**
 * 🧪 **The checkers** (2026-12-28, exploratory): where a call will find the square, the way callers work it out with checkers on a
 * table. Squares are boys and circles are girls, each with a couple's number and a nose for the way they face, seen from
 * the stage. Tap them for what it all means. Beside them, the set in words, and how many calls it is to an Allemande Left that brings everybody to their corner.
 */
import { useState } from "react";
import { DANCERS, type SquareSet as Placements } from "square-one";
import { checkersAt } from "./checkers-at";
import { SetExplained } from "./SetExplained";
import "./set-table.css";

/** Dark numbers on the paler checkers, white on the deeper ones. */
const PALE: ReadonlySet<number> = new Set([0, 1, 2, 3, 7]);

export function Checkers({ set, colors, round = [] }: { set: Placements; colors: readonly string[]; /** Four to go round in turn, with an arrow from each to the next and the others faded. */ round?: readonly (keyof Placements)[] }) {
  // All eight in one line are twice as wide as anything else, so they're drawn half the size.
  const at = checkersAt(set);
  const wide = DANCERS.some((key) => Math.max(Math.abs(at(key).x), Math.abs(at(key).y)) > 3.5) ? 8.2 : 4.1;
  return (
    <svg className="set-table-checkers" viewBox={[-wide, -wide, 2 * wide, 2 * wide].join(" ")} aria-hidden="true">
      {DANCERS.map((key, i) => {
        const { facing } = set[key], { x, y } = at(key);
        const color = colors[i % colors.length];
        return (
          <g key={key} className="set-table-checker" style={{ transform: `translate(${String(x)}px, ${String(-y)}px)`, opacity: round.length === 0 || round.includes(key) ? 1 : 0.22 }}>
            <path d="M0.72 -0.42 L1.12 0 L0.72 0.42 Z" fill={color} transform={`rotate(${String(-facing)})`} />
            {i % 2 === 0 ? <rect x={-0.76} y={-0.76} width={1.52} height={1.52} rx={0.12} fill={color} transform={`rotate(${String(-facing)})`} /> : <circle r={0.82} fill={color} />}
            <text y={0.4} textAnchor="middle" fontSize={1.15} fontWeight={700} fill={PALE.has(i) ? "#12161b" : "#fff"}>{key[0]}</text>
          </g>
        );
      })}
      {round.slice(1).map((key, i) => {
        const [a, b] = [at(round[i] ?? key), at(key)];
        const [dx, dy] = [b.x - a.x, a.y - b.y];
        const far = Math.hypot(dx, dy);
        const [ux, uy] = [dx / far, dy / far];
        // From the edge of one to the edge of the next.
        const [x, y] = [b.x - ux * 0.95, -b.y - uy * 0.95];
        return <path key={key} className="set-table-round" style={{ animationDelay: `${String(i * 450)}ms` }} d={`M${String(a.x + ux * 0.95)} ${String(-a.y + uy * 0.95)} L${String(x)} ${String(y)} M${String(x - ux * 0.5 - uy * 0.38)} ${String(y - uy * 0.5 + ux * 0.38)} L${String(x)} ${String(y)} L${String(x - ux * 0.5 + uy * 0.38)} ${String(y - uy * 0.5 - ux * 0.38)}`} />;
      })}
    </svg>
  );
}

export interface Finish {
  /** What to press for. */
  readonly say: string;
  readonly call: () => void;
}
export interface SetTableProps {
  readonly set: Placements;
  readonly colors: readonly string[];
  /** They're still on their way here. */
  readonly coming: boolean;
  /** Formation first, then who's where, what order they're in, and who's with whom. */
  readonly facts: readonly string[];
  /** Calls to an Allemande Left, or null when it's further than anybody looked. */
  /** How many calls to an Allemande Left, null if there's no way, undefined while that's being worked out. */
  readonly away: number | null | undefined;
  /** What to say when there's no way to one. */
  readonly far: string;
  /** Whether the way to a Right and Left Grand is being shown, and how to have it shown or not. */
  readonly hinting: boolean;
  readonly onHint: () => void;
  /** There's nothing left to do but finish. */
  readonly finish: Finish | null;
}

export function SetTable({ set, colors, coming, facts: [formation, ...facts], away, far, hinting, onHint, finish }: SetTableProps) {
  const [asked, setAsked] = useState(false);
  return (
    <section className="set-table" aria-label="Where the set stands">
      <button className="set-table-ask" aria-label="What these words mean" aria-haspopup="dialog" onClick={() => { setAsked(true); }}>
        <Checkers set={set} colors={colors} />
        <span aria-hidden="true">?</span>
      </button>
      {asked && <SetExplained set={set} away={away ?? null} onClose={() => { setAsked(false); }} />}
      <div className="set-table-words">
        <p className={`set-table-formation${coming && (formation?.length ?? 0) > 22 ? " set-table-long" : ""}`}>{coming && formation !== undefined ? `Then ${formation[0]?.toLowerCase() ?? ""}${formation.slice(1)}` : formation}</p>
        {facts.map((fact) => <p key={fact}>{fact}</p>)}
        {finish === null ? (
          <div className="set-table-away">
            <button aria-pressed={hinting} onClick={onHint}>Hint</button>
            <span>{away === undefined ? "Counting the calls…" : away === null ? far : `${String(away)} ${away === 1 ? "call" : "calls"} to Allemande Left`}</span>
          </div>
        ) : <button className="set-table-finish" onClick={finish.call}>{finish.say}</button>}
      </div>
    </section>
  );
}
