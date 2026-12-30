/**
 * 🧪 **Hints** (2026-12-29, exploratory), for when a caller's lost: the sets that are nearer to a Right and Left Grand, to work the call out
 * from. Tap one for a few ways to get there, and tap one of those to call it. They stay up, and move on as he calls, until there's only
 * the finish left.
 */
import { useMemo, useState } from "react";
import type { Danced, SquareSet as Placements } from "square-one";
import { Checkers } from "./SetTable";
import type { Taught } from "../lessons/classes";
import { routeSays, type Target } from "./towards";
import { useFound } from "./use-found";
import { findRoutes } from "./ways";
import "./hints.css";

const toGo = ({ left, finish }: Target): string => (left === 0 ? `Then it’s ${finish}` : `Then ${String(left)} more to ${finish}`);

export function Hints({ at, targets, danced, taught, colors, onCall }: { readonly at: Placements; readonly targets: readonly Target[]; /** Since home, up to `at`. */ readonly danced: readonly Danced[]; readonly taught: Taught; readonly colors: readonly string[]; readonly onCall: (calls: readonly Danced[]) => void }) {
  const [tapped, setTapped] = useState<Target | null>(null);
  // Once something's called, these are other targets.
  const picked = tapped !== null && targets.includes(tapped) ? tapped : null;
  const routes = useFound(useMemo(() => (picked === null ? null : () => findRoutes(at, picked, danced, taught)), [at, picked, danced, taught]));
  if (targets.length === 0) return <p className="hints">There’s no way to a Right and Left Grand from here{taught === null ? "" : " with the moves they’ve been taught"}.</p>;
  return (
    <div className="hints" role="group" aria-label="Nearer to Right and Left Grand">
      {(picked === null ? targets : [picked]).map((target) => {
        const [formation, who, order, whom] = target.facts;
        return (
          <button key={target.facts.join()} className="hints-set" aria-expanded={target === picked} onClick={() => { setTapped(target === picked ? null : target); }}>
            <Checkers set={target.set} colors={colors} />
            <span>
              <b>{formation}</b>
              <span>{who}</span>
              {picked === null && <span>{order}</span>}
              <span>{whom}</span>
              <small>{toGo(target)}</small>
            </span>
          </button>
        );
      })}
      {picked !== null && routes === undefined && <p role="status">Looking for ways…</p>}
      {routes?.map(({ calls, note, tone }) => (
        <button key={routeSays(calls)} className={`hints-way is-${tone}`} onClick={() => { onCall(calls); }}>
          <b>{routeSays(calls)}</b>
          <small>{note}</small>
        </button>
      ))}
    </div>
  );
}
