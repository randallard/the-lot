/**
 * 🧪 The chains danced on this device, and how one goes together (2026-12-29): its calls down the page, with a thread beside them that
 * shows how each follows the ones before it, and then what there is to say about the whole of it, if anything.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { SQUARED_SET, type Danced, type SquareCall } from "square-one";
import { saying } from "../dance/called";
import { formationName } from "../dance/fasr-words";
import { lengthsIn, sayingAfter } from "../dance/get-in";
import { useFound } from "../dance/use-found";
import { findSwaps } from "../dance/ways";
import type { Taught } from "../lessons/classes";
import { BeatStrip } from "./BeatStrip";
import { CallList } from "./CallList";
import { saysTime, saysTimes } from "./call-times";
import { inShort, relations, type Relation } from "./relation";
import { wholeChain } from "./review";
import { danceChain, type Chain } from "./saved-chains";
import { swapped, type Swap } from "./swaps";
import { ThreadAcross } from "./Thread";
import "./chains.css";

interface Looked { readonly danced: readonly Danced[]; readonly beats: number; readonly all: readonly Relation[] }
function lookAt(chain: Chain): Looked | null {
  const danced = danceChain(SQUARED_SET, chain.calls);
  if (danced === null) return null;
  return { danced, beats: lengthsIn(SQUARED_SET, null, danced).reduce((a, b) => a + b, 0), all: relations(danced, formationName) };
}

const count = (chain: Chain, looked: Looked | null) => `${String(chain.calls.length)} ${chain.calls.length === 1 ? "call" : "calls"}${looked === null ? "" : `, ${String(Math.round((60 * looked.beats) / chain.bpm))} seconds`}`;
const when = (chain: Chain) => new Date(chain.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** A swap as it would be said: the calls that go in, and which they're for, if that's more than the one that's marked. */
function swapSays(calls: readonly SquareCall[], { from, to, put }: Swap, n: number): { readonly name: string; readonly note: string | null } {
  const which = to - from === 1 ? String(from + 1) : `${String(from + 1)} and ${String(to)}`;
  if (put.length === 0) return { name: to - from === 1 ? "Leave it out" : `Leave out ${which}`, note: null };
  return { name: put.map((c, i) => sayingAfter(put[i - 1] ?? calls[from - 1], c)).join(", "), note: to - from === 1 && from === n ? null : `Instead of ${which}` };
}

function Swaps({ calls, n, taught, onSwap }: { calls: readonly SquareCall[]; n: number; taught: Taught; onSwap: (swap: Swap) => void }) {
  const found = useFound(useMemo(() => () => findSwaps(calls, n, taught), [calls, n, taught]));
  return (
    <span className="chain-swaps" role="group" aria-label={`Instead of call ${String(n + 1)}`} aria-live="polite">
      {found === undefined ? <span>Looking…</span> : found.length === 0 ? <span>Nothing better fits here and still gets them home.</span> : found.map((swap) => {
        const { name, note } = swapSays(calls, swap, n);
        return <button key={`${String(swap.from)} ${String(swap.to)} ${name}`} onClick={() => { onSwap(swap); }}>{name}{note !== null && <small>{note}</small>}</button>;
      })}
    </span>
  );
}

function OneChain({ chain, looked, others, taught, fresh, onSwap }: { chain: Chain; looked: Looked | null; others: readonly Chain[]; taught: Taught; fresh: ReadonlySet<SquareCall>; onSwap: (swap: Swap) => void }) {
  /** The call they've asked about, and the dance it was in. */
  const [asked, setAsked] = useState<{ readonly calls: readonly SquareCall[]; readonly n: number } | null>(null);
  const whole = useMemo(() => (looked === null ? [] : wholeChain(looked.danced, others.map((c) => c.calls))), [looked, others]);
  const timing = useMemo(() => saysTimes(chain.timing ?? []), [chain.timing]);
  const timed = (n: number) => {
    const t = chain.timing?.[n] ?? null;
    if (t === null) return null;
    const says = saysTime(t);
    return <>{says !== null && <small className="chain-time">{says}</small>}{t.said !== undefined && <BeatStrip said={t.said} />}</>;
  };
  if (looked === null) return <p>These calls can’t be danced any more: one of them has been corrected since.</p>;
  return (
    <>
      <CallList calls={chain.calls} all={looked.all} onBeat={chain.onBeat} fresh={(call) => fresh.has(call)} under={(n) => (<>{timed(n)}{looked.all[n]?.tone !== "change" ? null
        : asked?.calls === chain.calls && asked.n === n ? <Swaps calls={chain.calls} n={n} taught={taught} onSwap={onSwap} />
        : <button className="chain-ask" onClick={() => { setAsked({ calls: chain.calls, n }); }}>What else could go there?</button>}</>)} />
      {timing.length > 0 && <><h3>Your timing</h3><ul className="chain-whole">{timing.map((w) => <li key={w}>{w}</li>)}</ul></>}
      {whole.length > 0 && <><h3>The whole chain</h3><ul className="chain-whole">{whole.map((w) => <li key={w}>{w}</li>)}</ul></>}
    </>
  );
}

