/**
 * `#review2`'s controls for a phone held upright (2026-12-26). Same session, same facts, same actions as
 * the desktop screen: this only lays them out for one thumb.
 *
 * - Everything is at the bottom, and nothing covers the dancers.
 * - The timeline, transport and bottom row never move. Dials and sheets open above them.
 * - A part is picked on the strip, a dancer laid out hand to hand in their own floor colour. Hands are
 *   a few pixels wide in the scene, and the upper arm isn't drawn there at all.
 */
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { dragDial, PX_PER, snapTo } from "./phone-dial";
import { dialKey, PARTS, WIDTH_KEY, type Aspect, type PartId } from "./pose-dials";
import type { DialKey, Keyframe, ReviewFlag, Source } from "./pose-events";
import { sameMoment, SPACING, torsoHere, type Action, type Session } from "./review2-session";
import type { StarThruMetrics } from "./star-thru-solve";
import "./review2-phone.css";

interface Placed { readonly keyframe: Keyframe; readonly source: Source }
interface Person { readonly id: string; readonly label: string }

/** What the Solve panel needs to know of the couple on the floor. */
export interface Solving {
  /** The torso change the couple's bake was made with, 0–1. */
  readonly share: number;
  readonly before: StarThruMetrics | undefined;
  readonly after: StarThruMetrics | undefined;
  /** How many keyframes will steer it, and whether there are dials to keep as one more first. */
  readonly keyframes: number;
  readonly unkept: boolean;
  readonly run: () => void;
  /** Make the new solve the couple's own, or drop it. Null where there's no dev machine to file it. */
  readonly decide: ((verdict: "kept" | "tossed") => void) | null;
}

export interface PhoneProps {
  readonly session: Session;
  readonly dispatch: (a: Action) => void;
  readonly beats: number;
  /** The move's named moments, 0–1. */
  readonly landmarks: readonly (readonly [number, readonly string[]])[];
  readonly timeline: readonly Placed[];
  readonly set: Readonly<Record<DialKey, number>>;
  readonly valueOf: (k: DialKey) => number | undefined;
  readonly frozen: boolean;
  readonly dancers: readonly string[];
  readonly headRef: Ref<HTMLDivElement>;
  readonly readRef: Ref<HTMLSpanElement>;
  readonly clock: { readonly current: number };
  readonly togglePlay: () => void;
  readonly stepBy: (dir: 1 | -1) => void;
  readonly setKeyframe: () => void;
  readonly describeKey: (k: DialKey) => { who: string; part: string; aspect: string; unit: string };
  readonly frameActions: (f: Placed) => readonly { readonly label: string; readonly run: () => void }[];
  readonly figure: { readonly id: string; readonly label: string };
  readonly figures: readonly { readonly id: string; readonly label: string }[];
  readonly people: readonly Person[];
  readonly beau: string;
  readonly belle: string;
  readonly only: boolean;
  readonly go: (beau: string, belle: string, opts?: { figureId?: string; only?: boolean }) => void;
  readonly flagOf: (beau: string, belle: string) => ReviewFlag;
  readonly toggleLock: () => void;
  /** Changes not sent to the dev machine yet, or null where there's no dev machine to send to. */
  readonly unsent: number | null;
  readonly send: () => void;
  /** Solving this couple from here, or null for a figure that can't be yet. */
  readonly solve: Solving | null;
  readonly save: () => void;
  readonly load: () => void;
  readonly persistent: boolean | null;
}

const value = (v: number | undefined, unit: string) => (v === undefined ? "–" : `${String(Math.round(v * 10) / 10)}${unit === "°" ? "°" : ` ${unit}`}`);

