/**
 * 🧪 **`#learn`: dance it yourself** (Ryan, 2026-12-30, exploratory): a try-out of thumbs for hands, before any of it goes into townage. NPC Ryan calls, three others dance with
 * the player, and what's asked of the thumbs comes from `lesson.ts`. The floor's seen from behind the player's own dancer, so their left is always on the left.
 */
import { useEffect, useEffectEvent, useMemo, useRef, useState, type PointerEvent } from "react";
import type { SquareCallId } from "square-one";
import { called, callName, saying } from "../dance/called";
import { pairIn, starsOf } from "../dance/dancing";
import { MusicSheet, Notes } from "../dance/MusicSheet";
import { theQuickFloor } from "../dance/quick-floor";
import { useBand } from "../dance/use-band";
import { useMedia } from "../dance/use-media";
import { AskRyan } from "../guide/AskRyan";
import { howMany, leftForHim, mayAsk } from "../guide/ask";
import { aimOf, danceBeat, BEGIN_WITH, hintNow, myBeat, newLesson, onBeat, otherOf, saidOf, staying, stepsShown, strayIn, switched, type Lesson, type Role } from "./lesson";
import { taughtAs, CLASS_LIST } from "./class-list";
import { dayOf, moveName } from "../lessons/classes";
import { cover, loadCard, nextToCover, saveCard, withMusic, type Card } from "../townage-dance/card";
import { DanceCard } from "../townage-dance/DanceCard";
import { acrossOf, backToPicking, blocksOf, build, building, choose, drawOwn, looksTheSame, marksIn, floorWay, pathFor, piecesOf, trodFrom, putAt, saysBuilding, type Block, type Build, type Finger } from "./build";
import { before, backupDue, hasAll, isBuilt, loadMine, loadSafe, saveMine, saveSafe, withMove, type Mine, type Safe } from "./mine";
import { Course } from "./Lessons";
import { LESSONS, loadReached, nextLesson } from "./course";
import { blockOf, doDrawn, isOnFloor } from "./cue";
import { NO_STRAY } from "./did";
import { castFor, HALL, MIDDLE, NO_LENS, onTheFloor, ours, startOnFloor, traceOf, traceOn, type Lens, type Showing, type Trace } from "./glass";
import { Hall, Him, OnFloor, Own, Shape } from "./Hall";
import { KeepSafe, SafeLine } from "./KeepSafe";
import { again, asksWhatNext, beatIn, bothWays, doIt, drawnNow, goesOf, heldStill, nameOf, nameOfGo, sameGo, practiceList, practicing, saysIn, tick, wantNow, type Go, type Thumb } from "./practice";
import type { Point, Side } from "./thumbs";
import { useGlass } from "./use-glass";
import { inShort, sideFor, type Want } from "./wants";
import "../dance/review2-phone.css";
import "../dance/squares.css";
import "./learn.css";

