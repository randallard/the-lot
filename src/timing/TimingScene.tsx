/**
 * 🧪 **`#timing`: when to start saying a call** (2026-12-30, exploratory). There are no dancers here, only the music, a line of the page to each phrase of it, and what they'd
 * be dancing under what's best said. Press as you start to say a call. Nobody's judged against the button but against the dancers: say it late and they stand still.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { fasr, formationOf, SQUARED_SET } from "square-one";
import { TEMPO } from "../music/beat-clock";
import { formationName, inWords } from "../dance/fasr-words";
import { howFast } from "../dance/floor-music";
import { MusicSheet, Notes } from "../dance/MusicSheet";
import { COLORS } from "../dance/set-colors";
import { useBand } from "../dance/use-band";
import { SetWords } from "../guide/SetWords";
import { DANCES, movesOf, yours, type Dance } from "./dances";
import { howWas, layOut, maySay, PHRASE, pieces, saysHow, saysRound, upNext, WARNING, type Placed } from "./timing";
import "../dance/review2-phone.css";
import "../dance/squares.css";
import "../dance/music-sheet.css";
import "./timing.css";

type Mode = "watch" | "gold" | "ear";
const MODES = [["watch", "Watch"], ["gold", "With the gold"], ["ear", "By ear"]] as const satisfies readonly (readonly [Mode, string])[];
/** Lines of the page after the one they're on. */
const AHEAD = 4;
interface Run { readonly said: readonly number[]; /** Half beats gone by. */ readonly half: number }
const START: Run = { said: [], half: 0 };
const LEVELS = [["mainstream", "Mainstream"], ["plus", "Plus"], ["yours", "Your own"]] as const;

const across = (from: number, to: number) => ({ left: `${String((from / PHRASE) * 100)}%`, width: `${String(((to - from) / PHRASE) * 100)}%` });

/** One phrase: what's said, over what they're dancing. */
function Line({ row, placed, now, mode, headRef }: { row: number; placed: readonly Placed[]; now: number; mode: Mode; headRef: React.RefObject<HTMLSpanElement | null> | null }) {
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
            {(piece.opens || piece.to - piece.from >= 4) && <span>{p.step.name}</span>}
          </span>
        )),
      ])}
      <span className="timing-beats" aria-hidden="true">{Array.from({ length: PHRASE }, (_, k) => <span key={k} className={Math.floor(beat) === k ? "is-now" : undefined}>{k + 1}</span>)}</span>
      {headRef !== null && <span className="timing-head" ref={headRef} />}
    </li>
  );
}

