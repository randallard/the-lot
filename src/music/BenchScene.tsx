/**
 * 🧪 `#music` (2026-12-29): make a tune for the squares, a step at a time. The picture at the top is the tune so far, and it's there at
 * every step: chords first, then the beat under them, then the melody over them. Everything's heard as soon as it's chosen.
 */
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import { NEW_BENCH, reduceBench, STEPS } from "./bench";
import { coach, PULLS, SLOT_NAMES } from "./bench-words";
import { TEMPO } from "./beat-clock";
import { byHand, share, strikeUp, type Band } from "./player";
import { deleteSong, saveSong, savedSongs } from "./saved-songs";
import { BAR, chordName, chordsIn, cleaned, inChord, inMode, keyName, noteName, padsOf, PHRASE, phraseNotes, pitchOf, PROGRESSIONS, pullOf, strumOf, TOP, WHOLE, wholeNotes, type Slot, type Song } from "./song";
import { goingRound, type Note } from "./tune";
import "./bench.css";

/** Beats counted in before recording. */
const LEAD = 4;
const COUNT: readonly Note[] = Array.from({ length: LEAD }, (_, beat) => ({ beat, part: "boom", long: 0.1, loud: beat === 0 ? 1 : 0.8, sound: "block" }));
interface Sound { readonly ctx: AudioContext; readonly hand: ReturnType<typeof byHand> }
const percent = (beats: number): string => `${String((100 * beats) / PHRASE)}%`;

