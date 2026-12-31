/**
 * 🧪 **`#timing`: when to start saying a call** (2026-12-30, exploratory). There are no dancers here, only the music, a line of the page to each phrase of it, and what they'd
 * be dancing under what's best said. Press as you start to say a call, or say it out loud. It's the dancers who judge: say it late and they stand still, in time and it's a star, as on the floor.
 */
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { fasr, formationOf, SQUARED_SET } from "square-one";
import { TEMPO } from "../music/beat-clock";
import { formationName, inWords } from "../dance/fasr-words";
import { howFast } from "../dance/floor-music";
import { MusicSheet, Notes } from "../dance/MusicSheet";
import { COLORS } from "../dance/set-colors";
import { useBand, type FloorBand } from "../dance/use-band";
import { SetWords } from "../guide/SetWords";
import { Mic } from "../voice/CallingPanel";
import { troubleSays } from "../voice/calling-words";
import { asCall, nameOf, type Heard } from "../voice/floor-calls";
import { speakingSince, type Note } from "../voice/calling-session";
import { useCalling } from "../voice/use-calling";
import { inUse, loadVoices } from "../voice/voice-profile";
import { LAG_MS } from "../voice/when-to-call";
import { saying as callSays } from "../dance/called";
import { momentOf } from "./call-moment";
import { DANCES, movesOf, yours, type Dance } from "./dances";
import { hasStar, howWas, layOut, maySay, PHRASE, pieces, saysHow, saysRound, upNext, WARNING, type Placed } from "./timing";
import "../dance/review2-phone.css";
import "../dance/squares.css";
import "../dance/music-sheet.css";
import "./timing.css";

type Mode = "watch" | "gold" | "ear";
const MODES = [["watch", "Watch"], ["gold", "With the gold"], ["ear", "By ear"]] as const satisfies readonly (readonly [Mode, string])[];
/** Lines of the page after the one they're on. */
const AHEAD = 4;
interface Run { readonly said: readonly number[]; /** Half beats gone by. */ readonly half: number; /** When they began to say what isn't for sure a call yet. */ readonly maybe: number | null }
const START: Run = { said: [], half: 0, maybe: null };
const LEVELS = [["mainstream", "Mainstream"], ["plus", "Plus"], ["yours", "Your own"]] as const;

const across = (from: number, to: number) => ({ left: `${String((from / PHRASE) * 100)}%`, width: `${String(((to - from) / PHRASE) * 100)}%` });

/** Why what was said wasn't the next call. */
const missed = (note: Note): string => note.kind === "not-here" ? `It heard ${sayHeard(note.heard)}. Say the one on the button.` : note.kind === "no-call" ? `It heard “${note.text.split(" ").slice(-5).join(" ")}”. Try that again.` : note.kind === "who" ? "Say who it’s for as well." : "It didn’t catch that. Try it again.";
const sayHeard = (h: Heard): string => { const call = asCall(h); return call === null ? nameOf(h.id) : callSays(call); };

/** One phrase: what's said, over what they're dancing. */
function Line({ row, placed, now, mode, sure, headRef }: { row: number; placed: readonly Placed[]; now: number; mode: Mode; /** Those before this one were said for sure, and not only being said. */ sure: number; headRef: React.RefObject<HTMLSpanElement | null> | null }) {
  const here = (from: number, to: number) => pieces(from, to).filter((p) => p.row === row);
  const beat = now - row * PHRASE;
  return (
    <li className={`timing-line${headRef !== null ? " is-now" : beat >= PHRASE ? " is-past" : ""}`}>
      {placed.map((p) => {
        const shown = !p.step.auto && (mode !== "ear" || p.at !== null);
        return shown && here(p.target, p.target + Math.max(WARNING, p.step.words.length)).map((piece) => (
          <span key={p.n} className="timing-words" style={across(piece.from, piece.to)}>
            {p.step.words.map((word, k) => { const at = p.target + k; return at >= row * PHRASE + piece.from && at < row * PHRASE + piece.to ? <span key={k} className={now >= at && now < at + 1 ? "is-said" : undefined}>{word}</span> : null; })}
          </span>
        ));
      })}
      {placed.map((p) => p.at !== null && Math.floor(p.at / PHRASE) === row && mode !== "watch" ? <span key={p.n} className={`timing-press is-${howWas(p) ?? "on"}`} style={{ left: `${String(((p.at / PHRASE) % 1) * 100)}%` }} /> : null)}
      {placed.flatMap((p) => [
        ...(p.wait > 0 ? here(p.start - p.wait, p.start).map((piece) => <span key={`w${String(p.n)}`} className="timing-wait" style={across(piece.from, piece.to)}>{piece.to - piece.from >= 2 ? "Waiting" : ""}</span>) : []),
        ...here(p.start, p.end).map((piece) => (
          <span key={p.n} className={`timing-dance${piece.opens ? " opens" : ""}${piece.closes ? " closes" : ""}`} style={across(piece.from, piece.to)}>
            {(piece.opens || piece.to - piece.from >= 4) && <span>{mode !== "watch" && hasStar(p) && p.n < sure ? "★ " : ""}{p.step.name}</span>}
          </span>
        )),
      ])}
      <span className="timing-beats" aria-hidden="true">{Array.from({ length: PHRASE }, (_, k) => <span key={k} className={Math.floor(beat) === k ? "is-now" : undefined}>{k + 1}</span>)}</span>
      {headRef !== null && <span className="timing-head" ref={headRef} />}
    </li>
  );
}