/** One dial: drag anywhere along it, from wherever it is. */
function Wheel({ label, aspect, v, isSet, locked, playing, onPause, onChange }: {
  label: string; aspect: Aspect; v: number | undefined; isSet: boolean; locked: boolean; playing: boolean;
  onPause: () => void; onChange: (v: number | null) => void;
}) {
  const drag = useRef<{ x: number; from: number } | null>(null);
  const off = v === undefined || locked;
  const pxPer = PX_PER[aspect.unit];
  return (
    <div className={`r2p-dial${isSet ? " is-set" : ""}`}>
      <span className="r2p-dial-name">{label}</span>
      <div
        className="r2p-wheel"
        role="slider" tabIndex={off ? -1 : 0}
        aria-label={label} aria-valuemin={aspect.min} aria-valuemax={aspect.max} aria-valuenow={v ?? 0} aria-valuetext={value(v, aspect.unit)} aria-disabled={off}
        style={{ backgroundPositionX: `calc(50% + ${String((v ?? 0) * pxPer)}px)` }}
        onPointerDown={(e) => {
          if (off) return;
          // The floor is moving: the first touch stops it, so the dial starts from a pose you can see.
          if (playing) { onPause(); return; }
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, from: v };
        }}
        onPointerMove={(e) => {
          if (drag.current === null) return;
          const to = dragDial(drag.current.from, e.clientX - drag.current.x, aspect);
          if (to !== v) onChange(to);
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onKeyDown={(e) => {
          if (off || playing || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
          e.preventDefault();
          e.stopPropagation();
          onChange(Math.min(aspect.max, Math.max(aspect.min, v + (e.key === "ArrowRight" ? aspect.step : -aspect.step))));
        }}
      >
        <output>{value(v, aspect.unit)}</output>
      </div>
      <button className="r2p-reset" aria-label={`Undo ${label}`} disabled={!isSet || locked || playing} onClick={() => { onChange(null); }}>↺</button>
    </div>
  );
}

/** Their right hand is on your left, as if they were facing you. */
const STRIP: readonly { readonly part: PartId; readonly name: string }[] = [
  { part: "hand-right", name: "right hand" },
  { part: "forearm-right", name: "forearm" },
  { part: "upper-arm-right", name: "upper" },
  { part: "head", name: "head" },
  { part: "torso", name: "torso" },
  { part: "upper-arm-left", name: "upper" },
  { part: "forearm-left", name: "forearm" },
  { part: "hand-left", name: "left hand" },
];
/** Dial names short enough to sit beside a wheel; the desktop card's own otherwise. */
const SHORT: Readonly<Record<string, string>> = {
  "upper-arm.raise": "Raise", "upper-arm.toward": "Toward side", "upper-arm.length": "Length",
  "forearm.pitch": "Up / down", "forearm.heading": "Toward side", "forearm.length": "Length",
  "hand.bend": "Bend", "hand.side": "Side to side", "hand.roll": "Palm roll",
  "torso.lean-fwd": "Lean forward", "torso.lean-side": "Lean side", "torso.facing": "Facing", "torso.x": "Floor x", "torso.z": "Floor z", "torso.length": "Length",
  "head.turn": "Turn", "head.nod": "Nod", "head.tilt": "Tilt",
};
const WIDTH: Aspect = { id: "width", label: "Couple width", min: 0, max: 300, step: 1, unit: "cm" };
const SPACE: Aspect = { id: "spacing", label: "Between couples", min: SPACING.min * 100, max: SPACING.max * 100, step: SPACING.nudge * 100, unit: "cm" };
const TORSO: Aspect = { id: "torso", label: "Torso change", min: 0, max: 100, step: 5, unit: "%" };
const roleOf = (d: number) => (d % 2 === 0 ? "beau" : "belle");

function Pick<T extends string>({ label, value: at, options, onPick }: { label: string; value: T; options: readonly (readonly [T, string])[]; onPick: (v: T) => void }) {
  return (
    <div className="r2p-pick" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} aria-pressed={v === at} onClick={() => { onPick(v); }}>{text}</button>)}
    </div>
  );
}

function Switch({ on, label, children, onChange }: { on: boolean; label: string; children: ReactNode; onChange: (on: boolean) => void }) {
  return (
    <label className="r2p-switch">
      <span><b>{label}</b><small>{children}</small></span>
      <input type="checkbox" checked={on} onChange={(e) => { onChange(e.target.checked); }} />
    </label>
  );
}