export function TimingScene() {
  const band = useBand(false);
  const [own] = useState(yours);
  const all = useMemo(() => [...DANCES, ...own].flatMap((d) => { const moves = movesOf(d.calls); return moves === null || moves.length === 0 ? [] : [{ ...d, moves }]; }), [own]);
  const [id, setId] = useState(all[0]?.id ?? "");
  const [mode, setMode] = useState<Mode>("watch");
  const [run, setRun] = useState<Run>(START);
  const [choosing, setChoosing] = useState(false);
  const dance = all.find((d) => d.id === id) ?? all[0];
  const moves = useMemo(() => dance?.moves ?? [], [dance]);
  const headRef = useRef<HTMLSpanElement>(null);
  /** The band's beat that this began on, on the first of a phrase, and where we are since. */
  const clockRef = useRef<{ from: number | null; now: number }>({ from: null, now: 0 });
  const again = () => { clockRef.current = { from: null, now: 0 }; setRun(START); };

  const { playing, beat, through, tune } = band;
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
      setRun((was) => {
        const half = Math.floor(now * 2);
        const next = mode === "watch" ? upNext(layOut(moves, was.said, now, now + PHRASE)) : undefined;
        const said = next !== undefined && now >= next.target ? [...was.said, next.target] : was.said;
        return half === was.half && said === was.said ? was : { said, half };
      });
    };
    frame = requestAnimationFrame(each);
    return () => { cancelAnimationFrame(frame); };
  }, [playing, beat, through, tune, moves, mode]);

  const now = run.half / 2;
  const row = Math.floor(now / PHRASE);
  const placed = layOut(moves, run.said, now, (row + AHEAD + 1) * PHRASE);
  const next = upNext(placed);
  const dancing = placed.filter((p) => p.start <= now).at(-1);
  const last = placed.filter((p) => p.at !== null).at(-1);
  const standing = dancing === undefined ? SQUARED_SET : moves[dancing.n % moves.length]?.after ?? SQUARED_SET;
  const formation = formationOf(standing);
  const facts = fasr(standing);
  const rounds = dancing === undefined ? 0 : Math.floor(dancing.n / moves.length);
  /** Just home, and the next dance hasn't been called. */
  const home = dancing?.step.auto === true || (dancing?.first === true && rounds > 0 && last === dancing) ? placed.filter((p) => Math.floor(p.n / moves.length) === (dancing.step.auto ? rounds : rounds - 1)) : null;
  const golden = mode !== "ear" && next !== undefined && now >= next.target - 0.01 && now < next.target + 1;

  const say = () => {
    const at = clockRef.current.now;
    setRun((was) => (maySay(layOut(moves, was.said, at, at + PHRASE), at) ? { ...was, said: [...was.said, at] } : was));
  };
  const press = () => { if (!playing) { again(); band.play(tune); } else if (mode !== "watch") say(); };
  const saying = last !== undefined && last.at !== null && now >= last.at - 0.5 && now < last.at + last.step.words.length ? last : null;
  const words = saying ?? next;
  const lit = saying === null ? -1 : Math.floor(now - (saying.at ?? 0) + 0.01);

  const status = !playing ? { watch: "Watch it called once: the words finish just before they step.", gold: "Press as you start to say the call, when it turns gold.", ear: "Press as you start to say the call. The gold shows after." }[mode]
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
        <button disabled={!playing} onClick={() => { band.stop(); again(); }}>Stop</button>
      </header>
      <label className="timing-tempo"><span>Tempo {band.choice.bpm}</span><input type="range" min={TEMPO.least} max={TEMPO.most} step={1} value={band.choice.bpm} aria-valuetext={`${String(band.choice.bpm)} beats a minute, ${howFast(band.choice.bpm)}`} onChange={(e) => { band.set({ bpm: Number(e.target.value) }); }} /></label>
      <div className="call-levels" role="group" aria-label="How to practice">{MODES.map(([k, name]) => <button key={k} aria-pressed={mode === k} onClick={() => { setMode(k); again(); }}>{name}</button>)}</div>
      <ol className="timing-page" aria-hidden="true">
        {/* Keyed by the line they're on, so that it moves up by one as the phrase turns over. */}
        <div key={row}>{Array.from({ length: AHEAD + (row === 0 ? 1 : 2) }, (_, k) => row + k - (row === 0 ? 0 : 1)).map((r) => <Line key={r} row={r} placed={placed} now={now} mode={mode} headRef={r === row ? headRef : null} />)}</div>
      </ol>
      <SetWords set={standing} colors={COLORS} round={[]} pictureRef={{ current: null }} words={[dancing === undefined ? "Squared set" : formation === null ? "On their way" : now < dancing.end ? `Then ${formationName(formation).toLowerCase()}` : formationName(formation), ...(facts === null ? [] : inWords(facts))]} />
      <p className="timing-how" role="status">{status}</p>
      <button className={`timing-say${golden && playing ? " is-gold" : ""}`} aria-disabled={playing && mode === "watch"} onPointerDown={(e) => { if (playing) { e.preventDefault(); press(); } }} onClick={(e) => { if (!playing || e.detail === 0) press(); }}>
        {!playing ? "Start the music" : words?.step.words.map((word, k) => <span key={k} className={k <= lit ? "is-said" : undefined}>{word} </span>)}
      </button>
      {choosing && <MusicSheet band={band} onClose={() => { setChoosing(false); }} onFindKey={() => { window.open("#key", "_blank", "noreferrer"); }} />}
    </div>
  );
}
