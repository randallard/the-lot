/**
 * 🧪 `#music` (2026-12-29): make a tune for the squares, a step at a time. The picture at the top is what's worked on (`bench-pictures.tsx`):
 * a ring of keys, then bars of chords, then strings to play, then a record. Colour only ever says what a chord does: gold is home, blue
 * is away, red wants to go home. Everything's heard as soon as it's chosen.
 */
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import { NEW_BENCH, reduceBench, STEPS } from "./bench";
import { coach, PULLS, SLOT_NAMES } from "./bench-words";
import { TEMPO } from "./beat-clock";
import { byHand, share, strikeUp, type Band } from "./player";
import { asText, deleteSong, saveSong, savedSongs } from "./saved-songs";
import { Bars, Disc, Feet, KeyRing, Strings } from "./bench-pictures";
import { BAR, chimeOf, chordName, chordsIn, inMode, keyName, padsOf, PHRASE, phraseNotes, pitchOf, PROGRESSIONS, pullOf, tapOf, TOP, WHOLE, wholeNotes, type Song } from "./song";
import { goingRound, type Note } from "./tune";
import { AskRyan } from "../guide/AskRyan";
import "./bench.css";

/** Beats counted in before recording. */
const LEAD = 4;
const COUNT: readonly Note[] = Array.from({ length: LEAD }, (_, beat) => ({ beat, part: "boom", long: 0.1, loud: beat === 0 ? 1 : 0.8, sound: "block" }));
/** Every step of the scale there is to land on, for looking at notes rather than playing them. */
const EVERY = Array.from({ length: TOP + 1 }, (_, i) => i);
const SLOT_KINDS = ["tune", "home", "high", "band"] as const;
interface Sound { readonly ctx: AudioContext; readonly hand: ReturnType<typeof byHand> }

