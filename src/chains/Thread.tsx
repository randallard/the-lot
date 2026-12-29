/**
 * 🧪 A chain drawn as one thread, home to home (2026-12-29). How a call joins on to the one before it is the shape of the thread between
 * them: straight when it follows smoothly, kinked when it's rough, and looped when it's been done before.
 */
import type { Relation } from "./relation";

type Join = Relation["join"];
/** The thread down to a call, in a box 32 wide and 26 high. */
const DOWN: Readonly<Record<Join, string>> = { start: "", smooth: "M16 0V26", rough: "M16 0V3L7 8L25 14L16 19V26", again: "M16 0C16 9 29 15 29 8C29 1 16 8 16 26" };

export function ThreadDown({ join, tone, last }: Pick<Relation, "join" | "tone"> & { last: boolean }) {
  return (
    <span className={`thread is-${tone}`} aria-hidden="true">
      <svg viewBox="0 0 32 32" width={32} height={32}>
        <path d={DOWN[join]} />
        {/* Home at both ends is a square, as the set is. */}
        {join === "start" || last ? <rect x={11} y={21} width={10} height={10} /> : <circle cx={16} cy={26} r={4.5} />}
      </svg>
      {!last && <i />}
    </span>
  );
}

const STEP = 18;
const ACROSS: Readonly<Record<Join, string>> = { start: "", smooth: "h18", rough: "h2l4 -6l6 12l4 -6h2", again: "c8 0 12 -9 7 -9c-6 0 -2 9 11 9" };
/** All of it on one line, for the list of chains. */
export function ThreadAcross({ all }: { all: readonly Relation[] }) {
  const wide = STEP * (all.length - 1) + 12;
  return (
    <svg className="thread-across" viewBox={`0 0 ${String(wide)} 22`} style={{ maxWidth: wide }} aria-hidden="true">
      {all.map((r, i) => i > 0 && <path key={i} className={`is-${r.tone}`} d={`M${String(6 + STEP * (i - 1))} 13${ACROSS[r.join]}`} />)}
      {[0, all.length - 1].map((i) => <rect key={i} x={2 + STEP * i} y={9} width={8} height={8} />)}
    </svg>
  );
}