export function LearnScene({ from, part, leaveTo = "Back to town", onLeave }: { /** The part they've said already that they're dancing. */ readonly part?: Role; /** One move to go through, and on from there in the order they're taught. */ readonly from?: SquareCallId; readonly leaveTo?: string; /** Back to where they came from, with the move they'd got to and the part they were dancing. */ readonly onLeave?: (at: SquareCallId, role?: Role) => void }) {
  const band = useBand(false);
  const [card, setCard] = useState(loadCard);
  const [role, setRole] = useState<Role | null>(null);
  /** The move that practice opens at. */
  const [first, setFirst] = useState<SquareCallId>(from ?? BEGIN_WITH[0]);
  const [picking, setPicking] = useState(false);
  /** Going through the lessons, or building moves one at a time. */
  const [lessons, setLessons] = useState(from === undefined);
  const [music, setMusic] = useState(false);
  /** What they've been through without it. */
  const [walked, setWalked] = useState<readonly SquareCallId[]>([]);
  const keep = (c: Card) => { setCard(c); saveCard(c); };
  const [mine, setMine] = useState(loadMine);
  const [safe, setSafe] = useState(loadSafe);
  const [keeping, setKeeping] = useState(false);
  const built = { mine, onMine: (m: Mine) => { setMine(m); saveMine(m); }, safe, onSafe: (s: Safe) => { setSafe(s); saveSafe(s); } };
  const leave = onLeave === undefined ? {} : { leaveTo, onLeave: (at: SquareCallId = first) => { onLeave(at, role ?? part); } };
  if (role !== null && lessons) return <Course key={role} role={role} band={band} mine={mine} card={card} onCard={keep} onSwitch={() => { setRole(otherOf(role)); }} {...(onLeave === undefined ? {} : { leaveTo, onLeave: () => { onLeave(first, role); } })} />;
  if (role !== null && music) return <Dancing mine={mine} band={band} first={role} full={walked.includes(first) && taughtAs(first)?.people === 8} card={card} walked={walked} onCard={keep} onSlow={(r) => { band.stop(); setRole(r); setMusic(false); }} {...(onLeave === undefined ? {} : { leaveTo, onLeave: (r: Role) => { onLeave(first, r); } })} />;
  if (role !== null) return <Practicing key={role} {...built} role={role} card={card} onCard={keep} onWalked={(id) => { keep(cover(card, id, dayOf(new Date()), role)); setWalked((w) => (w.includes(id) ? w : [...w, id])); }} first={first} through={from !== undefined} onSwitch={(id) => { setFirst(id); setRole(otherOf(role)); }} onMusic={(id) => { setFirst(id); band.play(band.tune); setMusic(true); }} {...leave} />;
  const go = (r: Role) => { setRole(r); };
  const names = practiceList(card.wants).map(nameOf);
  const parts: readonly Role[] = part === undefined ? ["boy", "girl"] : [part];
  const builtBy = from === undefined ? [] : parts.filter((r) => isBuilt(mine, r, from));
  if (from !== undefined) return (
    <main className="r2p squares learn-hello">
      <Him />
      <h1>{moveName(from)}</h1>
      <p>{taughtAs(from)?.line}</p>
      <p>{builtBy.length === parts.length ? "You’ve built this one, so we’ll go straight to dancing it." : builtBy.length === 1 ? `You’ve built the ${builtBy.join("")}’s part, so we’ll go straight to dancing that one.` : "We’ll build it first. You put your dancer where they go, then choose what your thumbs do for it."} There’s no music, and nobody hurries you.</p>
      <div className="learn-parts">{parts.map((r) => <button key={r} onClick={() => { go(r); }}>Dance the {r}’s part</button>)}</div>
      {onLeave !== undefined && <button onClick={() => { onLeave(from, part); }}>{leaveTo}</button>}
    </main>
  );
  if (lessons) {
    const reached = loadReached();
    const at = (r: Role) => `${LESSONS[nextLesson(reached, r)]?.name ?? ""}, lesson ${String(nextLesson(reached, r) + 1)} of ${String(LESSONS.length)}`;
    return (
      <main className="r2p squares learn-hello">
        <Him />
        <h1>Let’s dance</h1>
        <p>One or two calls at a time. I’ll show you each one, and then we’ll dance it to music with a full square, at speed.</p>
        <div className="learn-parts">{parts.map((r) => <button key={r} onClick={() => { go(r); }}>Dance the {r}’s part</button>)}</div>
        {(reached.boy > 0 || reached.girl > 0) && <p>{parts.map((r) => <small key={r}>{r === "boy" ? "Boy" : "Girl"}’s part: {at(r)}<br /></small>)}</p>}
        <button onClick={() => { setLessons(false); }}>Build a move, with no music</button>
        {onLeave !== undefined && <button onClick={() => { onLeave(first); }}>{leaveTo}</button>}
      </main>
    );
  }
  return (
    <main className="r2p squares learn-hello">
      <Him />
      <h1>What would you like to learn?</h1>
      <p>{names.length > 6 ? `${names.slice(0, 5).join(", ")} and ${String(names.length - 5)} more.` : `${names.join(", ")}.`}</p>
      <button onClick={() => { setPicking(true); }}>Change my dance card</button>
      <p>We’ll build each move first. You put your dancer where they go, then choose what your thumbs do for it. There’s no music, and nobody hurries you.</p>
      <div className="learn-parts"><button onClick={() => { go("boy"); }}>Dance the boy’s part</button><button onClick={() => { go("girl"); }}>Dance the girl’s part</button></div>
      <button onClick={() => { setLessons(true); }}>Go to the lessons</button>
      <button onClick={() => { setKeeping(true); }}>Save or load a backup</button>
      {onLeave !== undefined && <button onClick={() => { onLeave(first); }}>{leaveTo}</button>}
      {picking && <CardSheet card={card} onCard={keep} onClose={() => { setPicking(false); }} />}
      {keeping && <KeepSafe mine={mine} safe={safe} onSafe={built.onSafe} onClose={() => { setKeeping(false); }} />}
    </main>
  );
}
function CardSheet({ card, role, onCard, onClose }: { readonly card: Card; readonly role?: Role; readonly onCard: (c: Card) => void; readonly onClose: () => void }) {
  return (
    <div className="learn-card" role="dialog" aria-modal="true" aria-label="Your dance card">
      <header><h2>Your dance card</h2><button onClick={onClose}>Done</button></header>
      <div><DanceCard card={card} {...(role === undefined ? {} : { role })} onChange={onCard} /></div>
    </div>
  );
}
function Dancing({ mine, band, first, full, card, walked, onCard, onSlow, leaveTo, onLeave }: { readonly mine: Mine; readonly band: ReturnType<typeof useBand>; readonly first: Role; /** The move they've come from takes a full square, and they've been through it. */ readonly full: boolean; readonly card: Card; readonly walked: readonly SquareCallId[]; /** Without the music, in the part they're dancing. */ readonly onSlow: (role: Role) => void; readonly onCard: (c: Card) => void; readonly leaveTo?: string; /** In the part they were dancing. */ readonly onLeave?: (role: Role) => void }) {
  const [lesson, setLesson] = useState(() => newLesson(first, withMusic(card, first, walked), card.known, mine, full));
  const lessonRef = useRef(lesson);
  const page = useRef<HTMLDivElement>(null);
  const blocksRef = useRef<readonly Block[]>([]);
  const { glassRef, onLens, down, trail, touch, letGo } = useGlass(band, page, (beat) => startOnFloor(onTheFloor(lessonRef.current.round, blocksRef.current, beat)));
  const [shown, setShown] = useState<{ half: number; want: Want | null }>({ half: 0, want: null });
  const [asking, setAsking] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [sure, setSure] = useState(false);
  /** He can answer the question they left for him another day. */
  const [ready, setReady] = useState(false);
  const cast = useMemo(() => castFor(lesson.role), [lesson.role]);
  const dark = useMedia("(prefers-color-scheme: dark)");
  const hall = dark ? HALL.dark : HALL.light;
  const hold = asking || choosing || sure || lesson.offer === "now";
  // Any boy of the four can have a Star Thru with any girl of them.
  useEffect(() => { for (const b of ours) for (const g of ours) if (b % 2 === 0 && g % 2 === 1) theQuickFloor.ask(pairIn(cast.set, b, g).pair); }, [cast]);
  useEffect(() => {
    if (leftForHim() === null || !mayAsk()) return;
    let gone = false;
    void howMany().then((r) => { if (!gone && r.why === null && (r.left ?? 0) > 0) setReady(true); });
    return () => { gone = true; };
  }, []);

  const change = (next: Lesson) => {
    const was = lessonRef.current;
    if (next === was) return;
    lessonRef.current = next;
    setLesson(next);
    const { round } = next;
    // A Star Thru's arms take a moment to work out, so it's asked for as soon as it's to be called.
    if (round !== null && round.danced !== was.round?.danced) { const plan = called(cast.set, next.at, round.danced); blocksRef.current = round.steps.some((s) => isOnFloor(s.drawn)) ? blocksOf(round.steps, (beat) => plan.spot(cast.me, beat)) : []; }
    if (round !== null && round !== was.round) for (const two of starsOf(cast.set, round.danced)) theQuickFloor.ask(two.pair);
    if (next.known !== was.known && next.role === was.role) onCard({ ...card, known: { ...card.known, [next.role]: next.known }, stars: card.stars + next.stars - was.stars });
  };
  const each = useEffectEvent(() => {
    const now = band.beat();
    const glass = glassRef.current;
    glass.beat = now;
    if (now === null) return;
    glass.done = glass.done.filter((s) => (s.up ?? now) > now - 6);
    const from = onTheFloor(lessonRef.current.round, blocksRef.current, now)?.path[0];
    const strokes = [...glass.done, ...glass.strokes.values()];
    change(onBeat(lessonRef.current, now, from === undefined ? strokes : strokes.map((s) => ({ ...s, floor: trodFrom(from, s.trace.trod) })), hold));
    const want = hintNow(lessonRef.current, now);
    const half = Math.floor(now * 2);
    setShown((was) => (was.half === half && was.want === want ? was : { half, want }));
  });
  const eachRef = useRef(() => { /* Until it's there. */ });
  useEffect(() => { eachRef.current = () => { each(); }; }, []);
  /** Where the call's got to. It can be behind where it should be for a moment, when they've just been waited for. */
  const reached = useRef({ start: -1, beat: 0, own: 0 });
  const [showing] = useState(() => (frame: number): Showing => {
    eachRef.current();
    const { at, round, coming } = lessonRef.current;
    const now = glassRef.current.beat;
    const block = now === null ? null : onTheFloor(round, blocksRef.current, now);
    const hinted = block !== null && now !== null && hintNow(lessonRef.current, now) === block.want;
    const rest = { at, coming: coming !== null, still: false, stray: NO_STRAY, ...(block === null ? {} : { across: block.path }), ...(hinted ? { marks: { to: null, face: null, path: floorWay(block), round: block.stops.length === 0 } } : {}) };
    if (round === null || now === null || now <= round.start) { reached.current.start = -1; return { ...rest, going: null }; }
    if (reached.current.start !== round.start) reached.current = { start: round.start, beat: 0, own: 0 };
    reached.current.beat = Math.min(danceBeat(round, now), reached.current.beat + frame * 6);
    reached.current.own = Math.max(reached.current.own, Math.min(myBeat(round, now), reached.current.own + frame * 6));
    const stray = strayIn(round);
    // If the view came round with them, turning the wrong way would look like nothing.
    return { ...rest, still: stray !== NO_STRAY, stray, own: reached.current.own, going: { danced: round.danced, beat: reached.current.beat } };
  });

  const { round, last, offer } = lesson;
  const now = shown.half / 2;
  const other = lesson.role === "boy" ? "girl" : "boy";
  const swap = () => { setSure(false); letGo(); change(switched(lessonRef.current)); };
  const soon = round !== null && now >= round.start - round.words.length - 4;
  const saidBy = round === null ? 0 : Math.floor(now - (round.start - round.words.length)) + 1;
  const on = round === null ? -1 : round.steps.findIndex(({ to }) => now < round.start + to);
  const says = sure ? `Want to dance the ${other}’s part? Everybody goes back to the start.` : offer === "now" ? `You’re getting good at this! Would you like to try the ${other}’s part?`
    : !band.playing ? "The music’s stopped. Tap below when you’re ready." : saidOf(lesson, now) ?? "Watch for the call, and go when I’ve finished saying it.";
  const drawn = round?.steps.find((p) => p.want === shown.want)?.drawn;
  const onFloor = isOnFloor(drawn);
  const side = onFloor ? null : drawn?.side ?? (shown.want === null ? null : sideFor(shown.want));
  return (
    <div className="r2p squares learn" ref={page}>
      <header>
        <Him talk={saidBy > 0 && round !== null && now < round.start} />
        <div className="learn-says"><p role="status">{last?.how === "star" && says === last.says ? "★ " : ""}{says}</p>
          {(sure || offer === "now") && <div><button className="is-main" onClick={swap}>Yes, switch</button><button onClick={() => { setSure(false); change(staying(lessonRef.current)); }}>Stay as I am</button></div>}
        </div>
      </header>
      <nav aria-label="NPC Ryan">
        <button onClick={() => { setAsking(true); setReady(false); }}>{ready ? "He can answer yours" : "Ask Ryan"}</button>
        <button disabled={sure || offer === "now"} onClick={() => { setSure(true); }}>Switch part</button>
        <button onClick={() => { onSlow(lesson.role); }}>No music</button>
        <button className="music-button" aria-label="Music" aria-haspopup="dialog" onClick={() => { setChoosing(true); }}><Notes /></button>
        <b aria-label={`${String(lesson.stars)} stars`}>★{lesson.stars}</b>
        {onLeave !== undefined && <button aria-label={leaveTo} onClick={() => { band.stop(); onLeave(lesson.role); }}>✕</button>}
      </nav>
      <div className={`learn-floor is-touched${onFloor ? " is-asked" : ""}`} style={{ background: hall.wall }} {...touch}>
        <Hall hall={hall} cast={cast} eight={lesson.eight} showing={showing} onLens={onLens} />
        <div className="learn-call" aria-live="polite">
          {round !== null && soon && <strong>{round.words.map((w, k) => <span key={k} className={k < saidBy ? "is-said" : undefined}>{w} </span>)}</strong>}
          {round !== null && soon && stepsShown(lesson) && <ol aria-label={`How to dance ${saying(round.danced.call)}`}>{round.steps.map((p, k) => k < Math.min(Math.max(0, on), round.steps.length - 2) || k > Math.max(0, on) + 1 ? null : <li key={k} className={p.judged.done !== null ? "is-done" : k === on && now >= round.start - 1 ? "is-on" : undefined}>{inShort(p.want)}</li>)}</ol>}
        </div>
      </div>
      <div className="learn-glass" role="application" aria-label="Your hands: the left half of this is your left hand, and the right half your right" {...touch} onContextMenu={(e) => { e.preventDefault(); }}>
        {(["left", "right"] as const).map((s) => <div key={s} className={`learn-hand${down.includes(s) && !onFloor ? " is-down" : ""}${side === s && shown.want?.act !== "wait" ? " is-asked" : ""}${shown.want?.act === "wait" ? " is-still" : ""}`}>
          {side === s && shown.want !== null && (drawn === undefined ? <Shape want={shown.want} side={s} /> : <Own drawn={drawn} side={s} />)}<span>{s === "left" ? "Left hand" : "Right hand"}</span></div>)}
        {shown.want?.act === "wait" && <p className="learn-wait">Wait</p>}
        {!band.playing && <button className="learn-again" onClick={() => { band.play(band.tune); change({ ...lessonRef.current, round: null }); }}>Start the music</button>}
      </div>
      <svg className="learn-trail is-all" aria-hidden="true"><polyline ref={trail} points="" /></svg>
      {choosing && <MusicSheet band={band} onClose={() => { setChoosing(false); }} onFindKey={() => { window.open("#key", "_blank", "noreferrer"); }} />}
      {asking && <AskRyan here={{ page: "learn", calls: round === null ? [] : [saying(round.danced.call)], set: [`the ${lesson.role}'s part`, `learning ${callName({ call: aimOf(lesson), who: "all" })}`] }} onClose={() => { setAsking(false); }} />}
    </div>
  );
}

