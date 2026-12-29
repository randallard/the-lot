/**
 * 🧪 The chains danced on this device, and what there is to say about one (2026-12-29). A chain is drawn as a strip, as wide as it's
 * long, coloured by the shape each call leaves them in, so a chain that stays in lines all the way looks like it.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { SQUARED_SET, type Danced, type FormationId } from "square-one";
import { beatsOf, callName, saying } from "../dance/called";
import { formationName } from "../dance/fasr-words";
import { flowNotes } from "./flow";
import { endingOf, review, type About, type Note } from "./review";
import { danceChain, type Chain } from "./saved-chains";
import "./chains.css";

const HEADING: Readonly<Record<About, string>> = { length: "Length", free: "Free hands", turning: "Turning", balance: "Left and right", calls: "Calls", shapes: "Formations", order: "Boys and girls", work: "Who's dancing", people: "Who they meet", opening: "Opening", ending: "Ending" };
const ENDS = { allemande: "by an Allemande Left", grand: "by a Right and Left Grand", straight: "straight home" } as const;
const family = (id: FormationId): string => id.includes("wave") ? "waves" : id.includes("tag") ? "tags" : id.includes("column") ? "columns" : id.includes("line") ? "lines"
  : id.includes("square") || id.includes("circle") ? "square" : "couples";
const KEY = { square: "Square or circle", couples: "Couples", lines: "Lines", waves: "Waves", columns: "Columns", tags: "Tags" } as const;

interface Looked { readonly danced: readonly Danced[]; readonly long: readonly number[]; readonly beats: number }
function lookAt(chain: Chain): Looked | null {
  const danced = danceChain(SQUARED_SET, chain.calls);
  if (danced === null) return null;
  const long = danced.map((d, i) => beatsOf(danced[i - 1]?.after ?? SQUARED_SET, d));
  return { danced, long, beats: long.reduce((a, b) => a + b, 0) };
}

function Strip({ looked, lit }: { looked: Looked; lit: readonly number[] }) {
  return (
    <span className="chain-strip" aria-hidden="true">
      {looked.danced.map((d, i) => <span key={i} className={`is-${family(d.formation)}${lit.length > 0 && !lit.includes(i) ? " is-dim" : ""}`} style={{ flexGrow: looked.long[i] }} />)}
    </span>
  );
}

const count = (chain: Chain, looked: Looked | null) => `${String(chain.calls.length)} ${chain.calls.length === 1 ? "call" : "calls"}${looked === null ? "" : `, ${String(Math.round((60 * looked.beats) / chain.bpm))} s`}`;
const when = (chain: Chain) => new Date(chain.at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function OneChain({ chain, others, onDance }: { chain: Chain; others: readonly Chain[]; onDance: ((chain: Chain) => void) | null }) {
  const looked = useMemo(() => lookAt(chain), [chain]);
  const notes = useMemo(() => looked === null ? [] : [...flowNotes(looked.danced, saying), ...review(looked.danced, looked.beats, chain.bpm, others.map((c) => c.calls), { call: callName, saying, formation: formationName })], [looked, chain.bpm, others]);
  const [picked, setPicked] = useState<Note | null>(null);
  if (looked === null) return <p>These calls can’t be danced any more: one of them has been corrected since.</p>;
  const lit = picked?.at ?? [];
  const some = (look: boolean) => notes.filter((n) => n.look === look);
  const list = (which: readonly Note[]) => (
    <ul className="chain-notes">
      {which.map((n) => (
        <li key={n.says}>{n.at.length === 0 ? <p><b>{HEADING[n.about]}</b>{n.says}</p>
          : <button aria-pressed={n === picked} onClick={() => { setPicked(n === picked ? null : n); }}><b>{HEADING[n.about]}</b>{n.says}
            {/* Here rather than down in the list of calls, which would lose the note. */}
            {n === picked && <small>{n.at.map((i) => `${String(i + 1)}.\u00a0${saying(looked.danced[i]?.call ?? { call: "pass-thru", who: "all" }).replaceAll(" ", "\u00a0")}`).join(", ")}</small>}</button>}</li>
      ))}
    </ul>
  );
  return (
    <>
      <Strip looked={looked} lit={lit} />
      <p className="chain-key">{Object.entries(KEY).filter(([k]) => looked.danced.some((d) => family(d.formation) === k)).map(([k, says]) => <span key={k}><i className={`is-${k}`} />{says}</span>)}</p>
      <div className="chain-scroll" tabIndex={0} role="group" aria-label="What there is to say, and the calls">
        {some(true).length > 0 && <><h3>Worth a look</h3>{list(some(true))}</>}
        <h3>How it is</h3>
        {list(some(false))}
        <h3>The calls</h3>
        <ol className="chain-calls">
          {looked.danced.map((d, i) => <li key={i} className={lit.includes(i) ? "is-lit" : undefined}><b>{saying(d.call)}</b><small>{formationName(d.formation)}</small></li>)}
        </ol>
      </div>
      <button className="chain-again" disabled={onDance === null} onClick={() => { onDance?.(chain); }}>{onDance === null ? "Dance it again, once they’re home" : "Dance it again"}</button>
    </>
  );
}

export function ChainsSheet({ chains, open, kept, onChange, onDance, onClose }: {
  chains: readonly Chain[]; /** The one to start with, or null for the list. */ open: number | null; /** Whether this device took the last change. */ kept: boolean;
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
  return (
    <div className="chains" role="dialog" aria-modal="true" aria-label="Your chains" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <header>
        <h2>{chain === undefined ? "Your chains" : count(chain, rows[at]?.looked ?? null)}</h2>
        {chain !== undefined && <button aria-pressed={chain.star} onClick={() => { onChange(chains.map((c) => (c === chain ? { ...c, star: !c.star } : c))); }}>{chain.star ? "★ Good one" : "☆ Good one"}</button>}
      </header>
      {!kept && <p role="alert">This device wouldn’t keep them, so they’ll be gone when the page closes.</p>}
      {chain !== undefined ? <OneChain key={chain.id} chain={chain} others={others} onDance={onDance} />
        : rows.length === 0 ? <p className="chain-scroll">Call from home until everybody’s home again, and that chain is kept here.</p>
        : (
          <ul className="chain-scroll chain-list">
            {rows.map(({ chain: c, looked }) => (
              <li key={c.id}><button onClick={() => { setId(c.id); }}>
                <span><b>{c.star ? "★ " : ""}{c.calls.slice(0, 2).map(saying).join(", ")}</b><small>{count(c, looked)}</small></span>
                {looked !== null && <Strip looked={looked} lit={[]} />}
                <small>{when(c)}{c.times > 1 ? `, danced ${String(c.times)} times` : ""}, {ENDS[endingOf(c.calls)]}</small>
              </button></li>
            ))}
          </ul>
        )}
      <footer>
        {chain !== undefined && <>
          <button onClick={back}>All chains</button>
          <button onClick={() => { if (!sure) { setSure(true); return; } onChange(chains.filter((c) => c !== chain)); back(); }}>{sure ? "Tap again to delete" : "Delete"}</button>
        </>}
        <button ref={closeRef} onClick={onClose}>Close</button>
      </footer>
    </div>
  );
}
