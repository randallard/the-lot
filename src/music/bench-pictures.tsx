/**
 * 🧪 What's at the top of `#music`, one for each step (2026-12-29): the keys in a ring, the four bars, the eight beats, the strings (to play,
 * and to clean up), and the record. Each is also what's tapped, so there's nothing to match up with something further down.
 */
import { useRef } from "react";
import { asHeard } from "./bench";
import { PULLS } from "./bench-words";
import { BAR, chordName, chordsFor, cleaned, inChord, keyName, noteName, PHRASE, phraseNotes, pitchOf, pullOf, WHOLE, type Song, type Stress } from "./song";

const percent = (part: number): string => `${String(100 * part)}%`;
const at = (degrees: number, r: number): readonly [number, number] => [r * Math.sin((degrees * Math.PI) / 180), -r * Math.cos((degrees * Math.PI) / 180)];
const arc = (from: number, to: number, r: number): string => { const [x, y] = at(from, r); const [u, v] = at(to, r); return `M${x.toFixed(2)} ${y.toFixed(2)}A${String(r)} ${String(r)} 0 ${to - from > 180 ? "1" : "0"} 1 ${u.toFixed(2)} ${v.toFixed(2)}`; };

/** Round by fifths, C at the top, so each key's neighbours are the two it shares the most notes with. */
export function KeyRing({ song, onKey, onMode }: { song: Song; onKey: (key: number) => void; onMode: (minor: boolean) => void }) {
  return (
    <div className="bench-ring" role="group" aria-label="Key">
      {Array.from({ length: 12 }, (_, i) => {
        const key = (7 * i) % 12;
        const [x, y] = at(30 * i, 41.5);
        return <button key={key} aria-pressed={song.key === key} style={{ left: percent(0.5 + x / 100), top: percent(0.5 + y / 100) }} onClick={() => { onKey(key); }}>{keyName({ key, minor: song.minor })}</button>;
      })}
      <div className="bench-home">
        <strong>{keyName(song)}</strong>
        <div className="bench-choice" role="group" aria-label="Mood"><button aria-pressed={!song.minor} onClick={() => { onMode(false); }}>Major</button><button aria-pressed={song.minor} onClick={() => { onMode(true); }}>Minor</button></div>
      </div>
    </div>
  );
}

export function Bars({ song, bar, now, onBar }: { song: Song; bar: number; now: number | null; onBar: (bar: number) => void }) {
  return (
    <div className="bench-bars" role="group" aria-label="Bars">
      {song.chords.map((c, i) => <button key={i} className={`is-${pullOf(song.minor, c)}`} aria-pressed={bar === i} aria-label={`Bar ${String(i + 1)}, ${chordName(song, c)}`} onClick={() => { onBar(i); }}><b>{chordName(song, c)}</b>{PULLS[pullOf(song.minor, c)]}</button>)}
      {now !== null && <div className="bench-head" />}
    </div>
  );
}

/** A dancer's eight steps: a big one's strong, a small one's soft, and an empty one's silent. */
export function Feet({ steps, now, onStep }: { steps: readonly Stress[]; now: number | null; onStep: (at: number) => void }) {
  return <div className="bench-feet" role="group" aria-label="Beats">{steps.map((s, i) => <button key={i} className={`is-${s}${now !== null && now % 8 === i ? " is-now" : ""}`} aria-label={`Beat ${String(i + 1)}, ${s}`} onClick={() => { onStep(i); }}><i /><span>{i + 1}</span></button>)}</div>;
}

