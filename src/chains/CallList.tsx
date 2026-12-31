/** 🧪 A chain's calls down the page (2026-12-29), with a thread beside them that shows how each follows the ones before it. */
import type { ReactNode } from "react";
import type { SquareCall } from "square-one";
import { sayingAfter } from "../dance/get-in";
import type { Relation } from "./relation";
import { ThreadDown } from "./Thread";

const MARK = { start: "From home", smooth: "Smooth", again: "Again", rough: "Rough" } as const;
const markOf = ({ join, tone }: Relation): string => (join === "rough" && tone === "fun" ? "Rough, for fun" : MARK[join]);

export function CallList({ calls, all, onBeat, lit, fresh, under }: { readonly calls: readonly SquareCall[]; readonly all: readonly Relation[]; readonly onBeat?: readonly number[] | undefined; /** Those being talked about, if only some are. */ readonly lit?: readonly number[]; /** Whether it was put in since the dance was danced. */ readonly fresh?: (call: SquareCall) => boolean; /** What goes under a call, if anything. */ readonly under?: (n: number) => ReactNode }) {
  return (
    <ol className="chain-calls">
      {calls.map((call, i) => {
        const r = all[i];
        return r === undefined ? null : (
          <li key={i} className={`is-${r.tone}`} data-lit={lit === undefined || lit.length === 0 ? undefined : lit.includes(i)}>
            <span className="chain-n">{i + 1}</span>
            <ThreadDown join={r.join} tone={r.tone} last={i === calls.length - 1} />
            <span className="chain-call"><b>{sayingAfter(calls[i - 1], call)}{onBeat?.includes(i) === true && <i role="img" aria-label="On the beat">★</i>}</b><em>{fresh?.(call) === true && r.join !== "rough" ? "New here" : markOf(r)}</em>{r.why.map((w) => <small key={w}>{w}</small>)}{under?.(i)}</span>
          </li>
        );
      })}
    </ol>
  );
}