const NONE: ReadonlySet<SquareCall> = new Set();

export function ChainsSheet({ chains, open, kept, taught, untaught, onChange, onDance, onClose }: {
  chains: readonly Chain[]; /** The one to start with, or null for the list. */ open: number | null; /** Whether this device took the last change. */ kept: boolean; /** What the dancers know. */ taught: Taught; /** Whether it uses a move the class hasn't been taught. */ untaught: (chain: Chain) => boolean;
  onChange: (all: readonly Chain[]) => void; /** Null while they aren't home. */ onDance: ((chain: Chain) => void) | null; onClose: () => void;
}) {
  const [id, setId] = useState(open);
  const [sure, setSure] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus(); }, []);
  const rows = useMemo(() => chains.map((chain) => ({ chain, looked: lookAt(chain) })), [chains]);
  const at = chains.findIndex((c) => c.id === id);
  const saved = chains[at];
  /** The one they're looking at with other calls put in. It isn't kept till it's danced. */
  const [other, setOther] = useState<{ readonly id: number; readonly calls: readonly SquareCall[]; readonly fresh: ReadonlySet<SquareCall> } | null>(null);
  const changed = saved !== undefined && other?.id === saved.id ? other : null;
  const chain = useMemo(() => { if (saved === undefined || changed === null) return saved; const { onBeat: _, timing: __, ...rest } = saved; return { ...rest, calls: changed.calls }; }, [saved, changed]);
  const swap = (s: Swap) => { if (chain !== undefined) setOther({ id: chain.id, calls: swapped(chain.calls, s), fresh: new Set([...(changed?.fresh ?? []), ...s.put]) }); };
  // The ones danced before it, newest first.
  const others = useMemo(() => chains.slice(at + 1), [chains, at]);
  const back = () => { setSure(false); setOther(null); setId(null); };
  const looked = useMemo(() => (chain === undefined ? null : chain === saved ? rows[at]?.looked ?? null : lookAt(chain)), [chain, saved, rows, at]);
  return (
    <div className="chains" role="dialog" aria-modal="true" aria-label="Your chains" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      {chain !== undefined && (
        <div className="chain-bar">
          <button onClick={back}>All chains</button>
          {changed !== null ? <button onClick={() => { setOther(null); }}>Put it back</button> : <button aria-pressed={chain.star} onClick={() => { onChange(chains.map((c) => (c === chain ? { ...c, star: !c.star } : c))); }}>{chain.star ? "★ Good one" : "☆ Good one"}</button>}
        </div>
      )}
      <header>
        <h2>{chain === undefined ? "Your chains" : count(chain, looked)}</h2>
        {looked !== null && <p>{inShort(looked.all)}{(chain?.onBeat?.length ?? 0) > 0 && ` ★ ${String(chain?.onBeat?.length)} right on the beat.`}{changed !== null && " Changed, and not danced yet."}</p>}
      </header>
      {!kept && <p role="alert">This device wouldn’t keep them, so they’ll be gone when the page closes.</p>}
      <div className="chain-scroll" tabIndex={0} role="group" aria-label={chain === undefined ? "Chains, newest first" : "The calls"} key={chain?.id ?? "all"}>
        {chain !== undefined ? <>
          <OneChain chain={chain} looked={looked} others={others} taught={taught} fresh={changed?.fresh ?? NONE} onSwap={swap} />
          {changed === null && <button className="chain-delete" onClick={() => { if (!sure) { setSure(true); return; } onChange(chains.filter((c) => c !== chain)); back(); }}>{sure ? "Tap again to delete it" : "Delete this chain"}</button>}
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
        {chain !== undefined && <button className="chain-again" disabled={onDance === null || looked === null || untaught(chain)} onClick={() => { onDance?.(chain); }}>{untaught(chain) ? "It has moves they haven’t been taught" : onDance === null ? "Dance it once they’re home" : changed !== null ? "Dance it this way" : "Dance it again"}</button>}
        <button ref={closeRef} onClick={onClose}>Close</button>
      </footer>
    </div>
  );
}