export interface StringsProps {
  readonly song: Song;
  /** The steps of the scale there's a string for, lowest first. */
  readonly rows: readonly number[];
  readonly now: number | null;
  readonly count: number | null;
  readonly chord: number;
  readonly recording: boolean;
  readonly picked: number | null;
  /** Either it's played, by any number of fingers... */
  readonly onPress?: (finger: string, step: number) => void;
  readonly onLetGo?: (finger: string) => void;
  /** ...or its notes are picked: which, and the string it's on, or neither. */
  readonly onPick?: (at: number | null, step: number | null) => void;
}
/** The strings run along the picture, so a note's put down right where it was played. */
export function Strings({ song, rows, now, count, chord, recording, picked, onPress, onLetGo, onPick }: StringsProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const underRef = useRef(new Map<number, number>());
  const n = rows.length;
  /** Which string a step is on, or how far between two it falls. */
  const row = (step: number): number => { const over = rows.findIndex((r) => r >= step); if (over < 0) return n - 1; const [hi, lo] = [rows[over] ?? 0, rows[over - 1] ?? 0]; return over === 0 || hi === step ? over : over - (hi - step) / (hi - lo); };
  const bottom = (step: number) => percent((row(step) + 0.5) / n);
  const under = (y: number): number => { const box = boxRef.current?.getBoundingClientRect(); return box === undefined ? 0 : Math.min(n - 1, Math.max(0, Math.floor((1 - (y - box.top) / box.height) * n))); };
  const pluck = (finger: number, i: number) => {
    const step = rows[i];
    if (step === undefined) return;
    underRef.current.set(finger, i);
    onPress?.(String(finger), step);
    const line = boxRef.current?.querySelectorAll(".bench-string i")[i];
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) line?.animate([{ transform: "translateY(3px)" }, { transform: "translateY(-3px)" }, { transform: "translateY(1.5px)" }, { transform: "translateY(-1px)" }, { transform: "none" }], 240);
  };
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const lane = e.currentTarget.querySelector(".bench-lane")?.getBoundingClientRect();
    if (lane === undefined) return;
    const x = ((e.clientX - lane.left) / lane.width) * PHRASE;
    const y = (1 - (e.clientY - lane.top) / lane.height) * n - 0.5;
    // Whichever's nearest a thumb: a beat across counts as much as two strings.
    const [best] = song.melody.map((m, i) => { const h = asHeard(song, m); return { i, step: h.step, d: Math.hypot(Math.max(h.beat - x, 0, x - h.beat - h.long), (y - row(h.step)) / 2) }; }).sort((p, q) => p.d - q.d);
    if (best === undefined || best.d > 1.2 || best.i === picked) onPick?.(null, null); else onPick?.(best.i, best.step);
  };
  const heard = cleaned(song);
  const one = picked === null ? undefined : song.melody[picked];
  const lit = one === undefined ? undefined : asHeard(song, one).beat;
  const pull = pullOf(song.minor, chord);
  const moved = onPick !== undefined && song.tidy.grid !== 0;
  return (
    <div ref={boxRef} className={`bench-strings${onPress ? " is-played" : ""}${recording ? " is-recording" : ""}`} style={{ "--rows": n } as React.CSSProperties /* cast: a custom property, which `CSSProperties` doesn't list (ADR-0071) */}
      onPointerDown={(e) => { if (onPress === undefined) { pick(e); return; } e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); pluck(e.pointerId, under(e.clientY)); }}
      onPointerMove={(e) => { const was = underRef.current.get(e.pointerId); const to = under(e.clientY); if (was === undefined || was === to) return; onLetGo?.(String(e.pointerId)); pluck(e.pointerId, to); }}
      onPointerUp={(e) => { underRef.current.delete(e.pointerId); onLetGo?.(String(e.pointerId)); }}
      onPointerCancel={(e) => { underRef.current.delete(e.pointerId); onLetGo?.(String(e.pointerId)); }}>
      <div className="bench-lane">
        {song.chords.map((c, i) => <div key={i} className={`bench-back is-${pullOf(song.minor, c)}`} style={{ left: percent(i / 4) }}>{chordName(song, c)}</div>)}
      </div>
      {rows.map((s, i) => {
        const fits = inChord(chord, s);
        const line = <><span className={fits ? `is-${pull}` : undefined}>{noteName(song, s)}</span><i className={fits ? "is-fit" : undefined} /></>;
        const style = { bottom: percent(i / n), height: percent(1 / n) };
        return onPress === undefined ? <div key={s} className="bench-string" style={style}>{line}</div>
          : <button key={s} className="bench-string" style={style} aria-label={`${noteName(song, s)}${s >= 7 ? ", high" : ""}`} onClick={(e) => { if (e.detail === 0) { pluck(-1, i); onLetGo?.("-1"); } }}>{line}</button>;
      })}
      <div className="bench-lane is-over">
        {moved && song.melody.map((m, i) => <b key={`was-${String(i)}`} className="was" style={{ left: percent(m.beat / PHRASE), width: percent(m.long / PHRASE), bottom: bottom(m.step) }} />)}
        {heard.map((m) => <b key={m.beat} className={`${lit === m.beat ? "is-picked" : ""}${now !== null && !recording && now + 0.99 >= m.beat && now < m.beat + m.long ? " is-now" : ""}`} style={{ left: percent(m.beat / PHRASE), width: percent(m.long / PHRASE), bottom: bottom(m.step) }} />)}
        {now !== null && <div className="bench-head" />}
      </div>
      {count !== null && <strong className="bench-count">{count}</strong>}
    </div>
  );
}

/** The whole tune, cut: once round is 64 beats, from the top. The chords are the rim, and the melody's the groove. */
export function Disc({ song, name, playing }: { song: Song; name: string; playing: boolean }) {
  const turn = (beat: number) => (360 * beat) / WHOLE;
  const low = pitchOf(song, 0);
  const title = name === "" ? "Your tune" : name;
  return (
    <svg className={`bench-disc${playing ? " is-playing" : ""}`} viewBox="-150 -156 300 306" role="img" aria-label={`${title}, four phrases of 16 beats in ${keyName(song)} ${song.minor ? "minor" : "major"}`}>
      <g className="bench-turning">
        <circle className="vinyl" r="148" />
        {[62, 74, 86, 98, 110, 122].map((r) => <circle key={r} className="groove" r={r} />)}
        {song.slots.map((slot, k) => (
          <g key={k}>
            {chordsFor(song, slot).map((c, i) => <path key={i} className={`rim is-${pullOf(song.minor, c)}`} d={arc(turn(PHRASE * k + BAR * i) + (i === 0 ? 1.6 : 0.5), turn(PHRASE * k + BAR * (i + 1)) - (i === 3 ? 1.6 : 0.5), 138)} />)}
            {phraseNotes(song, slot).filter((m) => m.part === "melody").map((m) => <path key={m.beat} className="note" d={arc(turn(PHRASE * k + m.beat), turn(PHRASE * k + m.beat + Math.max(0.3, m.long * 0.9)), 62 + 2.1 * ((m.pitch ?? low) - low))} />)}
          </g>
        ))}
      </g>
      <circle className="label" r="54" />
      <text className="title" y="-14" style={{ fontSize: Math.min(17, 150 / title.length) }}>{title}</text>
      <text y="24">{keyName(song)} {song.minor ? "minor" : "major"}</text>
      <text y="38">Tempo {song.bpm}</text>
      <circle className="hole" r="5" />
      <path className="needle" d="M-7 -156h14l-7 13z" />
    </svg>
  );
}
