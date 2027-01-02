/** 🧪 **The lessons** (Ryan, 2027-01-01, exploratory): who's who, each new move gone through once, and then danced to music at speed, in a full square all along. The order's in `course.ts`, and the dancing in `speed.ts`. */
import { useEffect, useEffectEvent, useMemo, useRef, useState, type PointerEvent } from "react";
import { DANCERS, SQUARED_SET } from "square-one";
import { called, saying } from "../dance/called";
import { pairIn, starsOf } from "../dance/dancing";
import { MusicSheet, Notes } from "../dance/MusicSheet";
import { theQuickFloor } from "../dance/quick-floor";
import { allStanding } from "../dance/square-set";
import type { FloorBand } from "../dance/use-band";
import { useMedia } from "../dance/use-media";
import type { Card } from "../townage-dance/card";
import { blocksOf, floorWay, trodFrom, type Block } from "./build";
import { cornerOf, finishedOne, LESSONS, loadReached, nextLesson, partnerOf, saveReached, whoWith } from "./course";
import { isOnFloor } from "./cue";
import { NO_STRAY } from "./did";
import { castFor, HALL, MIDDLE, NO_LENS, onTheFloor, startOnFloor, traceOf, traceOn, type Lens, type Showing, type Trace } from "./glass";
import { Hall, Him, Own, Shape } from "./Hall";
import { danceBeat, ME, myBeat, strayIn, type Role, type Round } from "./lesson";
import type { Mine } from "./mine";
import { again, asksWhatNext, beatIn, doIt, drawnNow, heldStill, nameOf, saysIn, tick, walking, wantNow, type Thumb } from "./practice";
import { calledNow, fromTheTop, hintAt, newSpeed, onSpeed, wentWell, type Speed } from "./speed";
import type { Point, Side } from "./thumbs";
import { useGlass } from "./use-glass";
import { inShort, sideFor, type Want } from "./wants";

interface Shared { readonly role: Role; readonly onSwitch: () => void; readonly leaveTo?: string; readonly onLeave?: () => void }
type Hands = { readonly want: Want | null; readonly drawn: Round["steps"][number]["drawn"]; readonly down: readonly Side[]; readonly show?: boolean };
function TwoHands({ want, drawn, down, show = false }: Hands) {
  const onFloor = isOnFloor(drawn);
  const side = want === null || onFloor ? null : drawn?.side ?? sideFor(want);
  return (
    <>
      {(["left", "right"] as const).map((s) => <div key={s} className={`learn-hand${down.includes(s) && !onFloor ? " is-down" : ""}${side === s && want?.act !== "wait" ? " is-asked" : ""}${want?.act === "wait" ? " is-still" : ""}`}>
        {side === s && want !== null && (drawn === undefined ? <Shape want={want} side={s} show={show && down.length === 0} /> : <Own drawn={drawn} side={s} />)}<span>{s === "left" ? "Left hand" : "Right hand"}</span></div>)}
      {want?.act === "wait" && <p className="learn-wait">Wait</p>}
    </>
  );
}
const GLASS = "Your hands: the left half of this is your left hand, and the right half your right";
const useHall = () => (useMedia("(prefers-color-scheme: dark)") ? HALL.dark : HALL.light);