/** The numbers worth comparing two solves by. */
function readout(m: StarThruMetrics): Readonly<Record<"beau" | "belle" | "stretch" | "hands" | "jerk" | "overlap", string>> {
  const by = (g: number) => `${g < 0 ? "−" : "+"}${String(Math.abs(Math.round(g * 100)))} cm`;
  const cm = (x: number) => `${(x * 100).toFixed(1)} cm`;
  return { beau: by(m.grow[0]), belle: by(m.grow[1]), stretch: `${m.stretch.toFixed(1)}×`, hands: cm(m.holdGap), jerk: cm(m.jerk), overlap: cm(m.clip) };
}

const FLAG_MARK: Readonly<Record<ReviewFlag, readonly [string, string]>> = {
  none: ["", "no keyframes of its own"], custom: ["◆", "its own keyframes"], stale: ["!", "its own keyframes, older than every couple's"], locked: ["✓", "accepted"],
};

/** The two solves side by side. The heading you tap is the one on the floor. */
function Compare({ before, after, take, names, onTake }: { before: StarThruMetrics | undefined; after: StarThruMetrics | undefined; take: Session["take"]; names: readonly [string, string]; onTake: (to: Session["take"]) => void }) {
  const a = before && readout(before);
  const b = after && readout(after);
  const rows = [
    [`${names[0]}'s torso`, "beau"], [`${names[1]}'s torso`, "belle"], ["Longest arm stretch", "stretch"], ["Hands too far apart", "hands"], ["Worst arm jerk", "jerk"],
    // Half a centimetre is what the bakes themselves call clean.
    ...((before?.clip ?? 0) > 0.005 || (after?.clip ?? 0) > 0.005 ? [["Bodies overlap", "overlap"] as const] : []),
  ] as const;
  return (
    <table className="r2p-compare">
      <thead>
        <tr>
          <td />
          <th scope="col"><button aria-pressed={after === undefined || take === "before"} onClick={() => { onTake("before"); }}>Before</button></th>
          <th scope="col"><button aria-pressed={after !== undefined && take === "after"} disabled={after === undefined} onClick={() => { onTake("after"); }}>After</button></th>
        </tr>
      </thead>
      <tbody>{rows.map(([label, k]) => <tr key={k}><th scope="row">{label}</th><td>{a?.[k] ?? "–"}</td><td>{b?.[k] ?? "–"}</td></tr>)}</tbody>
    </table>
  );
}

/** The torso change, the Solve button and the two solves compared: the phone's sheet and the laptop's card. */
export function SolvePanel({ session: s, dispatch, solve, names }: { session: Session; dispatch: (a: Action) => void; solve: Solving | null; names: readonly [string, string] }) {
  if (solve === null) return <p>Only Star Thru can be solved from here so far.</p>;
  const busy = s.solving !== null;
  return (
    <>
      <Wheel label={TORSO.label} aspect={TORSO} v={Math.round(torsoHere(s, solve.share) * 100)} isSet={torsoHere(s, solve.share) !== solve.share} locked={busy} playing={false} onPause={() => undefined} onChange={(v) => { dispatch({ type: "torso", share: v === null ? solve.share : v / 100 }); }} />
      <div className="r2p-decide">
      <button className="r2p-solve" disabled={busy} style={{ backgroundSize: `${String((s.solving?.done ?? 0) * 100)}% 100%` }} onClick={solve.run}>
        {s.solving !== null
          ? s.solving.loaded === s.loaded ? "Solving…" : "Solving another couple…"
          : solve.unkept ? "Set keyframe and solve"
          : solve.keyframes === 0 ? "Solve" : `Solve with ${String(solve.keyframes)} keyframe${solve.keyframes === 1 ? "" : "s"}`}
      </button>
      {solve.decide !== null && solve.after !== undefined && !busy && (
        <>
          <button onClick={() => { solve.decide?.("tossed"); }}>Toss</button>
          <button className="r2p-keepit" onClick={() => { solve.decide?.("kept"); }}>Keep</button>
        </>
      )}
      </div>
      <Compare before={solve.before} after={solve.after} take={s.take} names={names} onTake={(to) => { dispatch({ type: "take", to }); }} />
    </>
  );
}