export function BenchScene() {
  const [b, dispatch] = useReducer(reduceBench, NEW_BENCH);
  const { song, step, recording } = b;
  const [playing, setPlaying] = useState(false);
  /** Whole beats since the tune began: less than 0 while it's being counted in. */
  const [beat, setBeat] = useState(0);
  const [bar, setBar] = useState<number | null>(null);
  const [easy, setEasy] = useState(true);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(savedSongs);
  const soundRef = useRef<Sound | null>(null);
  const bandRef = useRef<Band | null>(null);
  const leadRef = useRef(0);
  const headRef = useRef<HTMLDivElement>(null);
  /** Pads being held, by finger: which, and since what beat. */
  const heldRef = useRef(new Map<string, { readonly step: number; readonly beat: number }>());

  const whole = step === "Loop";
  const tune = whole ? wholeNotes(song) : phraseNotes(song, step === "Melody" || step === "Clean up" ? "tune" : "band");
  const nowRef = useRef({ tune, beats: whole ? WHOLE : PHRASE });
  useEffect(() => { nowRef.current = { tune, beats: whole ? WHOLE : PHRASE }; });

  /** Made in a tap, or a phone won't let it be heard. */
  const sound = (): Sound => {
    if (soundRef.current === null) { share("playback"); const ctx = new AudioContext(); soundRef.current = { ctx, hand: byHand(ctx) }; }
    void soundRef.current.ctx.resume();
    return soundRef.current;
  };
  const stop = () => { bandRef.current?.stop(); bandRef.current = null; setPlaying(false); setBeat(0); if (recording) dispatch({ type: "recorded" }); };
  const start = (lead = 0) => {
    const { ctx } = sound();
    bandRef.current?.stop();
    leadRef.current = lead;
    bandRef.current = strikeUp(ctx, song.bpm, (from, to) => {
      const { tune: notes, beats } = nowRef.current;
      const count = COUNT.filter((n) => lead > 0 && n.beat >= from && n.beat < to);
      return [...count, ...(to <= lead ? [] : goingRound(notes, beats, Math.max(0, from - lead), to - lead).map((n) => ({ ...n, beat: n.beat + lead })))];
    });
    setBeat(-lead);
    setPlaying(true);
  };
  useEffect(() => () => { bandRef.current?.stop(); void soundRef.current?.ctx.close(); }, []);
  useEffect(() => { bandRef.current?.tempo(song.bpm); }, [song.bpm]);

  const at = () => (bandRef.current?.beat() ?? 0) - leadRef.current;
  const letGo = (finger: string) => {
    const held = heldRef.current.get(finger);
    heldRef.current.delete(finger);
    if (held !== undefined) dispatch({ type: "played", note: { step: held.step, beat: held.beat, long: at() - held.beat } });
  };
  const tick = useEffectEvent(() => {
    const now = at();
    setBeat(Math.floor(now));
    headRef.current?.style.setProperty("left", percent(Math.max(0, now) % PHRASE));
    if (recording && now >= PHRASE - 0.1) { for (const finger of [...heldRef.current.keys()]) letGo(finger); dispatch({ type: "recorded" }); }
  });
  useEffect(() => {
    if (!playing) return;
    let id = requestAnimationFrame(function next() { tick(); id = requestAnimationFrame(next); });
    return () => { cancelAnimationFrame(id); };
  }, [playing]);

  const press = (finger: string, s: number) => {
    sound().hand({ part: "melody", pitch: pitchOf(song, s), long: 0.35, loud: 1 });
    if (recording) heldRef.current.set(finger, { step: s, beat: at() });
  };
  const pads = padsOf(song.minor, easy);
  // For somebody with a keyboard: 1 to 8.
  const key = useEffectEvent((e: KeyboardEvent, down: boolean) => {
    const pad = pads[Number(e.key) - 1];
    if (step !== "Melody" || pad === undefined || e.repeat || e.target instanceof HTMLInputElement) return;
    if (down) press(e.key, pad); else letGo(e.key);
  });
  useEffect(() => {
    const [down, up] = [(e: KeyboardEvent) => { key(e, true); }, (e: KeyboardEvent) => { key(e, false); }];
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, []);

  /** Home, up its chord and back, for hearing what a key's like. */
  const chime = (s: Song) => {
    if (playing) return;
    const { hand } = sound();
    [0, 2, 4, 7].forEach((n, i) => { hand({ part: "melody", pitch: pitchOf(s, n), long: 0.3, loud: 0.9 }, i * 0.17); });
    for (const pitch of strumOf(s, 0)) hand({ part: "strum", pitch, long: 1.2, loud: 1.6 }, 0.72);
  };
  const strum = (chord: number) => { if (!playing) for (const pitch of strumOf(song, chord)) sound().hand({ part: "strum", pitch, long: 0.9, loud: 1.6 }); };
  const record = (fresh: boolean) => { heldRef.current.clear(); dispatch({ type: "record", fresh }); start(LEAD); };

  const heard = cleaned(song);
  const phrase = Math.max(0, beat) % PHRASE;
  const chordNow = song.chords[Math.floor(phrase / BAR)] ?? 0;
  const slotNow = Math.floor((Math.max(0, beat) % WHOLE) / PHRASE);
  const next = STEPS[STEPS.indexOf(step) + 1];
  const shown = step === "Key" ? [] : song.chords;
  const picking = step === "Melody" || step === "Clean up";
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!picking || recording || song.melody.length === 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    const [x, y] = [((e.clientX - box.left) / box.width) * PHRASE, (1 - (e.clientY - box.top) / box.height) * (TOP + 1)];
    // Whichever's nearest a thumb: a beat across counts as much as two steps up.
    const all = song.melody.map((n, i) => { const h = cleaned({ ...song, melody: [n] })[0] ?? n; return { i, step: h.step, d: Math.hypot(Math.max(h.beat - x, 0, x - h.beat - h.long), (y - h.step - 0.5) / 2) }; }).sort((p, q) => p.d - q.d);
    const best = all[0];
    if (best === undefined || best.d > 1.2) { dispatch({ type: "pick", at: null }); return; }
    dispatch({ type: "pick", at: b.picked === best.i ? null : best.i });
    sound().hand({ part: "melody", pitch: pitchOf(song, best.step), long: 0.35, loud: 1 });
  };
  const one = b.picked === null ? undefined : song.melody[b.picked];
  const lit = one === undefined ? undefined : cleaned({ ...song, melody: [one] })[0];

  return (
    <main className="bench">
      <header>
        <nav aria-label="Steps">{STEPS.map((s) => <button key={s} aria-current={s === step ? "step" : undefined} onClick={() => { dispatch({ type: "go", step: s }); }}>{s}</button>)}</nav>
        <div className={`bench-picture${picking ? " is-picking" : ""}`} role="img" aria-label={`${keyName(song)} ${song.minor ? "minor" : "major"}: ${song.chords.map((c) => chordName(song, c)).join(", ")}; ${String(heard.length)} notes`}>
          <div className="bench-notes" onPointerDown={pick}>
            {song.chords.map((c, i) => <i key={i} className={`bench-bar${shown.length > 0 ? ` is-${pullOf(song.minor, c)}` : ""}`} />)}
            {step === "Clean up" && song.tidy.grid !== 0 && song.melody.map((n, i) => <b key={`was-${String(i)}`} className="was" style={{ left: percent(n.beat), width: percent(n.long), bottom: `${String((100 * n.step) / (TOP + 1))}%` }} />)}
            {heard.map((n) => <b key={n.beat} className={lit !== undefined && lit.beat === n.beat ? "is-picked" : playing && !recording && phrase + 0.99 >= n.beat && phrase < n.beat + n.long ? "is-now" : undefined} style={{ left: percent(n.beat), width: percent(n.long), bottom: `${String((100 * n.step) / (TOP + 1))}%` }} />)}
            {step === "Key" && <strong>{keyName(song)} <small>{song.minor ? "minor" : "major"}</small></strong>}
            {recording && beat < 0 && <strong>{-beat}</strong>}
            {playing && <div className="bench-head" ref={headRef} />}
          </div>
          {shown.length > 0 && <div className="bench-names">{song.chords.map((c, i) => <span key={i}>{chordName(song, c)}</span>)}</div>}
          <div className="bench-feet">{Array.from({ length: PHRASE }, (_, i) => <i key={i} className={`is-${song.beat.steps[i % 8] ?? "soft"}${playing && beat >= 0 && phrase === i ? " is-now" : ""}`} />)}</div>
        </div>
        <p className="bench-coach" role="status">{coach(b)}</p>
      </header>

      {step === "Key" && (
        <section>
          <Choice name="Mood" options={[["Major", !song.minor], ["Minor", song.minor]]} onPick={(i) => { dispatch({ type: "mode", minor: i === 1 }); chime(inMode(song, i === 1)); }} />
          <div className="bench-grid is-keys" role="group" aria-label="Key">{Array.from({ length: 12 }, (_, k) => <button key={k} aria-pressed={song.key === k} onClick={() => { dispatch({ type: "key", key: k }); chime({ ...song, key: k }); }}>{keyName({ key: k, minor: song.minor })}</button>)}</div>
        </section>
      )}

      {step === "Chords" && (
        <section>
          <h2>Start with a trip somebody's taken before</h2>
          <div className="bench-trips">{PROGRESSIONS[song.minor ? "minor" : "major"].map((p) => (
            <button key={p.name} aria-pressed={p.chords.every((c, i) => c === song.chords[i])} onClick={() => { dispatch({ type: "chords", chords: p.chords }); if (!playing) start(); }}>
              <b>{p.name}</b><span>{p.chords.map((c) => chordName(song, c)).join("  ")}</span><small>{p.feels}</small>
            </button>))}</div>
          <h2>Then change any bar</h2>
          <div className="bench-grid is-bars" role="group" aria-label="Bar">{song.chords.map((c, i) => <button key={i} aria-pressed={bar === i} aria-label={`Bar ${String(i + 1)}, ${chordName(song, c)}`} onClick={() => { setBar(bar === i ? null : i); strum(c); }}>{chordName(song, c)}<small>{PULLS[pullOf(song.minor, c)]}</small></button>)}</div>
          {bar !== null && <div className="bench-grid is-chords" role="group" aria-label={`Chord for bar ${String(bar + 1)}`}>{chordsIn(song.minor).map((c) => <button key={c} className={`is-${pullOf(song.minor, c)}`} aria-pressed={song.chords[bar] === c} onClick={() => { dispatch({ type: "chord", bar, chord: c }); strum(c); }}>{chordName(song, c)}<small>{PULLS[pullOf(song.minor, c)]}</small></button>)}</div>}
        </section>
      )}

      {step === "Beat" && (
        <section>
          <h2>Eight beats, over and over</h2>
          <div className="bench-steps" role="group" aria-label="Beats">{song.beat.steps.map((s, i) => <button key={i} className={`is-${s}${playing && phrase % 8 === i ? " is-now" : ""}`} aria-label={`Beat ${String(i + 1)}, ${s}`} onClick={() => { dispatch({ type: "stress", at: i }); }}><i /><span>{i + 1}</span></button>)}</div>
          <Choice name="Down beat" options={(["boom", "stomp", "clap", "block"] as const).map((d) => [{ boom: "Drum", stomp: "Stomp", clap: "Clap", block: "Wood block" }[d], song.beat.down === d])}
            onPick={(i) => { const down = (["boom", "stomp", "clap", "block"] as const)[i] ?? "boom"; dispatch({ type: "beat", to: { down } }); if (!playing) sound().hand({ part: "boom", long: 0.2, loud: 1, sound: down }); }} />
          <Choice name="Between beats" options={(["both", "brush", "strum", "nothing"] as const).map((x) => [{ both: "Both", brush: "Brush", strum: "Strum", nothing: "Nothing" }[x], song.beat.between === x])} onPick={(i) => { dispatch({ type: "beat", to: { between: (["both", "brush", "strum", "nothing"] as const)[i] ?? "both" } }); }} />
          <Choice name="Bass" options={(["alternate", "home", "none"] as const).map((x) => [{ alternate: "Two notes", home: "One note", none: "None" }[x], song.beat.bass === x])} onPick={(i) => { dispatch({ type: "beat", to: { bass: (["alternate", "home", "none"] as const)[i] ?? "alternate" } }); }} />
          <label className="bench-tick"><input type="checkbox" checked={song.beat.run} onChange={(e) => { dispatch({ type: "beat", to: { run: e.target.checked } }); }} /> A little run at the end of the phrase</label>
          <Tempo bpm={song.bpm} onPick={(bpm) => { dispatch({ type: "bpm", bpm }); }} />
        </section>
      )}

      {step === "Melody" && (
        <section>
          {one !== undefined && !recording ? (
            <div className="bench-row"><button onClick={() => { dispatch({ type: "nudge", up: 1 }); sound().hand({ part: "melody", pitch: pitchOf(song, Math.min(TOP, one.step + 1)), long: 0.35, loud: 1 }); }}>Up</button><button onClick={() => { dispatch({ type: "nudge", up: -1 }); sound().hand({ part: "melody", pitch: pitchOf(song, Math.max(0, one.step - 1)), long: 0.35, loud: 1 }); }}>Down</button><button onClick={() => { dispatch({ type: "remove" }); }}>Take out</button><button onClick={() => { dispatch({ type: "pick", at: null }); }}>Done</button></div>
          ) : (
            <div className="bench-row">
              {recording ? <button className="is-main" onClick={stop}>Stop recording</button> : <button className="is-main" onClick={() => { record(true); }}>{song.melody.length === 0 ? "Record" : "Record again"}</button>}
              {!recording && song.melody.length > 0 && <button onClick={() => { record(false); }}>Add to it</button>}
              {!recording && <button onClick={() => { dispatch({ type: "idea" }); if (!playing) start(); }}>Give me an idea</button>}
            </div>
          )}
          <div className="bench-pads" role="group" aria-label="Pads">{pads.map((s, i) => (
            <button key={s} className={playing && beat >= 0 && inChord(chordNow, s) ? "is-safe" : undefined}
              onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); press(`p${String(e.pointerId)}`, s); }}
              onPointerUp={(e) => { letGo(`p${String(e.pointerId)}`); }} onPointerCancel={(e) => { letGo(`p${String(e.pointerId)}`); }}
              onClick={(e) => { if (e.detail === 0) { press("k", s); letGo("k"); } }}>{noteName(song, s)}<small>{s >= 7 ? "high" : i === 0 ? "home" : ""}</small></button>))}</div>
          <Choice name="Notes" options={[["Five that always fit", easy], ["The whole scale", !easy]]} onPick={(i) => { setEasy(i === 0); }} />
        </section>
      )}

      {step === "Clean up" && (
        <section>
          {one !== undefined ? (
            <div className="bench-row">{([["Earlier", -1], ["Later", 1]] as const).map(([word, way]) => <button key={word} onClick={() => { dispatch({ type: "nudge", later: way * (song.tidy.grid || 0.25) }); }}>{word}</button>)}<button onClick={() => { dispatch({ type: "remove" }); }}>Take out</button><button onClick={() => { dispatch({ type: "pick", at: null }); }}>Done</button></div>
          ) : <>
            <Choice name="Snap to" options={([0, 1, 0.5, 0.25] as const).map((g) => [{ 0: "As played", 1: "Beats", 0.5: "Half beats", 0.25: "Quarters" }[g], song.tidy.grid === g])} onPick={(i) => { dispatch({ type: "tidy", to: { grid: ([0, 1, 0.5, 0.25] as const)[i] ?? 0 } }); if (!playing) start(); }} />
            {song.tidy.grid !== 0 && <>
              <Choice name="How far" options={[["Right on it", song.tidy.tight], ["Halfway, keeps some swing", !song.tidy.tight]]} onPick={(i) => { dispatch({ type: "tidy", to: { tight: i === 0 } }); }} />
              <label className="bench-tick"><input type="checkbox" checked={song.tidy.fit} onChange={(e) => { dispatch({ type: "tidy", to: { fit: e.target.checked } }); }} /> Move strong notes onto the chord</label>
            </>}
          </>}
        </section>
      )}

      {step === "Loop" && (
        <section>
          <div className="bench-slots">{song.slots.map((slot, i) => (
            <label key={i} className={playing && slotNow === i ? "is-now" : undefined}><span>Beats {PHRASE * i + 1} to {PHRASE * (i + 1)}</span>
              <select value={slot} onChange={(e) => { const to = (["tune", "home", "high", "band"] as const).find((x) => x === e.target.value); if (to !== undefined) dispatch({ type: "slot", at: i, slot: to }); }}>{(["tune", "home", "high", "band"] satisfies Slot[]).map((x) => <option key={x} value={x}>{SLOT_NAMES[x]}</option>)}</select>
            </label>))}</div>
          <Tempo bpm={song.bpm} onPick={(bpm) => { dispatch({ type: "bpm", bpm }); }} />
          <SaveAs song={song} saved={saved} say={note} onSay={setNote} onSaved={() => { setSaved(savedSongs()); }} />
        </section>
      )}
      {(step === "Key" || step === "Loop") && saved.length > 0 && (
        <section>
          <h2>Your tunes</h2>
          <ul>{saved.map((s) => <SavedTune key={s.name} name={s.name} about={`${keyName(s.song)} ${s.song.minor ? "minor" : "major"}, ${s.song.chords.map((c) => chordName(s.song, c)).join(" ")}`} onOpen={() => { dispatch({ type: "open", song: s.song }); setNote(`${s.name} is open.`); if (step !== "Loop") dispatch({ type: "go", step: "Loop" }); }} onDelete={() => { deleteSong(s.name); setSaved(savedSongs()); }} />)}</ul>
        </section>
      )}

      <footer>
        <button className="bench-play" onClick={playing ? stop : () => { start(); }}>{playing ? "Stop" : "Play"}</button>
        <button disabled={b.past.length === 0} onClick={() => { dispatch({ type: "undo" }); }}>Undo</button>
        {next !== undefined && <button className="is-main" onClick={() => { if (recording) stop(); dispatch({ type: "go", step: next }); window.scrollTo(0, 0); }}>Next: {next}</button>}
      </footer>
    </main>
  );
}