export function BenchScene() {
  const [b, dispatch] = useReducer(reduceBench, NEW_BENCH);
  const { song, step, recording } = b;
  const [playing, setPlaying] = useState(false);
  /** Whole beats since the tune began: less than 0 while it's being counted in. */
  const [beat, setBeat] = useState(0);
  const [bar, setBar] = useState(0);
  const [easy, setEasy] = useState(true);
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(savedSongs);
  const [asking, setAsking] = useState(false);
  /** Whether the tune's been copied: null before it's asked for, empty once it has, or the text itself if the browser wouldn't. */
  const [sent, setSent] = useState<string | null>(null);
  const soundRef = useRef<Sound | null>(null);
  const bandRef = useRef<Band | null>(null);
  const leadRef = useRef(0);
  const pictureRef = useRef<HTMLDivElement>(null);
  /** Strings being held, by finger: which, and since what beat. */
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
    const on = Math.max(0, now);
    pictureRef.current?.style.setProperty("--at", String((on % PHRASE) / PHRASE));
    pictureRef.current?.style.setProperty("--turn", `${String((360 * (on % WHOLE)) / WHOLE)}deg`);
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
  const ring = (notes: readonly Note[]) => { if (!playing) for (const n of notes) sound().hand(n, n.beat); };
  const chime = (s: Song) => { ring(chimeOf(s)); };
  const strum = (chord: number) => { ring(tapOf(song, chord)); };
  const record = (fresh: boolean) => { heldRef.current.clear(); dispatch({ type: "record", fresh }); start(LEAD); };

  const phrase = Math.max(0, beat) % PHRASE;
  const now = playing && beat >= 0 ? phrase : null;
  const chordNow = song.chords[Math.floor(phrase / BAR)] ?? 0;
  const next = STEPS[STEPS.indexOf(step) + 1];
  const one = b.picked === null ? undefined : song.melody[b.picked];
  const pluck = (s: number) => { sound().hand({ part: "melody", pitch: pitchOf(song, s), long: 0.35, loud: 1 }); };
  const nudge = (by: { readonly up?: number; readonly later?: number }) => { dispatch({ type: "nudge", ...by }); if (one !== undefined) pluck(Math.min(TOP, Math.max(0, one.step + (by.up ?? 0)))); };
  const copy = async () => {
    const text = asText(name.trim(), song, playing ? Math.max(0, at()) % WHOLE : null);
    try { await navigator.clipboard.writeText(text); setSent(""); } catch { setSent(text); }
  };
  const setChord = (chord: number) => { dispatch({ type: "chord", bar, chord }); strum(chord); };

  return (<>
    {/* Not in the page itself, whose buttons have a look of their own. */}
    {asking && <AskRyan here={{ page: "music", calls: [], set: [`step ${step}`, `key ${keyName(song)} ${song.minor ? "minor" : "major"}`, `chords ${song.chords.map((c) => chordName(song, c)).join(" ")}`, `${String(song.bpm)} beats a minute`] }} onClose={() => { setAsking(false); }} />}
    <main className="bench">
      <nav aria-label="Steps">{STEPS.map((s) => <button key={s} aria-current={s === step ? "step" : undefined} onClick={() => { if (recording) stop(); dispatch({ type: "go", step: s }); }}>{s}</button>)}</nav>

      <div className="bench-picture" ref={pictureRef}>
        {step === "Key" && <KeyRing song={song} onKey={(k) => { dispatch({ type: "key", key: k }); chime({ ...song, key: k }); }} onMode={(minor) => { dispatch({ type: "mode", minor }); chime(inMode(song, minor)); }} />}
        {step === "Chords" && <Bars song={song} bar={bar} now={now} onBar={(i) => { setBar(i); strum(song.chords[i] ?? 0); }} />}
        {step === "Beat" && <Feet steps={song.beat.steps} now={now} onStep={(at) => { dispatch({ type: "stress", at }); }} />}
        {step === "Melody" && <Strings song={song} rows={pads} now={now} count={recording && beat < 0 ? -beat : null} chord={chordNow} recording={recording} picked={null} onPress={press} onLetGo={letGo} />}
        {step === "Clean up" && <Strings song={song} rows={EVERY} now={now} count={null} chord={chordNow} recording={false} picked={b.picked} onPick={(i, s) => { dispatch({ type: "pick", at: i }); if (s !== null) pluck(s); }} />}
        {whole && <Disc song={song} name={name.trim()} playing={playing} />}
      </div>
      <p className="bench-coach" role="status">{coach(b)}</p>
      <button className="bench-ask" onClick={() => { if (recording) stop(); setAsking(true); }}>Ask NPC Ryan</button>

      {step === "Chords" && (
        <section>
          <h2>Bar {bar + 1}</h2>
          <div className="bench-chords" role="group" aria-label={`Chord for bar ${String(bar + 1)}`}>{chordsIn(song.minor).map((c) => <button key={c} className={`is-${pullOf(song.minor, c)}`} aria-pressed={song.chords[bar] === c} onClick={() => { setChord(c); }}><b>{chordName(song, c)}</b>{PULLS[pullOf(song.minor, c)]}</button>)}</div>
          <h2>Or all four bars at once</h2>
          <div className="bench-trips">{PROGRESSIONS[song.minor ? "minor" : "major"].map((p) => (
            <button key={p.name} aria-pressed={p.chords.every((c, i) => c === song.chords[i])} onClick={() => { dispatch({ type: "chords", chords: p.chords }); if (!playing) start(); }}>
              <b>{p.name}</b><span>{p.chords.map((c, i) => <i key={i} className={`is-${pullOf(song.minor, c)}`}>{chordName(song, c)}</i>)}</span><small>{p.feels}</small>
            </button>))}</div>
        </section>
      )}

      {step === "Beat" && (
        <section>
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
          <div className="bench-acts">
            {recording ? <button className="bench-record is-on" onClick={stop}><i />Stop recording</button> : <button className="bench-record" onClick={() => { record(true); }}><i />{song.melody.length === 0 ? "Record" : "Record again"}</button>}
            {!recording && song.melody.length > 0 && <button onClick={() => { record(false); }}>Add to it</button>}
            {!recording && <button onClick={() => { dispatch({ type: "idea" }); if (!playing) start(); }}>Suggest one</button>}
          </div>
          <Choice name="Strings" options={[["Five that always fit", easy], ["The whole scale", !easy]]} onPick={(i) => { setEasy(i === 0); }} />
        </section>
      )}

      {step === "Clean up" && (
        <section>
          {one !== undefined ? (
            <div className="bench-acts is-five">
              <button onClick={() => { nudge({ later: -(song.tidy.grid || 0.25) }); }}>Earlier</button><button onClick={() => { nudge({ later: song.tidy.grid || 0.25 }); }}>Later</button>
              <button onClick={() => { nudge({ up: 1 }); }}>Up</button><button onClick={() => { nudge({ up: -1 }); }}>Down</button><button onClick={() => { dispatch({ type: "remove" }); }}>Take out</button>
            </div>
          ) : song.melody.length > 0 && <>
            <Choice name="Snap to" options={([0, 1, 0.5, 0.25] as const).map((g) => [{ 0: "As played", 1: "Beats", 0.5: "Half beats", 0.25: "Quarters" }[g], song.tidy.grid === g])} onPick={(i) => { dispatch({ type: "tidy", to: { grid: ([0, 1, 0.5, 0.25] as const)[i] ?? 0 } }); if (!playing) start(); }} />
            {song.tidy.grid !== 0 && <>
              <Choice name="How far" options={[["Right on it", song.tidy.tight], ["Halfway, keeps some swing", !song.tidy.tight]]} onPick={(i) => { dispatch({ type: "tidy", to: { tight: i === 0 } }); }} />
              <label className="bench-tick"><input type="checkbox" checked={song.tidy.fit} onChange={(e) => { dispatch({ type: "tidy", to: { fit: e.target.checked } }); }} /> Move strong notes onto the chord</label>
            </>}
          </>}
        </section>
      )}

      {whole && (
        <section>
          <div className="bench-slots">{song.slots.map((slot, i) => (
            <label key={i} className={playing && Math.floor((Math.max(0, beat) % WHOLE) / PHRASE) === i ? "is-now" : undefined}>{["First", "Second", "Third", "Last"][i]} quarter
              <select value={slot} onChange={(e) => { const to = SLOT_KINDS.find((x) => x === e.target.value); if (to !== undefined) dispatch({ type: "slot", at: i, slot: to }); }}>{SLOT_KINDS.map((x) => <option key={x} value={x}>{SLOT_NAMES[x]}</option>)}</select>
            </label>))}</div>
          <Tempo bpm={song.bpm} onPick={(bpm) => { dispatch({ type: "bpm", bpm }); }} />
          <form className="bench-save" onSubmit={(e) => {
            e.preventDefault();
            const as = name.trim();
            if (as === "") return;
            if (saveSong(as, song)) { setNote(`${as} is saved on this device.`); setSaved(savedSongs()); } else setNote("This browser wouldn't keep it. Private windows often don't.");
          }}>
            <label>Name your tune<input value={name} maxLength={28} autoComplete="off" onChange={(e) => { setName(e.target.value); }} /></label>
            <button type="submit" className="is-main" disabled={name.trim() === ""}>{saved.some((s) => s.name === name.trim()) ? "Save over it" : "Save"}</button>
            <p role="status">{note}</p>
          </form>
          <div className="bench-send">
            <button onClick={() => { void copy(); }}>Copy this tune to send</button>
            <p role="status">{sent === null ? "Does something sound wrong? Tap this just after you hear it, then paste it in a message." : sent === "" ? "Copied. Now paste it in a message." : "This browser wouldn't copy it. Hold the text to select it all, and copy it yourself."}</p>
            {sent !== null && sent !== "" && <textarea aria-label="Your tune as text" readOnly rows={4} value={sent} onFocus={(e) => { e.target.select(); }} />}
          </div>
        </section>
      )}
      {(step === "Key" || whole) && saved.length > 0 && (
        <section>
          <h2>Your tunes</h2>
          <ul>{saved.map((s) => <SavedTune key={s.name} name={s.name} about={`${keyName(s.song)} ${s.song.minor ? "minor" : "major"}: ${s.song.chords.map((c) => chordName(s.song, c)).join(" ")}`} onOpen={() => { dispatch({ type: "open", song: s.song }); setName(s.name); setNote(""); if (!whole) dispatch({ type: "go", step: "Loop" }); window.scrollTo(0, 0); }} onDelete={() => { deleteSong(s.name); setSaved(savedSongs()); }} />)}</ul>
        </section>
      )}

      <footer>
        <button className="bench-play" aria-label={playing ? "Stop" : "Play"} onClick={playing ? stop : () => { start(); }}><svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true">{playing ? <rect x="4" y="4" width="12" height="12" /> : <path d="M5 2.5v15l12.5-7.5z" />}</svg></button>
        <button disabled={b.past.length === 0} onClick={() => { if (recording) stop(); dispatch({ type: "undo" }); }}>Undo</button>
        {next !== undefined && <button className="is-main" onClick={() => { if (recording) stop(); dispatch({ type: "go", step: next }); window.scrollTo(0, 0); }}>Next: {next}</button>}
      </footer>
    </main>
  </>);
}

