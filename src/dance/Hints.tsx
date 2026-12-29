/**
 * 🧪 **Hints** (2026-12-29, exploratory): the calls from here that get one nearer to a Right and Left Grand, each with the set it leaves and
 * what would follow. Ryan's idea, for when a caller's lost. They stay up, and move on as he calls, until there's only the finish left.
 */
import type { Danced } from "square-one";
import { saying } from "./called";
import type { Hint } from "./towards";
import { Checkers } from "./SetTable";
import "./hints.css";

export function Hints({ hints, colors, onCall }: { readonly hints: readonly Hint[]; readonly colors: readonly string[]; readonly onCall: (next: Danced) => void }) {
  return (
    <ul className="hints" aria-label="Nearer to Right and Left Grand">
      {hints.length === 0 && <li>There’s no way to a Right and Left Grand from here.</li>}
      {hints.map(({ next, facts: [formation, who, , whom], then, rough }) => (
        <li key={saying(next.call)}>
          <button onClick={() => { onCall(next); }}>
            <Checkers set={next.after} colors={colors} />
            <span>
              <b>{saying(next.call)}{rough && <em>Rough</em>}</b>
              <span>{formation}</span>
              <small>{[who, whom].filter((w) => w !== undefined).join(". ")}</small>
              <small>Then {then.join(", ")}</small>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