/** By itself, at `#timing`. */
export function TimingScene() { return <TimingPractice band={useBand(false)} />; }

export function TimingPractice({ band, first, onClose }: { readonly band: FloorBand; /** The dance that's there first, called with the gold: from NPC Ryan's lesson. */ readonly first?: string; readonly onClose?: () => void }) {
  const [own] = useState(yours);
  const all = useMemo(() => [...DANCES, ...own].flatMap((d) => { const moves = movesOf(d.calls); return moves === null || moves.length === 0 ? [] : [{ ...d, moves }]; }), [own]);
  const [id, setId] = useState(first ?? all[0]?.id ?? "");
  const [mode, setMode] = useState<Mode>(first === undefined ? "watch" : "gold");
  const [run, setRun] = useState<Run>(START);
  const [choosing, setChoosing] = useState(false);
  const dance = all.find((d) => d.id === id) ?? all[0];
  const moves = useMemo(() => dance?.moves ?? [], [dance]);
  const headRef = useRef<HTMLSpanElement>(null);
  /** The band's beat that this began on, on the first of a phrase, and where we are since. */
  const clockRef = useRef<{ from: number | null; now: number }>({ from: null, now: 0 });
  const again = () => { clockRef.current = { from: null, now: 0 }; setRun(START); };

  const { playing, beat, through, tune } = band;
  /** By voice it's heard as on the floor, but only the next call is one, and how far ahead it was says when they began. */
  const [voice] = useState(() => inUse(loadVoices()));
  const from = (n: number) => (n % moves.length === 0 ? SQUARED_SET : moves[(n % moves.length) - 1]?.after ?? SQUARED_SET);
  const toSay = () => upNext(layOut(moves, run.said, clockRef.current.now, clockRef.current.now + 4 * PHRASE));
  const heard = useCalling({
    offers: (at) => moves.flatMap((m, n) => (!m.auto && from(n) === at ? [m.danced] : [])),
    turn: () => null, length: () => 0, moment: momentOf, voice,
    floor: () => ({ left: 0, waiting: 0, idle: false, home: false, beat: 60 / band.choice.bpm }),
    standing: () => from(toSay()?.n ?? 0),
    onCalls: (_, __, leads) => { const { now } = clockRef.current; setRun((was) => ({ ...was, maybe: null, said: leads.reduce<readonly number[]>((all, lead) => [...all, Math.max((all.at(-1) ?? 0) + 0.5, now - (lead?.ahead ?? 0))], was.said) })); },
  });
  const { on: listening, note } = heard.session;
  const { mic } = band;
  useEffect(() => { if (!listening) return; return () => { mic(false); }; }, [listening, mic]);
  const hush = heard.stop;
  useEffect(() => { if (!playing) hush(); }, [playing, hush]);

  /** The beat they began on whatever they're saying now. */
  const maybeNow = useEffectEvent((): number | null => {
    const since = listening && mode !== "watch" ? speakingSince(heard.session) : null;
    return since === null ? null : clockRef.current.now - ((performance.now() - since + (voice?.lag ?? LAG_MS)) / 60000) * band.choice.bpm;
  });
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const each = () => {
      frame = requestAnimationFrame(each);
      const heard = beat();
      if (heard === null) return;
      const clock = clockRef.current;
      const gone = through() * tune.beats;
      // Another tune can come in on any beat, and then the phrases are somewhere else.
      const slip = clock.from === null || gone === 0 ? 0 : (((heard - gone - clock.from) % PHRASE) + PHRASE) % PHRASE;
      if (clock.from === null || (slip > 0.2 && slip < PHRASE - 0.2)) { clock.from = heard - (gone % PHRASE); clock.now = heard - clock.from; setRun(START); return; }
      clock.now = heard - clock.from;
      const { now } = clock;
      if (headRef.current !== null) headRef.current.style.left = `${String(((now / PHRASE) % 1) * 100)}%`;
      const maybe = maybeNow();
      setRun((was) => {
        const half = Math.floor(now * 2);
        const next = mode === "watch" ? upNext(layOut(moves, was.said, now, now + PHRASE)) : undefined;
        const said = next !== undefined && now >= next.target ? [...was.said, next.target] : was.said;
        return half === was.half && said === was.said && (maybe === null) === (was.maybe === null) ? was : { said, half, maybe: maybe === null ? null : was.maybe ?? maybe };
      });
    };
    frame = requestAnimationFrame(each);
    return () => { cancelAnimationFrame(frame); };
  }, [playing, beat, through, tune, moves, mode]);

  const now = run.half / 2;
  const row = Math.floor(now / PHRASE);
  /** Something's being said: the next call, as far as anybody knows, so they don't stand waiting for the phone. It's a while before it's taken for talk. */
  const sayingIt = run.maybe !== null && now - run.maybe < 6 ? Math.max((run.said.at(-1) ?? 0) + 0.5, run.maybe) : null;
  const placed = layOut(moves, sayingIt === null ? run.said : [...run.said, sayingIt], now, (row + AHEAD + 1) * PHRASE);
  const next = upNext(placed);
  const dancing = placed.filter((p) => p.start <= now).at(-1);
  const calls = placed.filter((p) => !p.step.auto);
  /** Every call before this one was said for sure. */
  const sure = calls[run.said.length]?.n ?? Infinity;
  const last = placed.filter((p) => p.at !== null && p.n < sure).at(-1);
  const standing = dancing === undefined ? SQUARED_SET : moves[dancing.n % moves.length]?.after ?? SQUARED_SET;
  const formation = formationOf(standing);
  const facts = fasr(standing);
  const rounds = dancing === undefined ? 0 : Math.floor(dancing.n / moves.length);
  /** Just home, and the next dance hasn't been called. */
  const home = dancing?.step.auto === true || (dancing?.first === true && rounds > 0 && last === dancing) ? placed.filter((p) => Math.floor(p.n / moves.length) === (dancing.step.auto ? rounds : rounds - 1)) : null;
  /** Until it's said: they're waiting for it. */
  const golden = mode !== "ear" && next !== undefined && now >= next.target - 0.01 && sayingIt === null;

  const say = () => {
    const at = clockRef.current.now;
    setRun((was) => (maySay(layOut(moves, was.said, at, at + PHRASE), at) ? { ...was, said: [...was.said, at] } : was));
  };
  const press = () => { if (!playing) { again(); band.play(tune); } else if (mode === "watch") { setMode("gold"); again(); } else say(); };
  const stop = () => { heard.stop(); band.stop(); again(); };
  const talk = () => {
    if (listening) { heard.stop(); return; }
    mic(true);
    // A phone asks for the microphone, and lets the band sound, only in the tap itself.
    if (!playing) { again(); band.play(tune); }
    if (mode === "watch") { setMode("gold"); again(); }
    heard.start();
  };
  const trouble = troubleSays(note);
  const stars = home === null ? placed.filter((p) => dancing !== undefined && p.n < sure && Math.floor(p.n / moves.length) === Math.floor((last ?? dancing).n / moves.length) && hasStar(p)).length : home.filter(hasStar).length;
  const saying = last !== undefined && last.at !== null && now >= last.at - 0.5 && now < last.at + last.step.words.length ? last : null;
  const words = saying ?? upNext(layOut(moves, run.said, now, now + 4 * PHRASE)) ?? next;
  const lit = saying === null ? -1 : Math.floor(now - (saying.at ?? 0) + 0.01);

  const status = trouble !== null ? trouble : listening && last === undefined ? "Say each call in time. Your browser may send what it hears to Apple or Google to turn it into words."
    : listening && note !== null && sayingIt === null ? missed(note)
    : !playing ? { watch: "Watch it called once: the words finish just before they step.", gold: "Press as you start to say it, when it turns gold.", ear: "Press as you start to say it. The gold shows after." }[mode]
    : home !== null && mode !== "watch" ? saysRound(home)
    : mode === "watch" ? (next === undefined ? "" : `Next: ${next.step.name}, on beat ${String((next.target % PHRASE) + 1)}.`)
    : last === undefined ? "Wait for the last beats of the phrase." : saysHow(last, placed[placed.indexOf(last) - 1]?.step.name ?? null);

  return (
    <div className="r2p squares timing">
      <header className="timing-top">
        <select aria-label="What to call" value={dance?.id} onChange={(e) => { setId(e.target.value); again(); }}>
          {LEVELS.map(([level, name]) => { const some = all.filter((d: Dance) => d.level === level); return some.length === 0 ? null : <optgroup key={level} label={name}>{some.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</optgroup>; })}
        </select>
        <button className="music-button" aria-label="Music" aria-haspopup="dialog" onClick={() => { setChoosing(true); }}><Notes /></button>
        <button disabled={!playing} onClick={stop}>Stop</button>
        {onClose !== undefined && <button onClick={() => { heard.stop(); onClose(); }}>Done</button>}
      </header>
      <label className="timing-tempo"><span>Tempo {band.choice.bpm}</span><input type="range" min={TEMPO.least} max={TEMPO.most} step={1} value={band.choice.bpm} aria-valuetext={`${String(band.choice.bpm)} beats a minute, ${howFast(band.choice.bpm)}`} onChange={(e) => { band.set({ bpm: Number(e.target.value) }); }} /></label>
      <div className="call-levels" role="group" aria-label="How to practice">{MODES.map(([k, name]) => <button key={k} aria-pressed={mode === k} onClick={() => { setMode(k); again(); }}>{name}</button>)}</div>
      <ol className="timing-page" aria-hidden="true">
        {/* Keyed by the line they're on, so that it moves up by one as the phrase turns over. */}
        <div key={row}>{Array.from({ length: AHEAD + (row === 0 ? 1 : 2) }, (_, k) => row + k - (row === 0 ? 0 : 1)).map((r) => <Line key={r} row={r} placed={placed} now={now} mode={mode} sure={sure} headRef={r === row ? headRef : null} />)}</div>
      </ol>
      <SetWords set={standing} colors={COLORS} round={[]} pictureRef={{ current: null }} words={[dancing === undefined ? "Squared set" : formation === null ? "On their way" : now < dancing.end ? `Then ${formationName(formation).toLowerCase()}` : formationName(formation), ...(facts === null ? [] : inWords(facts))]} />
      <div className="timing-how"><p role="status">{status}</p>{mode !== "watch" && playing && <b aria-label={`${String(stars)} ${stars === 1 ? "star" : "stars"} this time round`}>★ {stars}</b>}</div>
      <div className="timing-row">
      <button className="timing-mic" aria-label="Call by voice" aria-pressed={listening} onClick={talk}><Mic /></button>
      <button className={`timing-say${golden && playing ? " is-gold" : ""}${playing && mode === "watch" ? " is-watching" : ""}`} onPointerDown={(e) => { if (playing) { e.preventDefault(); press(); } }} onClick={(e) => { if (!playing || e.detail === 0) press(); }}>
        {!playing ? "Start the music" : words?.step.words.map((word, k) => <span key={k} className={k <= lit ? "is-said" : undefined}>{word} </span>)}
        {playing && <small>{mode === "watch" ? "Tap to call it yourself" : listening ? "Say it, or tap as you’d start to" : "Tap as you’d start to say it"}</small>}
      </button>
      </div>
      {choosing && <MusicSheet band={band} onClose={() => { setChoosing(false); }} onFindKey={() => { window.open("#key", "_blank", "noreferrer"); }} />}
    </div>
  );
}
