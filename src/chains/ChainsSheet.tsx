/**
 * 🧪 The chains danced on this device, and how one goes together (2026-12-29): its calls down the page, with a thread beside them that
 * shows how each follows the ones before it, and then what there is to say about the whole of it, if anything.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { SQUARED_SET, type Danced } from "square-one";
import { saying } from "../dance/called";
import { formationName } from "../dance/fasr-words";
import { lengthsIn, sayingAfter } from "../dance/get-in";
import { inShort, relations, type Relation } from "./relation";
import { wholeChain } from "./review";
import { danceChain, type Chain } from "./saved-chains";
import { ThreadAcross, ThreadDown } from "./Thread";
import "./chains.css";

interface Looked { readonly danced: readonly Danced[]; readonly beats: number; readonly all: readonly Relation[] }
function lookAt(chain: Chain): Looked | null {
  const danced = danceChain(SQUARED_SET, chain.calls);
  if (danced === null) return null;
  return { danced, beats: lengthsIn(SQUARED_SET, null, danced).reduce((a, b) => a + b, 0), all: relations(danced, formationName) };
}

const count = (chain: Chain, looked: Looked | null) => `${String(chain.calls.length)} ${chain.calls.length === 1 ? "call" : "calls"}${looked === null ? "" : `, ${String(Math.round((60 * looked.beats) / chain.bpm))} seconds`}`;
const when = (chain: Chain) => new Date(chain.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const MARK = { start: "From home", smooth: "Smooth", again: "Again", rough: "Rough" } as const;
const markOf = ({ join, tone }: Relation): string => (join === "rough" && tone === "fun" ? "Rough, for fun" : MARK[join]);

function OneChain({ chain, looked, others }: { chain: Chain; looked: Looked | null; others: readonly Chain[] }) {
  const whole = useMemo(() => (looked === null ? [] : wholeChain(looked.danced, others.map((c) => c.calls))), [looked, others]);
  if (looked === null) return <p>These calls can’t be danced any more: one of them has been corrected since.</p>;
  return (
    <>
      <ol className="chain-calls">
        {chain.calls.map((call, i) => {
          const r = looked.all[i];
          return r === undefined ? null : (
            <li key={i} className={`is-${r.tone}`}>
              <span className="chain-n">{i + 1}</span>
              <ThreadDown join={r.join} tone={r.tone} last={i === chain.calls.length - 1} />
              <span className="chain-call"><b>{sayingAfter(chain.calls[i - 1], call)}{chain.onBeat?.includes(i) === true && <i role="img" aria-label="On the beat">★</i>}</b><em>{markOf(r)}</em>{r.why.map((w) => <small key={w}>{w}</small>)}</span>
            </li>
          );
        })}
      </ol>
      {whole.length > 0 && <><h3>The whole chain</h3><ul className="chain-whole">{whole.map((w) => <li key={w}>{w}</li>)}</ul></>}
    </>
  );
}

export function ChainsSheet({ chains, open, kept, untaught, onChange, onDance, onClose }: {
  chains: readonly Chain[]; /** The one to start with, or null for the list. */ open: number | null; /** Whether this device took the last change. */ kept: boolean; /** Whether it uses a move the class hasn't been taught. */ untaught: (chain: Chain) => boolean;
  onChange: (all: readonly Chain[]) => void; /** Null while they aren't home. */ onDance: ((chain: Chain) => void) | null; onClose: () => void;
}) {
  const [id, setId] = useState(open);
  const [sure, setSure] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus(); }, []);
  const rows = useMemo(() => chains.map((chain) => ({ chain, looked: lookAt(chain) })), [chains]);
  const at = chains.findIndex((c) => c.id === id);
  const chain = chains[at];
  // The ones danced before it, newest first.
  const others = useMemo(() => chains.slice(at + 1), [chains, at]);
  const back = () => { setSure(false); setId(null); };
  const looked = rows[at]?.looked ?? null;
  return (
    <div className="chains" role="dialog" aria-modal="true" aria-label="Your chains" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      {chain !== undefined && (
        <div className="chain-bar">
          <button onClick={back}>All chains</button>
          <button aria-pressed={chain.star} onClick={() => { onChange(chains.map((c) => (c === chain ? { ...c, star: !c.star } : c))); }}>{chain.star ? "★ Good one" : "☆ Good one"}</button>
        </div>
      )}
      <header>
        <h2>{chain === undefined ? "Your chains" : count(chain, looked)}</h2>
        {looked !== null && <p>{inShort(looked.all)}{(chain?.onBeat?.length ?? 0) > 0 && ` ★ ${String(chain?.onBeat?.length)} right on the beat.`}</p>}
      </header>
      {!kept && <p role="alert">This device wouldn’t keep them, so they’ll be gone when the page closes.</p>}
      <div className="chain-scroll" tabIndex={0} role="group" aria-label={chain === undefined ? "Chains, newest first" : "The calls"} key={chain?.id ?? "all"}>
        {chain !== undefined ? <>
          <OneChain chain={chain} looked={looked} others={others} />
          <button className="chain-delete" onClick={() => { if (!sure) { setSure(true); return; } onChange(chains.filter((c) => c !== chain)); back(); }}>{sure ? "Tap again to delete it" : "Delete this chain"}</button>
        </>
          : rows.length === 0 ? <p>Call from home until everybody’s home again, and that chain is kept here.</p>
          : (
            <ul className="chain-list">
              {rows.map(({ chain: c, looked: l }) => (
                <li key={c.id}><button onClick={() => { setId(c.id); }}>
                  <b>{c.star ? "★ " : ""}{c.calls.slice(0, 2).map(saying).join(", ")}</b>
                  {l !== null && <ThreadAcross all={l.all} />}
                  <small>{count(c, l)}. {when(c)}{c.times > 1 ? `, danced ${String(c.times)} times` : ""}</small>
                </button></li>
              ))}
            </ul>
          )}
      </div>
      <footer>
        {chain !== undefined && <button className="chain-again" disabled={onDance === null || looked === null || untaught(chain)} onClick={() => { onDance?.(chain); }}>{untaught(chain) ? "It has moves they haven’t been taught" : onDance === null ? "Dance it once they’re home" : "Dance it again"}</button>}
        <button ref={closeRef} onClick={onClose}>Close</button>
      </footer>
    </div>
  );
}