/** With a ring to show them, and then without. */
const ASKS = [{ of: "partner", shown: true }, { of: "corner", shown: true }, { of: "partner", shown: false }, { of: "corner", shown: false }] as const;
function WhosWho({ role, onDone, onSwitch, leaveTo, onLeave }: Shared & { readonly onDone: () => void }) {
  const cast = useMemo(() => castFor(role), [role]);
  const hall = useHall();
  const lens = useRef<Lens>(NO_LENS);
  const [onLens] = useState(() => (l: Lens): void => { lens.current = l; });
  const [k, setK] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const ask = ASKS[k];
  const who = DANCERS.indexOf(ask?.of === "corner" ? cornerOf(ME[role]) : partnerOf(ME[role]));
  const ringed = ask !== undefined && (ask.shown || wrong !== null) ? who : null;
  const ring = useRef(ringed);
  useEffect(() => { ring.current = ringed; }, [ringed]);
  const [showing] = useState(() => (): Showing => ({ across: [ME[role], partnerOf(ME[role]), cornerOf(ME[role])].flatMap((d) => allStanding(cast.set, SQUARED_SET)[DANCERS.indexOf(d)] ?? []), at: SQUARED_SET, going: null, coming: false, still: false, stray: NO_STRAY, marks: { to: ring.current === null ? null : allStanding(cast.set, SQUARED_SET)[ring.current] ?? null, face: null, path: [] } }));
  const side = (role === "boy") === (ask?.of === "partner") ? "right" : "left";
  const says = wrong ?? (ask === undefined ? "That’s everybody you need. They’re who most of the calls are about."
    : k === 0 ? `Everybody has a partner and a corner. The gold ring’s round your partner, beside you on your ${side}. Tap them.`
      : k === 1 ? `And this is your corner, round the other side of you, on your ${side}. Tap them.` : k === 2 ? "Now without the ring. Who’s your partner?" : "And who’s your corner?");
  const tap = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const on = lens.current.whoAt(e.clientX - box.left, e.clientY - box.top);
    if (ask === undefined || on === null || on === cast.me) return;
    if (on === who) { setWrong(null); setK(k + 1); } else setWrong(`Not that one. Your ${ask.of}’s on your ${side}, in the gold ring.`);
  };
  return (
    <div className="r2p squares learn">
      <header><Him /><div className="learn-says"><p role="status">{says}</p></div></header>
      <nav aria-label="Lesson">
        <button onClick={onSwitch}>Switch part</button><button onClick={onDone}>Skip</button>
        {onLeave !== undefined && <button aria-label={leaveTo} onClick={onLeave}>✕</button>}
      </nav>
      <div className="learn-floor is-touched" style={{ background: hall.wall }} onPointerDown={tap}><Hall hall={hall} cast={cast} eight placedAlready showing={showing} onLens={onLens} /></div>
      <div className="learn-after">{ask === undefined ? <button className="is-main" onClick={onDone}>Next: {nameOf("allemande-left")}</button> : <p>Tap a dancer</p>}</div>
    </div>
  );
}