function Choice({ name, options, onPick }: { name: string; options: readonly (readonly [string, boolean])[]; onPick: (i: number) => void }) {
  return <div className="bench-choice"><h2>{name}</h2><div className="bench-row" role="group" aria-label={name}>{options.map(([word, on], i) => <button key={word} aria-pressed={on} onClick={() => { onPick(i); }}>{word}</button>)}</div></div>;
}
function Tempo({ bpm, onPick }: { bpm: number; onPick: (bpm: number) => void }) {
  const [low, high] = TEMPO.comfortable;
  return <label className="bench-tempo"><span>Tempo <output>{bpm}</output> beats a minute, {bpm < low ? "easy going" : bpm > high ? "fast for dancers" : "comfortable"}</span><input type="range" min={TEMPO.least} max={TEMPO.most} value={bpm} onChange={(e) => { onPick(Number(e.target.value)); }} /></label>;
}
function SaveAs({ song, saved, say, onSay, onSaved }: { song: Song; saved: readonly { readonly name: string }[]; say: string; onSay: (say: string) => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const as = name.trim();
  const over = saved.some((s) => s.name === as);
  return (
    <form className="bench-save" onSubmit={(e) => { e.preventDefault(); if (as === "") return; if (saveSong(as, song)) { onSay(`${as} is saved on this device.`); onSaved(); } else onSay("This browser wouldn't keep it. Private windows often don't."); }}>
      <label>Name your tune<input value={name} maxLength={40} autoComplete="off" onChange={(e) => { setName(e.target.value); }} /></label>
      <button type="submit" className="is-main" disabled={as === ""}>{over ? "Save over it" : "Save"}</button>
      <p role="status">{say}</p>
    </form>
  );
}
function SavedTune({ name, about, onOpen, onDelete }: { name: string; about: string; onOpen: () => void; onDelete: () => void }) {
  const [sure, setSure] = useState(false);
  return <li><span><b>{name}</b><small>{about}</small></span>{sure ? <><button onClick={onDelete}>Delete it</button><button onClick={() => { setSure(false); }}>Keep it</button></> : <><button onClick={onOpen}>Open</button><button onClick={() => { setSure(true); }}>Delete</button></>}</li>;
}
