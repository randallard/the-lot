/** 🧪 The dancers made on this device, along the hall wall, and making one (2026-12-31, exploratory). Nobody has a name yet, so their picture and their checker say who's who. */
import { useEffect, useRef, useState } from "react";
import { useMedia } from "../dance/use-media";
import { alike } from "./color";
import { MOST } from "./kept-dancers";
import { Rows, Stage, type Turning } from "./Pictures";
import { EYES, HEADS, IRISES, LOOKS, PARTS, surprise, SWATCHES, type Eye, type Head, type Mine, type Part, type Recipe } from "./recipe";
import "./dancers.css";

const DANCES: Readonly<Record<Part, string>> = { boy: "Boy’s part", girl: "Girl’s part", either: "Either part" };
const HEAD_NAMES: Readonly<Record<Head, string>> = { round: "Round", gem: "Gem", diamond: "Diamond", wedge: "Wedge" };
const EYE_NAMES: Readonly<Record<Eye, string>> = { dots: "Dots", wide: "Wide", oval: "Oval", rectangle: "Rectangle", sleepy: "Sleepy", sly: "Sly", droopy: "Droopy" };
const TABS = ["Look", "Size", "Shape", "Eyes", "Color"] as const;
type Tab = (typeof TABS)[number];

/** The squares page's own checker: a square for boys and a circle for girls. Either is the one inside the other. */
const Checker = ({ part, color }: { readonly part: Part; readonly color: string }) => (
  <svg className="dancers-checker" viewBox="-12 -12 24 24" aria-hidden="true">
    {part !== "girl" && <rect x={-10} y={-10} width={20} height={20} rx={2} fill={color} />}
    {part === "girl" && <circle r={11} fill={color} />}
    {part === "either" && <circle r={7.4} fill={color} stroke="#fff" strokeWidth={2.4} />}
  </svg>
);

function Slide({ name, ends: [less, more], value, onChange }: { readonly name: string; readonly ends: readonly [string, string]; readonly value: number; readonly onChange: (v: number) => void }) {
  return <label className="dancers-slide"><b>{name}</b><input type="range" min={0} max={1} step={0.01} value={value} aria-label={`${name}, ${less.toLowerCase()} to ${more.toLowerCase()}`} onChange={(e) => { onChange(Number(e.target.value)); }} /><span>{less}</span><span>{more}</span></label>;
}
function Choose<T extends string>({ name, of, names, value, onPick }: { readonly name: string; readonly of: readonly T[]; readonly names: Readonly<Record<T, string>>; readonly value: T; readonly onPick: (v: T) => void }) {
  return <fieldset className="dancers-choose"><legend>{name}</legend><div data-many={of.length > 4}>{of.map((v) => <button key={v} aria-pressed={v === value} onClick={() => { onPick(v); }}>{names[v]}</button>)}</div></fieldset>;
}
function Colors({ name, of, value, onPick }: { readonly name: string; readonly of: readonly string[]; readonly value: string; readonly onPick: (v: string) => void }) {
  const mixed = !of.includes(value);
  return (
    <fieldset className="dancers-colors"><legend>{name}</legend><div>
      {of.map((c, i) => <button key={c} aria-pressed={c === value} aria-label={`${name} ${String(i + 1)}`} style={{ background: c }} onClick={() => { onPick(c); }} />)}
      <label className="dancers-mix" data-on={mixed} style={mixed ? { background: value } : undefined}>{!mixed && <span>Mix</span>}<input type="color" aria-label={`Mix ${name.toLowerCase()}`} value={value} onChange={(e) => { onPick(e.target.value); }} /></label>
    </div></fieldset>
  );
}