/** Each of a lesson's new moves, with no music: nothing goes till their thumb does. */
function GoThrough({ n, role, mine, onDone, onPick, onSwitch, leaveTo, onLeave }: Shared & { readonly n: number; readonly mine: Mine; readonly onDone: () => void; readonly onPick: (n: number) => void }) {
  const cast = useMemo(() => castFor(role), [role]);
  const hall = useHall();
  const list = LESSONS[n]?.teach ?? [];
  const [k, setK] = useState(0);
  const begin = (i: number) => { const t = list[i]; if (t === undefined) throw new RangeError("course: an empty lesson"); return walking(t, role, mine[role][t.id]); };
  const [p, setP] = useState(() => begin(0));
  const nowRef = useRef(p);
  const page = useRef<HTMLDivElement>(null);
  const lens = useRef<Lens>(NO_LENS);
  const [onLens] = useState(() => (l: Lens): void => { lens.current = l; });
  const thumbRef = useRef<(Omit<Thumb, "points"> & { readonly points: Point[] }) | null>(null);
  const trace = useRef<Trace | null>(null);
  const pointer = useRef<number | null>(null);
  const presses = useRef(0);
  const trail = useRef<SVGPolylineElement>(null);
  const [down, setDown] = useState<readonly Side[]>([]);
  useEffect(() => { for (const two of starsOf(cast.set, p.danced)) theQuickFloor.ask(two.pair); }, [cast, p.danced]);
  const blocks = useMemo(() => { const plan = called(cast.set, p.at, p.danced); return blocksOf(p.steps, (beat) => plan.spot(cast.me, beat)); }, [cast, p.at, p.danced, p.steps]);
  const blocksRef = useRef(blocks);
  useEffect(() => { blocksRef.current = blocks; }, [blocks]);
  const change = (next: typeof p) => {
    const was = nowRef.current;
    nowRef.current = next;
    if (next.steps !== was.steps || next.phase !== was.phase || next.k !== was.k || next.sure !== was.sure || next.fix !== was.fix || next.tries !== was.tries || asksWhatNext(next) !== asksWhatNext(was)) setP(next);
  };
  const each = useEffectEvent((frame: number, settled: boolean) => {
    const thumb = thumbRef.current;
    const { steps, k: piece, used } = nowRef.current;
    const from = isOnFloor(steps[piece]?.drawn) ? blocksRef.current[piece]?.path[0] : undefined;
    change(tick(nowRef.current, thumb === null || thumb.id === used || from === undefined ? thumb : { ...thumb, floor: trodFrom(from, trace.current?.trod ?? []) }, settled, frame));
  });
  const eachRef = useRef((_frame: number, _settled: boolean) => { /* Until it's there. */ });
  useEffect(() => { eachRef.current = (frame, settled) => { each(frame, settled); }; }, []);
  const [showing] = useState(() => (frame: number, settled: boolean): Showing => {
    eachRef.current(frame, settled);
    const s = nowRef.current;
    const beat = beatIn(s);
    const its = s.phase === "go" || s.phase === "places" ? s.steps[s.k]?.drawn : undefined;
    const [block, floors] = [blocksRef.current[s.k], isOnFloor(its)];
    const path = block === undefined ? [] : floors ? floorWay(block) : its?.kind === "path" && s.phase === "go" ? block.path : [];
    // Who it's with, till they set off.
    const two = beat === null && s.phase !== "done" ? whoWith(s.danced, ME[role]) : null;
    return { at: s.phase === "done" ? s.danced.after : s.at, going: beat === null ? null : { danced: s.danced, beat }, coming: false, still: heldStill(s), stray: s.stray, ...(floors && block !== undefined ? { across: block.path } : {}), marks: { to: two === null ? null : allStanding(cast.set, s.at)[DANCERS.indexOf(two.other)] ?? null, face: null, path, round: its?.kind === "round" } };
  });
  const point = (e: PointerEvent<HTMLDivElement>): Point => ({ x: e.clientX, y: e.clientY, beat: e.timeStamp / 1000 });
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest("button, select") !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const side: Side = e.clientX < box.left + box.width / 2 ? "left" : "right";
    pointer.current = e.pointerId;
    trace.current = traceOf(page.current, e, e.timeStamp / 1000, lens.current, startOnFloor(blocksRef.current[nowRef.current.k]) ?? MIDDLE);
    thumbRef.current = { id: ++presses.current, side, points: [point(e)], up: null };
    setDown([side]);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const thumb = thumbRef.current;
    if (thumb === null || pointer.current !== e.pointerId) return;
    thumb.points.push(point(e));
    if (trace.current !== null) traceOn(page.current, trace.current, e, e.timeStamp / 1000, lens.current);
    trail.current?.setAttribute("points", thumb.points.slice(-120).map((q) => `${String(q.x)},${String(q.y)}`).join(" "));
  };
  const lift = (e: PointerEvent<HTMLDivElement>) => {
    if (thumbRef.current === null || pointer.current !== e.pointerId) return;
    pointer.current = null;
    thumbRef.current = { ...thumbRef.current, up: e.timeStamp / 1000 };
    trail.current?.setAttribute("points", "");
    setDown([]);
  };
  const touch = { onPointerDown: press, onPointerMove: move, onPointerUp: lift, onPointerCancel: lift };
  const want = wantNow(p);
  const drawn = drawnNow(p);
  const next = list[k + 1];
  return (
    <div className="r2p squares learn" ref={page}>
      <header><Him /><div className="learn-says"><p role="status">{saysIn(p)}</p></div></header>
      <nav aria-label="Lesson">
        <button onClick={onSwitch}>Switch part</button><button onClick={onDone}>Music</button>
        {onLeave !== undefined && <button aria-label={leaveTo} onClick={onLeave}>✕</button>}
      </nav>
      <div className={`learn-floor is-touched${isOnFloor(drawn) ? " is-asked" : ""}`} style={{ background: hall.wall }} {...touch}>
        <Hall hall={hall} cast={cast} eight placedAlready slow showing={showing} onLens={onLens} />
        <div className="learn-call" aria-live="polite">
          <select aria-label="Which lesson" value={n} onChange={(e) => { onPick(Number(e.target.value)); }}>{LESSONS.map((l, i) => <option key={l.name} value={i}>{`${String(i + 1)}. ${l.name}`}</option>)}</select>
          <strong className="learn-this">{nameOf(p.id)}{p.which === undefined ? "" : `, ${p.which}`}</strong>
          {want !== null && <p className="learn-do">{doIt(want, drawn)}</p>}
          {p.steps.length > 1 && <ol aria-label="The pieces of it">{p.steps.map((q, i) => (i < p.k - 1 || i > p.k + 2) ? null : <li key={i} className={p.phase === "done" || i < p.k ? "is-done" : i === p.k && p.phase === "go" ? "is-on" : undefined}>{inShort(q.want)}</li>)}</ol>}
        </div>
      </div>
      <div className="learn-glass" role="application" aria-label={GLASS} {...touch} onContextMenu={(e) => { e.preventDefault(); }}><TwoHands want={want} drawn={drawn} down={down} show /></div>
      <svg className="learn-trail is-all" aria-hidden="true"><polyline ref={trail} points="" /></svg>
      {asksWhatNext(p) && down.length === 0 && <div className="learn-next">
        {next !== undefined ? <button className="is-main" onClick={() => { setK(k + 1); change(begin(k + 1)); }}>Next: {nameOf(next.id)}{next.which === undefined ? "" : `, ${next.which}`}</button> : <button className="is-main" onClick={onDone}>Dance it to music</button>}
        <button onClick={() => { change(again(nowRef.current)); }}>Try it again</button>
      </div>}
    </div>
  );
}