function Choice({ name, options, onPick }: { name: string; options: readonly (readonly [string, boolean])[]; onPick: (i: number) => void }) {
  return <><h2>{name}</h2><div className="bench-choice" role="group" aria-label={name}>{options.map(([word, on], i) => <button key={word} aria-pressed={on} onClick={() => { onPick(i); }}>{word}</button>)}</div></>;
}
function Tempo({ bpm, onPick }: { bpm: number; onPick: (bpm: number) => void }) {
  const [low, high] = TEMPO.comfortable;
  return <label className="bench-tempo"><span>Tempo <output>{bpm}</output> beats a minute, {bpm < low ? "easy going" : bpm > high ? "fast for dancers" : "comfortable"}</span><input type="range" min={TEMPO.least} max={TEMPO.most} value={bpm} onChange={(e) => { onPick(Number(e.target.value)); }} /></label>;
}
function SavedTune({ name, about, onOpen, onDelete }: { name: string; about: string; onOpen: () => void; onDelete: () => void }) {
  const [sure, setSure] = useState(false);
  return <li><span><b>{name}</b><small>{about}</small></span>{sure ? <><button onClick={onDelete}>Delete it</button><button onClick={() => { setSure(false); }}>Keep it</button></> : <><button onClick={onOpen}>Open</button><button onClick={() => { setSure(true); }}>Delete</button></>}</li>;
}