function Making({ who, others, onChange, onDone, onHome }: { readonly who: Mine; readonly others: readonly Mine[]; readonly onChange: (m: Mine) => void; readonly onDone: () => void; readonly onHome: () => void }) {
  const [tab, setTab] = useState<Tab>("Look");
  const [was, setWas] = useState<Mine | null>(null);
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const turning = useRef<Turning>({ yaw: -0.25, twirls: 0 });
  const from = useRef<number | null>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { doneRef.current?.focus(); }, []);
  const set = (r: Partial<Mine>) => { onChange({ ...who, ...r }); };
  const whole = (r: Recipe) => { setWas(who); set(r); };
  const letGo = () => { from.current = null; };
  return (
    <div className="dancers-making">
      <header><button onClick={onHome}>Send home</button><button ref={doneRef} className="is-go" onClick={onDone}>Done</button></header>
      <div className="dancers-stage" onPointerDown={(e) => { if (e.target instanceof Element && e.target.closest("button") !== null) return; e.currentTarget.setPointerCapture(e.pointerId); from.current = e.clientX; }} onPointerMove={(e) => { if (from.current === null) return; turning.current.yaw += (e.clientX - from.current) * 0.012; from.current = e.clientX; }} onPointerUp={letGo} onPointerCancel={letGo}>
        <Stage of={who} beside={tab === "Size"} turning={turning} />
        {tab === "Size" && <p>Gray is the usual size</p>}
        <div className="dancers-acts">
          <button onClick={() => { if (still) turning.current.yaw += Math.PI / 2; else turning.current.twirls += 1; }}>Twirl</button>
          <button onClick={() => { whole(surprise(Math.random)); }}>Surprise me</button>
          {was !== null && <button className="is-undo" onClick={() => { onChange({ ...was, part: who.part }); setWas(null); }}>Undo</button>}
        </div>
      </div>
      <div className="dancers-part" role="group" aria-label="Which part they dance">{PARTS.map((p) => <button key={p} aria-pressed={p === who.part} onClick={() => { set({ part: p }); }}><Checker part={p} color={who.color} />{DANCES[p]}</button>)}</div>
      <div className="dancers-tabs" role="tablist" aria-label="What to change" onKeyDown={(e) => {
        const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        const next = by === 0 ? undefined : TABS[(TABS.indexOf(tab) + by + TABS.length) % TABS.length];
        if (next !== undefined) { setTab(next); document.getElementById(`dancers-${next}`)?.focus(); }
      }}>{TABS.map((t) => <button key={t} id={`dancers-${t}`} role="tab" aria-selected={t === tab} aria-controls="dancers-panel" tabIndex={t === tab ? 0 : -1} onClick={() => { setTab(t); }}>{t}</button>)}</div>
      <section id="dancers-panel" className="dancers-panel" role="tabpanel" aria-labelledby={`dancers-${tab}`}>
        {tab === "Look" && <div className="dancers-looks"><Rows people={LOOKS} across={3} row={112} foot={102} scale={42} />{LOOKS.map((l, i) => <button key={l.color} aria-label={`Start from look ${String(i + 1)}`} onClick={() => { whole(l); }} />)}</div>}
        {tab === "Size" && <>
          <Slide name="Height" ends={["Short", "Tall"]} value={who.tall} onChange={(tall) => { set({ tall }); }} />
          <Slide name="Build" ends={["Slim", "Broad"]} value={who.wide} onChange={(wide) => { set({ wide }); }} />
          <Slide name="Arms" ends={["Short", "Long"]} value={who.arms} onChange={(arms) => { set({ arms }); }} />
        </>}
        {tab === "Shape" && <>
          <Choose name="Head" of={HEADS} names={HEAD_NAMES} value={who.head} onPick={(head) => { set({ head }); }} />
          <Slide name="Head size" ends={["Small", "Big"]} value={who.size} onChange={(size) => { set({ size }); }} />
          <Choose name="Body" of={["smooth", "cut"]} names={{ smooth: "Smooth", cut: "Cut" }} value={who.cut ? "cut" : "smooth"} onPick={(b) => { set({ cut: b === "cut" }); }} />
        </>}
        {tab === "Eyes" && <>
          <Choose name="Eyes" of={EYES} names={EYE_NAMES} value={who.eye} onPick={(eye) => { set({ eye }); }} />
          <Colors name="Eye color" of={IRISES} value={who.iris} onPick={(iris) => { set({ iris }); }} />
        </>}
        {tab === "Color" && <>
          <Colors name="Dancer’s color" of={SWATCHES} value={who.color} onPick={(color) => { set({ color }); }} />
          <p className="dancers-note">{others.some((o) => alike(o.color, who.color)) ? "Another dancer’s color is close to this. Their checkers would be hard to tell apart." : "Their checker is this color too."}</p>
        </>}
      </section>
    </div>
  );
}

export interface DancersPageProps { readonly mine: readonly Mine[]; /** There's a dance going on, so changes wait until it's over. */ readonly later: boolean; readonly onChange: (all: readonly Mine[]) => void; readonly onClose: () => void }
export function DancersPage({ mine, later, onChange, onClose }: DancersPageProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [gone, setGone] = useState<{ readonly who: Mine; readonly at: number } | null>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const who = mine.find((m) => m.id === open);
  const looking = who === undefined;
  useEffect(() => { if (looking) doneRef.current?.focus(); }, [looking]);
  const make = () => {
    const id = Math.max(0, gone?.who.id ?? 0, ...mine.map((m) => m.id)) + 1, look = surprise(Math.random);
    setGone(null);
    onChange([...mine, { ...look, color: SWATCHES.find((c) => !mine.some((m) => alike(m.color, c))) ?? look.color, id, part: "either" }]);
    setOpen(id);
  };
  return (
    <div className="dancers" role="dialog" aria-label="Dancers" onKeyDown={(e) => { if (e.key === "Escape") { if (looking) onClose(); else setOpen(null); } }}>
      {who !== undefined ? <Making key={who.id} who={who} others={mine.filter((m) => m !== who)} onChange={(m) => { onChange(mine.map((o) => (o.id === m.id ? m : o))); }} onDone={() => { setOpen(null); }} onHome={() => { setGone({ who, at: mine.indexOf(who) }); onChange(mine.filter((m) => m !== who)); setOpen(null); }} /> : (
        <div className="dancers-wall">
          <header><h2>Dancers</h2><button ref={doneRef} onClick={onClose}>Done</button></header>
          <div className="dancers-list">
            {mine.length === 0 ? <p className="dancers-nobody">Nobody’s here yet. Make a dancer and they’ll come to your dance.</p> : (
              <>
                <div className="dancers-line" style={{ height: Math.ceil(mine.length / 3) * 196 }}>
                  <Rows people={mine} across={3} row={196} foot={152} scale={66} />
                  {mine.map((m, i) => <button key={m.id} aria-label={`Dancer ${String(i + 1)}, ${DANCES[m.part].toLowerCase()}. Change them`} onClick={() => { setGone(null); setOpen(m.id); }}><Checker part={m.part} color={m.color} /><span>{DANCES[m.part]}</span></button>)}
                </div>
                <p className="dancers-note">{later ? "They’ll come in once this dance is over." : "They take the first places in your squares, and made-up dancers take the rest."}</p>
              </>
            )}
          </div>
          <footer>
            {gone !== null && <p role="status">Dancer sent home. <button className="is-plain" onClick={() => { onChange([...mine.slice(0, gone.at), gone.who, ...mine.slice(gone.at)]); setGone(null); }}>Bring them back</button></p>}
            <button className="is-go" disabled={mine.length >= MOST} onClick={make}>{mine.length >= MOST ? "Every place is taken" : "New dancer"}</button>
          </footer>
        </div>
      )}
    </div>
  );
}