/** The music doesn't stop, and nor do they. */
function AtSpeed({ n, role, mine, band, card, onCard, onOver, onSlow, onNext, onSwitch, leaveTo, onLeave }: Shared & { readonly n: number; readonly mine: Mine; readonly band: FloorBand; readonly card: Card; readonly onCard: (c: Card) => void; readonly onOver: (s: Speed) => void; readonly onSlow: () => void; /** Null after the last of them. */ readonly onNext: (() => void) | null }) {
  const begin = (known = card.known[role]) => newSpeed(role, n, Math.floor(Math.random() * 2 ** 32), known, mine);
  const [speed, setSpeed] = useState(() => begin());
  const speedRef = useRef(speed);
  const page = useRef<HTMLDivElement>(null);
  /** For the calls they do by drawing on the floor: this one's pieces, and the next one's. */
  const blocksRef = useRef(new Map<Round["danced"], readonly Block[]>());
  const cast = useMemo(() => castFor(role), [role]);
  const hall = useHall();
  const [shown, setShown] = useState<{ readonly half: number; readonly want: Want | null }>({ half: 0, want: null });
  const [choosing, setChoosing] = useState(false);
  /** The one a path on the floor would be for, and its piece. */
  const floorNow = (now: number): Block | null => {
    const { round, next } = speedRef.current;
    const here = round === null ? null : onTheFloor(round, blocksRef.current.get(round.danced) ?? [], now);
    return here ?? (next === null || round?.steps.some((p) => p.judged.done === null) === true ? null : onTheFloor(next, blocksRef.current.get(next.danced) ?? [], now));
  };
  const { glassRef, onLens, down, trail, touch } = useGlass(band, page, (beat) => startOnFloor(floorNow(beat)));
  // Star Thrus and the like are with anybody, and their arms take a moment to work out.
  useEffect(() => { for (let b = 0; b < DANCERS.length; b += 2) for (let g = 1; g < DANCERS.length; g += 2) theQuickFloor.ask(pairIn(cast.set, b, g).pair); }, [cast]);
  const change = (next: Speed) => {
    const was = speedRef.current;
    if (next === was) return;
    speedRef.current = next;
    setSpeed(next);
    const coming = [{ r: next.round, at: next.at }, { r: next.next, at: next.round?.danced.after ?? next.at }];
    if (next.round?.danced !== was.round?.danced || next.next?.danced !== was.next?.danced) blocksRef.current = new Map(coming.flatMap(({ r, at }) => {
      if (r === null) return [];
      for (const two of starsOf(cast.set, r.danced)) theQuickFloor.ask(two.pair);
      if (!r.steps.some((p) => isOnFloor(p.drawn))) return [];
      const plan = called(cast.set, at, r.danced);
      return [[r.danced, blocksOf(r.steps, (beat) => plan.spot(cast.me, beat))] as const];
    }));
    if (next.known !== was.known) onCard({ ...card, known: { ...card.known, [role]: next.known }, stars: card.stars + Math.max(0, next.stars - was.stars) });
    if (next.phase === "over" && next.round === null && was.round !== null) onOver(next);
  };
  const each = useEffectEvent(() => {
    const now = band.beat();
    const glass = glassRef.current;
    glass.beat = now;
    if (now === null) return;
    glass.done = glass.done.filter((s) => (s.up ?? now) > now - 6);
    const from = floorNow(now)?.path[0];
    const strokes = [...glass.done, ...glass.strokes.values()];
    change(onSpeed(speedRef.current, now, from === undefined ? strokes : strokes.map((s) => ({ ...s, floor: trodFrom(from, s.trace.trod) })), choosing));
    const want = hintAt(speedRef.current, now)?.want ?? null;
    const half = Math.floor(now * 2);
    setShown((was) => (was.half === half && was.want === want ? was : { half, want }));
  });
  const eachRef = useRef(() => { /* Until it's there. */ });
  useEffect(() => { eachRef.current = () => { each(); }; }, []);
  const reached = useRef({ start: -1, beat: 0, own: 0 });
  const [showing] = useState(() => (frame: number): Showing => {
    eachRef.current();
    const { at, round } = speedRef.current;
    const now = glassRef.current.beat;
    const hint = now === null ? null : hintAt(speedRef.current, now);
    const block = now === null ? null : floorNow(now);
    const path = hint !== null && block?.want === hint.want ? floorWay(block) : [];
    // While it's new, a ring where whoever it's with is going to be.
    const two = hint !== null && now !== null && now < hint.round.start + 0.5 ? whoWith(hint.round.danced, ME[role]) : null;
    const from = hint?.round === round ? at : round?.danced.after ?? at;
    const rest = { at, coming: false, still: false, stray: NO_STRAY, marks: { to: two === null ? null : allStanding(cast.set, from)[DANCERS.indexOf(two.other)] ?? null, face: null, path, round: path.length > 0 && block?.stops.length === 0 } };
    if (round === null || now === null || now <= round.start) { reached.current.start = -1; return { ...rest, going: null }; }
    if (reached.current.start !== round.start) reached.current = { start: round.start, beat: 0, own: 0 };
    reached.current.beat = Math.min(danceBeat(round, now), reached.current.beat + frame * 6);
    reached.current.own = Math.max(reached.current.own, Math.min(myBeat(round, now), reached.current.own + frame * 6));
    const stray = strayIn(round);
    return { ...rest, still: stray !== NO_STRAY, stray, own: reached.current.own, going: { danced: round.danced, beat: reached.current.beat } };
  });
  const now = shown.half / 2;
  const { round, next, last, known, stars, danced } = speed;
  const over = speed.phase === "over" && round === null;
  const call = over ? null : calledNow(speed, now);
  const said = call === null ? 0 : Math.floor(now - (call.start - call.words.length)) + 1;
  const on = call === null ? -1 : call.steps.findIndex(({ to }) => now < call.start + to);
  const good = wentWell(speed);
  const says = over ? `${String(stars)} of ${String(danced)} on the beat. ${good ? "That’s dancing!" : "Another go, and they’ll come quicker."}`
    : !band.playing ? "The music’s stopped. Tap below when you’re ready." : speed.squaredUp ? "That got away from us. Back to your place, and we’ll take it from there."
      : last?.says ?? "Here we go. The next call comes up while you’re still dancing this one, so keep moving.";
  const drawn = [round, next].flatMap((r) => r?.steps ?? []).find((p) => p.want === shown.want)?.drawn;
  const once = () => { const fresh = begin(speedRef.current.known); speedRef.current = fresh; setSpeed(fresh); };
  return (
    <div className="r2p squares learn" ref={page}>
      <header><Him talk={!over && call !== null && said > 0 && now < call.start} /><div className="learn-says"><p role="status">{!over && last?.how === "star" && !speed.squaredUp && band.playing ? "★ " : ""}{says}</p></div></header>
      <nav aria-label="Lesson">
        <button onClick={onSwitch}>Switch part</button><button onClick={onSlow}>No music</button>
        <button className="music-button" aria-label="Music" aria-haspopup="dialog" onClick={() => { setChoosing(true); }}><Notes /></button>
        <b aria-label={`${String(stars)} stars`}>★{stars}</b>
        {onLeave !== undefined && <button aria-label={leaveTo} onClick={onLeave}>✕</button>}
      </nav>
      <div className={`learn-floor is-touched${isOnFloor(drawn) ? " is-asked" : ""}`} style={{ background: hall.wall }} {...touch}>
        <Hall hall={hall} cast={cast} eight placedAlready showing={showing} onLens={onLens} />
        <div className="learn-call" aria-live="polite">
          {call !== null && <strong className="learn-fast">{call.words.map((w, i) => <span key={i} className={i < said ? "is-said" : undefined}>{w} </span>)}</strong>}
          {call !== null && (known[call.danced.call.call] ?? 0) < 3 && <ol aria-label={`How to dance ${saying(call.danced.call)}`}>{call.steps.map((p, i) => i < Math.min(Math.max(0, on), call.steps.length - 2) || i > Math.max(0, on) + 1 ? null : <li key={i} className={p.judged.done !== null ? "is-done" : i === on && now >= call.start - 1 ? "is-on" : undefined}>{inShort(p.want)}</li>)}</ol>}
          {call !== null && call === round && next !== null && <p className="learn-then">Then {saying(next.danced.call)}</p>}
        </div>
      </div>
      <div className="learn-glass" role="application" aria-label={GLASS} {...touch} onContextMenu={(e) => { e.preventDefault(); }}>
        <TwoHands want={shown.want} drawn={drawn} down={down} />
        {!band.playing && !over && <button className="learn-again" onClick={() => { band.play(band.tune); change(fromTheTop(speedRef.current)); }}>Start the music</button>}
      </div>
      <svg className="learn-trail is-all" aria-hidden="true"><polyline ref={trail} points="" /></svg>
      {over && down.length === 0 && <div className="learn-next">
        <button className={good ? undefined : "is-main"} onClick={once}>Dance it again</button>
        {onNext !== null && <button className={good ? "is-main" : undefined} onClick={onNext}>Next: {LESSONS[n + 1]?.name}</button>}
      </div>}
      {choosing && <MusicSheet band={band} onClose={() => { setChoosing(false); }} onFindKey={() => { window.open("#key", "_blank", "noreferrer"); }} />}
    </div>
  );
}