export function PhoneControls({ headRef, readRef, clock, ...p }: PhoneProps) {
  const { session: s, dispatch, timeline, set, valueOf, frozen } = p;
  const { t, playing, selected, sheet } = s;
  // Which dancer the strip shows when no part is open. The open part's own dancer otherwise.
  const [idle, setIdle] = useState(0);
  const dancer = selected?.dancer ?? idle;
  const rail = useRef<HTMLDivElement>(null);
  const nameOf = (id: string) => p.people.find((x) => x.id === id)?.label ?? id;
  const at = playing ? undefined : timeline.find((f) => sameMoment(f.keyframe.t, t));
  const passed = p.landmarks.filter(([f]) => f <= t + 0.0005).at(-1)?.[1];
  const flag = p.flagOf(p.beau, p.belle);
  const unkept = s.edits === null ? 0 : Object.keys(s.edits.values).length;
  const open = (to: Session["sheet"]) => { dispatch({ type: "sheet", to: sheet === to ? null : to }); };
  const edit = (key: DialKey, v: number | null) => { dispatch({ type: "edit", key, value: v }); };
  const pause = () => { dispatch({ type: "pause", at: clock.current }); };

  // The debug console's gear (eruda, index.html) starts at the bottom right, under the thumb.
  useEffect(() => {
    const tool = (window as unknown as { eruda?: { position?: (at: { x: number; y: number }) => void } }).eruda /* cast: a script tag's global, absent when the CDN is (ADR-0071) */;
    tool?.position?.({ x: window.innerWidth - 48, y: 8 });
  }, []);

  /** Where the thumb went down, until it moves: a tap catches on a keyframe or named moment, a drag never does. */
  const tapAt = useRef<number | null>(null);
  const scrub = (x: number, catches: boolean) => {
    const r = rail.current?.getBoundingClientRect();
    if (r === undefined) return;
    const stops = [...timeline.map((f) => f.keyframe.t), ...p.landmarks.map(([f]) => f)];
    const to = Math.min(1, Math.max(0, (x - r.left) / r.width));
    dispatch({ type: "seek", to: catches ? snapTo(to, stops, 7 / r.width) : to });
  };

  const wheel = (key: DialKey, a: Aspect, label: string) => (
    <Wheel key={key} label={label} aspect={a} v={valueOf(key)} isSet={set[key] !== undefined} locked={frozen} playing={playing} onPause={pause} onChange={(v) => { edit(key, v); }} />
  );

  return (
    <div className="r2p">
      {sheet === null && selected !== null && (
        <section className="r2p-dials" aria-label={PARTS[selected.part].label}>
          <div className="r2p-scroll">
            {PARTS[selected.part].aspects.filter((a) => a.readOnly !== true).map((a) =>
              wheel(dialKey(selected.dancer, selected.part, a.id), a, SHORT[`${selected.part.replace(/-(left|right)$/, "")}.${a.id}`] ?? a.label))}
            {selected.part === "torso" && wheel(WIDTH_KEY, WIDTH, WIDTH.label)}
            {!selected.part.includes("arm-") && <p className="r2p-key">{selected.part === "torso" ? "A solve follows the length, not the others." : "A solve follows arm dials and torso length only."}</p>}
          </div>
        </section>
      )}

      {sheet === "couple" && (
        <section className="r2p-sheet" aria-label="Couple">
          <div className="r2p-scroll">
            <table className="r2p-grid">
              <thead><tr><td />{p.people.map((x) => <th key={x.id} scope="col">{x.label}</th>)}</tr></thead>
              <tbody>
                {p.people.map((b) => (
                  <tr key={b.id}>
                    <th scope="row">{b.label}</th>
                    {p.people.map((g) => {
                      const f = p.flagOf(b.id, g.id);
                      return (
                        <td key={g.id}>
                          <button className={`is-${f}`} aria-pressed={b.id === p.beau && g.id === p.belle} aria-label={`${b.label} beau, ${g.label} belle, ${FLAG_MARK[f][1]}`} onClick={() => { p.go(b.id, g.id); }}>
                            {FLAG_MARK[f][0]}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="r2p-key">Beaus down the side, belles across. ◆ own keyframes, ! needs another look, ✓ accepted</p>
            <h3>Keyframes change</h3>
            <Pick label="Keyframes change" value={p.only ? "one" : "all"} options={[["one", "This couple"], ["all", "Every couple"]]} onPick={(v) => { p.go(p.beau, p.belle, { only: v === "one" }); }} />
            <div className="r2p-row">
              <button onClick={() => { p.go(p.belle, p.beau); }}>Swap beau and belle</button>
              <button onClick={p.toggleLock}>{flag === "locked" ? "Unlock couple" : "Accept couple"}</button>
            </div>
            <h3>Figure</h3>
            <select aria-label="Figure" value={p.figure.id} onChange={(e) => { p.go(p.beau, p.belle, { figureId: e.target.value }); }}>
              {p.figures.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>
        </section>
      )}

      {sheet === "view" && (
        <section className="r2p-sheet" aria-label="View">
          <div className="r2p-scroll">
            <h3>Play</h3>
            <Pick label="Play" value={s.mode} options={[["solver", "The solved move"], ["keyframes", "My keyframes"]]} onPick={(mode) => { dispatch({ type: "setMode", mode }); }} />
            <h3>Twirl</h3>
            <Pick label="Twirl" value={s.accommodation} options={[["coin", "Coin flip"], ["reshape", "Reach"], ["break", "Break"]]} onPick={(to) => { dispatch({ type: "accommodation", to }); }} />
            <Switch label="All couples" on={s.allCouples} onChange={(on) => { dispatch({ type: "allCouples", on }); }}>Show the other 24 dancing too</Switch>
            <Switch label="Turn around each loop" on={s.turnAround} onChange={(on) => { dispatch({ type: "turnAround", on }); }}>See it from the front, then the back</Switch>
            <Switch label="Solved" on={s.baked} onChange={(on) => { dispatch({ type: "baked", on }); }}>Off, the floor poses them itself</Switch>
            <Switch label="Hands on the arc" on={s.handsOnArc} onChange={(on) => { dispatch({ type: "handsOnArc", on }); }}>Joined hands follow one arc overhead</Switch>
            <Wheel label={SPACE.label} aspect={SPACE} v={s.spacing * 100} isSet={s.spacing !== SPACING.initial} locked={false} playing={false} onPause={pause} onChange={(v) => { dispatch({ type: "spacing", by: (v === null ? SPACING.initial : v / 100) - s.spacing }); }} />
            <div className="r2p-row">
              <button onClick={p.save}>Save a file here</button>
              <button onClick={p.load}>Load a file</button>
            </div>
          </div>
        </section>
      )}

      {sheet === "solve" && (
        <section className="r2p-sheet" aria-label="Solve">
          <div className="r2p-scroll">
            <SolvePanel session={s} dispatch={dispatch} solve={p.solve} names={[nameOf(p.beau), nameOf(p.belle)]} />
          </div>
        </section>
      )}

      {sheet === "frame" && (
        <section className="r2p-sheet" aria-label="Keyframe">
          <header>
            <h2>Keyframe at beat {(t * p.beats).toFixed(2)}</h2>
            <button className="r2p-close" aria-label="Close keyframe" onClick={() => { dispatch({ type: "sheet", to: null }); }}>×</button>
          </header>
          <div className="r2p-scroll">
            {at === undefined ? <p>No keyframe at this moment.</p> : (
              <>
                <p>{at.source === "own" ? "This couple's own." : at.source === "hidden" ? "Every couple's, hidden for this one." : "Every couple's."}</p>
                {at.keyframe.setKeys.length === 0
                  ? <p>Nothing dialled. It holds the pose as it was here.</p>
                  : (
                    <ul>
                      {at.keyframe.setKeys.map((k) => {
                        const d = p.describeKey(k);
                        return <li key={k}><span>{d.who} {d.part.toLowerCase()}<small>{d.aspect}</small></span><b>{value(at.keyframe.values[k], d.unit)}</b></li>;
                      })}
                    </ul>
                  )}
                <div className="r2p-row">{p.frameActions(at).map((a) => <button key={a.label} onClick={a.run}>{a.label}</button>)}</div>
              </>
            )}
          </div>
        </section>
      )}

      {sheet === null && (
        <div className={`r2p-body is-${roleOf(dancer)}`}>
          <div className="r2p-who" role="group" aria-label="Dancer">
            {p.dancers.map((name, d) => (
              <button
                key={name} className={`is-${roleOf(d)}`} aria-pressed={d === dancer}
                onClick={() => { setIdle(d); if (selected !== null) dispatch({ type: "select", selected: { dancer: d, part: selected.part } }); }}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="r2p-strip" role="group" aria-label="Body part">
            {STRIP.map(({ part, name }) => {
              const dialled = PARTS[part].aspects.some((a) => set[dialKey(dancer, part, a.id)] !== undefined);
              return (
                <button
                  key={part} className={`is-${part.replace(/-(left|right)$/, "")}`} aria-pressed={selected?.part === part} aria-label={`${PARTS[part].label}${dialled ? ", dialled" : ""}`}
                  onClick={() => {
                    if (selected?.part === part) { setIdle(dancer); dispatch({ type: "closePart" }); }
                    else dispatch({ type: "select", selected: { dancer, part } });
                  }}
                >
                  <i aria-hidden>{dialled ? "◆" : ""}</i>
                  <span>{name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="r2p-time">
        <div className="r2p-caption">
          <span>{playing ? "" : passed?.[0] ?? ""}</span>
          {at !== undefined && <button aria-expanded={sheet === "frame"} onClick={() => { open("frame"); }}>◆ Keyframe details</button>}
        </div>
        <div
          ref={rail} className="r2p-rail"
          role="slider" tabIndex={0} aria-label="Moment" aria-valuemin={0} aria-valuemax={p.beats} aria-valuenow={t * p.beats} aria-valuetext={`beat ${(t * p.beats).toFixed(2)}`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); tapAt.current = e.clientX; scrub(e.clientX, true); }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            if (tapAt.current !== null && Math.abs(e.clientX - tapAt.current) < 4) return;
            tapAt.current = null;
            scrub(e.clientX, false);
          }}
        >
          {Array.from({ length: p.beats + 1 }, (_, i) => <span key={i} className="r2p-beat" style={{ left: `${String((i / p.beats) * 100)}%` }}>{i}</span>)}
          {p.landmarks.map(([f]) => <span key={f} className="r2p-mark" style={{ left: `${String(f * 100)}%` }} />)}
          {timeline.map((f) => <span key={f.keyframe.t} className={`r2p-frame is-${f.source}`} style={{ left: `${String(f.keyframe.t * 100)}%` }} />)}
          <div ref={headRef} className="r2p-head" style={{ left: `${String(t * 100)}%` }} />
        </div>
      </div>

      <div className="r2p-transport">
        <button aria-label="Back a tenth" onClick={() => { p.stepBy(-1); }}>◂</button>
        <button className="r2p-play" onClick={p.togglePlay}>{playing ? "Pause" : "Play"}</button>
        <button aria-label="Forward a tenth" onClick={() => { p.stepBy(1); }}>▸</button>
        <span ref={readRef} className="r2p-read">{(t * p.beats).toFixed(2)}</span>
        <button className={`r2p-keep${unkept > 0 ? " has-edits" : ""}`} disabled={frozen} onClick={p.setKeyframe}>{frozen ? "Accepted" : "Set keyframe"}</button>
      </div>

      <nav className="r2p-nav">
        <button className="r2p-couple" aria-expanded={sheet === "couple"} onClick={() => { open("couple"); }}>
          <b>{nameOf(p.beau)} and {nameOf(p.belle)}</b>
          <small className={p.only ? "is-only" : ""}>{p.figure.label}, {frozen ? "accepted" : p.only ? "this couple" : "every couple"}</small>
        </button>
        <button aria-expanded={sheet === "solve"} onClick={() => { open("solve"); }}>Solve</button>
        <button aria-expanded={sheet === "view"} onClick={() => { open("view"); }}>View</button>
        {p.unsent !== null && <button className={p.unsent > 0 ? "has-unsent" : ""} onClick={p.send}>{p.unsent > 0 ? `Send ${String(p.unsent)}` : "Send"}</button>}
      </nav>
      {p.persistent === false && <p className="r2p-warn">This browser isn&apos;t keeping your keyframes. Send or save them before you close it.</p>}
    </div>
  );
}