/** No music. A move they haven't built is built first, and then it's one piece of it at a time, and it's the player's thumb that moves them. */
function Practicing({ first, through, role, card, mine, onMine, safe, onSafe, onCard, onWalked, onSwitch, onMusic, leaveTo, onLeave }: { readonly first: SquareCallId; /** All the moves in the order they're taught, and not only their dance card. */ readonly through: boolean; readonly role: Role; readonly card: Card; readonly mine: Mine; readonly onMine: (m: Mine) => void; readonly safe: Safe; readonly onSafe: (s: Safe) => void; readonly onCard: (c: Card) => void; readonly onWalked: (id: SquareCallId) => void; readonly onSwitch: (at: SquareCallId) => void; readonly onMusic: (at: SquareCallId) => void; readonly leaveTo?: string; readonly onLeave?: (at: SquareCallId) => void }) {
  const list = goesOf(through ? CLASS_LIST.map((m) => m.id) : practiceList(card.wants));
  const cast = useMemo(() => castFor(role), [role]);
  const begin = ({ id, sashayed }: Go): Build => building(id, role, (at, danced) => { const plan = called(cast.set, at, danced); return (beat) => plan.spot(cast.me, beat); }, sashayed);
  const danceIt = ({ id, sashayed }: Go, m: Mine = mine) => practicing(id, role, m[role][id], sashayed);
  /** What's on the page. How far they've got is only in the refs, or it'd all be drawn again every frame. */
  const [p, setP] = useState(() => danceIt({ id: first, sashayed: false }));
  const nowRef = useRef(p);
  /** Null once it's built, and then they dance it. */
  const [b, setB] = useState<Build | null>(() => (hasAll(mine, role, first, p.steps) ? null : begin(p)));
  const buildRef = useRef(b);
  const lens = useRef<Lens>(NO_LENS);
  const [onLens] = useState(() => (l: Lens): void => { lens.current = l; });
  const thumbRef = useRef<(Omit<Thumb, "points"> & { readonly points: Point[] }) | null>(null);
  /** What it's come to on the floor, for putting them somewhere. */
  const onFloor = useRef({ right: 0, ahead: 0, round: 0, centre: { x: 0, y: 0 } });
  const presses = useRef(0);
  const page = useRef<HTMLDivElement>(null);
  const trace = useRef<Trace | null>(null);
  const [down, setDown] = useState<Side | null>(null);
  const [sheet, setSheet] = useState<"card" | "safe" | null>(null);
  const [due, setDue] = useState(false);
  const trail = useRef<SVGPolylineElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const hall = useMedia("(prefers-color-scheme: dark)") ? HALL.dark : HALL.light;
  const danced = b?.danced ?? p.danced;
  useEffect(() => { for (const two of starsOf(cast.set, danced)) theQuickFloor.ask(two.pair); }, [cast, danced]);
  /** For showing the way, if they've chosen to draw it. */
  const blocks = useMemo(() => { const plan = called(cast.set, p.at, p.danced); return blocksOf(p.steps, (beat) => plan.spot(cast.me, beat)); }, [cast, p.at, p.danced, p.steps]);
  const blocksRef = useRef(blocks);
  useEffect(() => { blocksRef.current = blocks; }, [blocks]);
  const change = (next: typeof p) => {
    const was = nowRef.current;
    nowRef.current = next;
    if (next.tries > was.tries) { if (!bothWays(next.id) || next.sashayed) onWalked(next.id); setDue(backupDue(safe, mine, Date.now())); }
    if (next.id !== was.id || next.steps !== was.steps || next.phase !== was.phase || next.k !== was.k || next.sure !== was.sure || next.fix !== was.fix || next.tries !== was.tries || asksWhatNext(next) !== asksWhatNext(was)) setP(next);
  };
  const changeBuild = (next: Build | null) => {
    const was = buildRef.current;
    buildRef.current = next;
    if (next?.phase === "built") {
      const made = withMove(mine, role, next.id, piecesOf(next));
      onMine(made);
      buildRef.current = null;
      setB(null);
      change(danceIt(next, made));
    } else if (was === null || next === null || !looksTheSame(was, next)) setB(next);
  };
  const each = useEffectEvent((frame: number, settled: boolean) => {
    const thumb = thumbRef.current;
    if (buildRef.current === null) {
      const { steps, k, used } = nowRef.current;
      const from = isOnFloor(steps[k]?.drawn) ? blocksRef.current[k]?.path[0] : undefined;
      change(tick(nowRef.current, thumb === null || thumb.id === used || from === undefined ? thumb : { ...thumb, floor: trodFrom(from, trace.current?.trod ?? []) }, settled, frame));
      return;
    }
    const finger: Finger | null = thumb === null ? null : { ...thumb, right: onFloor.current.right, ahead: onFloor.current.ahead, round: onFloor.current.round };
    changeBuild(build(buildRef.current, finger, settled, frame));
  });
  const eachRef = useRef((_frame: number, _settled: boolean) => { /* Until it's there. */ });
  useEffect(() => { eachRef.current = (frame, settled) => { each(frame, settled); }; }, []);
  const [showing] = useState(() => (frame: number, settled: boolean): Showing => {
    eachRef.current(frame, settled);
    const made = buildRef.current;
    if (made !== null) {
      const spot = putAt(made);
      return { at: made.at, going: made.phase === "places" ? null : { danced: made.danced, beat: made.beat }, coming: false, still: false, stray: NO_STRAY, put: spot === null ? null : { spot, hand: made.hand }, across: acrossOf(made), marks: marksIn(made) };
    }
    const s = nowRef.current;
    const beat = beatIn(s);
    const its = s.phase === "go" || s.phase === "places" ? s.steps[s.k]?.drawn : undefined;
    const [block, floors] = [blocksRef.current[s.k], isOnFloor(its)];
    const path = block === undefined ? [] : floors ? floorWay(block) : its?.kind === "path" && s.phase === "go" ? block.path : [];
    return { at: s.phase === "done" ? s.danced.after : s.at, going: beat === null ? null : { danced: s.danced, beat }, coming: false, still: heldStill(s), stray: s.stray, ...(floors && block !== undefined ? { across: block.path } : {}), marks: { to: null, face: null, path, round: its?.kind === "round" } };
  });
  const point = (e: PointerEvent<HTMLDivElement>): Point => ({ x: e.clientX, y: e.clientY, beat: e.timeStamp / 1000 });
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest("button, select") !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const side: Side = e.clientX < box.left + box.width / 2 ? "left" : "right";
    // Going round is round the hand's own middle, or round the dancer if it's on the floor.
    const pad = [...(e.currentTarget.querySelectorAll(".learn-hand"))].map((x) => x.getBoundingClientRect()).find((r) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top);
    const room = floor.current?.getBoundingClientRect();
    const centre = pad === undefined ? { x: (room?.left ?? 0) + lens.current.x, y: (room?.top ?? 0) + lens.current.y } : { x: pad.left + pad.width / 2, y: pad.top + pad.height / 2 };
    onFloor.current = { right: 0, ahead: 0, round: 0, centre };
    pointer.current = e.pointerId;
    const { k } = nowRef.current;
    trace.current = traceOf(page.current, e, e.timeStamp / 1000, lens.current, startOnFloor(blocksRef.current[k]) ?? MIDDLE);
    thumbRef.current = { id: ++presses.current, side, points: [point(e)], up: null };
    setDown(side);
  };
  /** The last one down is the one that counts. */
  const pointer = useRef<number | null>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const thumb = thumbRef.current;
    const was = thumb?.points.at(-1);
    if (thumb === null || was === undefined || pointer.current !== e.pointerId) return;
    const f = onFloor.current;
    const [a, z] = [{ x: was.x - f.centre.x, y: was.y - f.centre.y }, { x: e.clientX - f.centre.x, y: e.clientY - f.centre.y }];
    // Right on the middle, there's no telling which way round it's going.
    const by = Math.min(Math.hypot(a.x, a.y), Math.hypot(z.x, z.y)) < 12 ? 0 : Math.atan2(a.x * z.y - a.y * z.x, a.x * z.x + a.y * z.y);
    onFloor.current = { ...f, right: f.right + (e.clientX - was.x) * lens.current.across, ahead: f.ahead - (e.clientY - was.y) * lens.current.ahead, round: f.round + (by * 180) / Math.PI };
    thumb.points.push(point(e));
    if (trace.current !== null) traceOn(page.current, trace.current, e, e.timeStamp / 1000, lens.current);
    // Dragging them, it's them that shows where the finger's been.
    const doing = buildRef.current?.phase;
    if (doing === undefined || doing === "draw") trail.current?.setAttribute("points", thumb.points.slice(-120).map((q) => `${String(q.x)},${String(q.y)}`).join(" "));
  };
  const lift = (e: PointerEvent<HTMLDivElement>) => {
    if (thumbRef.current === null || pointer.current !== e.pointerId) return;
    pointer.current = null;
    thumbRef.current = { ...thumbRef.current, up: e.timeStamp / 1000 };
    trail.current?.setAttribute("points", "");
    setDown(null);
  };
  const touch = { onPointerDown: press, onPointerMove: move, onPointerUp: lift, onPointerCancel: lift };
  const to = (go: Go, again = false) => {
    const next = danceIt(go);
    if (again || !hasAll(mine, role, go.id, next.steps)) changeBuild(begin(go));
    else { changeBuild(null); change(next); }
  };
  const { id: on, sashayed } = b ?? p;
  const want = b === null ? wantNow(p) : null;
  const drawn = b === null ? drawnNow(p) : undefined;
  const onFloorNow = isOnFloor(drawn);
  const side = want === null || onFloorNow ? null : drawn?.side ?? sideFor(want);
  const nextOne = through ? nextToCover(card, on, role) : null;
  const next: Go | undefined = through && (sashayed || !bothWays(on)) ? (nextOne === null ? undefined : { id: nextOne, sashayed: false }) : list[list.findIndex((g) => sameGo(g, { id: on, sashayed })) + 1];
  const asks = b === null && asksWhatNext(p);
  const once = p.tries < 2;
  const says = b === null ? saysIn(p) : saysBuilding(b);
  const block = b === null ? undefined : b.blocks[b.k];
  const [drags, turns] = [b?.phase === "place", b?.phase === "turn"];
  const old = block === undefined ? null : before(mine, blockOf(block.want));
  const path = block === undefined ? null : pathFor(block);
  const onFloorPath = block === undefined ? null : pathFor(block, "floor");
  const pick = (what: Parameters<typeof choose>[1]) => { if (buildRef.current !== null) changeBuild(choose(buildRef.current, what)); };
  const floorPick = onFloorPath !== null && <button onClick={() => { pick("floor"); }}><OnFloor drawn={onFloorPath} /><span>{doDrawn(onFloorPath)}</span></button>;
  /** Where there's no hand in it, it's the way they go that matters. */
  const floorFirst = block?.want.hands.length === 0;
  return (
    <div className="r2p squares learn" ref={page}>
      <header><Him /><div className="learn-says"><p role="status">{says}</p></div></header>
      <nav aria-label="Practice">
        <button onClick={() => { setSheet("card"); }}>My card</button>
        <button onClick={() => { onSwitch(on); }}>Switch part</button>
        <button onClick={() => { onMusic(on); }}>Music</button>
        {b === null ? <button onClick={() => { to(p, true); }}>Rebuild</button> : <button onClick={() => { changeBuild(null); change(danceIt(b)); }}>Skip</button>}
        {onLeave !== undefined && <button aria-label={leaveTo} onClick={() => { onLeave(on); }}>✕</button>}
      </nav>
      <div className={`learn-floor is-touched${onFloorNow ? " is-asked" : ""}`} ref={floor} style={{ background: hall.wall }} {...touch}>
        <Hall hall={hall} cast={cast} eight={b?.eight ?? p.eight} slow showing={showing} onLens={onLens} />
        <div className="learn-call" aria-live="polite">
          <select aria-label="Which move" value={nameOfGo({ id: on, sashayed })} onChange={(e) => { const go = list.find((g) => nameOfGo(g) === e.target.value); if (go !== undefined) to(go); }}>{list.map((g) => <option key={nameOfGo(g)} value={nameOfGo(g)}>{nameOfGo(g)}</option>)}</select>
          {want !== null && <p className="learn-do">{doIt(want, drawn)}</p>}
          {b !== null && b.blocks.length > 1 && b.phase !== "places" && b.phase !== "rewind" && b.phase !== "watch" && <ol aria-label="The pieces of it">{b.blocks.map((x, k) => (k < b.k - 1 || k > b.k + 2 ? null : <li key={k} className={k < b.k ? "is-done" : k === b.k ? "is-on" : undefined}>{inShort(x.want)}</li>))}</ol>}
          {b === null && p.steps.length > 1 && <ol aria-label="The pieces of it">{p.steps.map((q, k) => (k < p.k - 1 || k > p.k + 2) ? null : <li key={k} className={p.phase === "done" || k < p.k ? "is-done" : k === p.k && p.phase === "go" ? "is-on" : undefined}>{inShort(q.want)}</li>)}</ol>}
        </div>
      </div>
      <div className={`learn-glass${b !== null && !drags && !turns && b.phase !== "hand" && b.phase !== "draw" ? " is-quiet" : ""}`} role="application" aria-label="Your hands: the left half of this is your left hand, and the right half your right" {...touch} onContextMenu={(e) => { e.preventDefault(); }}>
        {(["left", "right"] as const).map((s) => <div key={s} className={`learn-hand${down === s && !onFloorNow ? " is-down" : ""}${side === s && want?.act !== "wait" ? " is-asked" : ""}${want?.act === "wait" ? " is-still" : ""}`}>
          {side === s && want !== null && (drawn === undefined ? <Shape want={want} side={s} show={down === null} /> : <Own drawn={drawn} side={s} />)}
          {turns && s === "right" && block !== undefined && <Shape want={{ hands: [], act: "turn", way: block.turn > 0 ? "right" : "left", half: true }} side={s} show={down === null} />}
          <span>{drags ? "Drag here or on the floor" : turns ? "Go round here" : s === "left" ? "Left hand" : "Right hand"}</span></div>)}
        {want?.act === "wait" && <p className="learn-wait">Wait</p>}
      </div>
      <svg className="learn-trail is-all" aria-hidden="true"><polyline ref={trail} points="" /></svg>
      {b?.phase === "pick" && block !== undefined && <div className="learn-picks" role="group" aria-label="What your thumb does">
        {floorFirst && floorPick}
        <button onClick={() => { pick("his"); }}><Shape want={block.want} side="left" /><span>{doIt(block.want)}</span></button>
        {!floorFirst && floorPick}
        {path !== null && <button onClick={() => { pick("path"); }}><Own drawn={path} side="right" /><span>Trace it small, with a thumb</span></button>}
        {old !== null && <button onClick={() => { pick(old); }}><Own drawn={old} side="right" /><span>{doDrawn(old)}, as before</span></button>}
        <button onClick={() => { changeBuild(drawOwn(b)); }}><svg className="learn-shape is-blank" viewBox="0 0 100 100" aria-hidden="true"><path d="M18 66 C26 18 44 18 50 50 S74 82 82 34" /></svg><span>Make up my own</span></button>
      </div>}
      {b?.phase === "draw" && <button className="learn-back" onClick={() => { changeBuild(backToPicking(b)); }}>Back</button>}
      {b?.phase === "like" && b.drew !== null && <div className="learn-picks is-like">
        <div><Own drawn={b.drew} side={b.drew.side ?? "right"} /></div>
        <button className="is-main" onClick={() => { if (b.drew !== null) pick(b.drew); }}>Use this</button>
        <button onClick={() => { changeBuild(drawOwn(b)); }}>Draw it again</button>
      </div>}
      {asks && down === null && <div className="learn-next">
        {due && <SafeLine mine={mine} safe={safe} onSafe={(s) => { onSafe(s); setDue(false); }} onOpen={() => { setDue(false); setSheet("safe"); }} />}
        <button className={once ? "is-main" : undefined} onClick={() => { change(again(nowRef.current)); }}>Try it again</button>
        {next !== undefined ? <button className={once ? undefined : "is-main"} onClick={() => { to(next); }}>Next: {nameOfGo(next)}</button> : <button className={once ? undefined : "is-main"} onClick={() => { onMusic(on); }}>Try them with music</button>}
      </div>}
      {sheet === "card" && <CardSheet card={card} role={role} onCard={onCard} onClose={() => { setSheet(null); }} />}
      {sheet === "safe" && <KeepSafe mine={mine} safe={safe} onSafe={onSafe} onClose={() => { setSheet(null); }} />}
    </div>
  );
}