export function Course({ role, band, mine, card, onCard, onSwitch, leaveTo, onLeave }: Shared & { readonly band: FloorBand; readonly mine: Mine; readonly card: Card; readonly onCard: (c: Card) => void }) {
  const [reached, setReached] = useState(loadReached);
  const [n, setN] = useState(() => nextLesson(reached, role));
  const [step, setStep] = useState<"who" | "through" | "music">(n === 0 ? "who" : "through");
  const open = (to: number) => { band.stop(); setN(to); setStep(to === 0 ? "who" : "through"); };
  const shared = { role, onSwitch: () => { band.stop(); onSwitch(); }, ...(leaveTo === undefined ? {} : { leaveTo }), ...(onLeave === undefined ? {} : { onLeave: () => { band.stop(); onLeave(); } }) };
  if (step === "who") return <WhosWho {...shared} onDone={() => { setStep("through"); }} />;
  if (step === "through") return <GoThrough key={n} {...shared} n={n} mine={mine} onPick={open} onDone={() => { band.play(band.tune); setStep("music"); }} />;
  return <AtSpeed key={n} {...shared} n={n} mine={mine} band={band} card={card} onCard={onCard} onSlow={() => { band.stop(); setStep("through"); }} onNext={n + 1 < LESSONS.length ? () => { open(n + 1); } : null}
    onOver={(s) => { if (!wentWell(s)) return; const r = finishedOne(reached, role, n); setReached(r); saveReached(r); }} />;
}
