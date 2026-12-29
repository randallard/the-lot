/**
 * 🧪 Picking the music (2026-12-29). Every tune is drawn, not only named: gold where it's home, blue where it's away and red where it
 * wants to go home, as on the bench, with the melody over it. A tap plays one, and the squares dance to it from the next beat.
 */
import { useEffect, useRef } from "react";
import { TEMPO } from "../music/beat-clock";
import { keyName } from "../music/song";
import { howFast, type Tune } from "./floor-music";
import type { FloorBand } from "./use-band";
import "./music-sheet.css";

const HIGH = 44;
/** The tune's whole length across, and as much of the picture up as its melody needs. */
function TunePicture({ tune, through }: { tune: Tune; /** How far through it the band is, if it's playing this. */ through: (() => number) | null }) {
  const headRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (through === null) return;
    let id = requestAnimationFrame(function next() { headRef.current?.style.setProperty("left", `${String(100 * through())}%`); id = requestAnimationFrame(next); });
    return () => { cancelAnimationFrame(id); };
  }, [through]);
  const melody = tune.notes.flatMap((n) => (n.part === "melody" && n.pitch !== undefined ? [{ ...n, pitch: n.pitch }] : []));
  const low = Math.min(...melody.map((n) => n.pitch));
  const range = Math.max(12, Math.max(...melody.map((n) => n.pitch)) - low);
  return (
    <span className="tune-picture" aria-hidden="true">
      <svg viewBox={`0 0 ${String(tune.beats)} ${String(HIGH)}`} preserveAspectRatio="none">
        {tune.bars.map((pull, i) => <rect key={i} className={`is-${pull}`} x={4 * i} y={0} width={4.05} height={HIGH} />)}
        {melody.map((n, i) => <rect key={i} className="is-note" x={n.beat} y={HIGH - 8 - ((HIGH - 13) * (n.pitch - low)) / range} width={Math.max(0.4, n.long - 0.25)} height={4} />)}
      </svg>
      {through !== null && <span className="tune-head" ref={headRef} />}
    </span>
  );
}

export function MusicSheet({ band, onClose, onFindKey }: { band: FloorBand; onClose: () => void; onFindKey: () => void }) {
  const { tunes, tune, choice, playing } = band;
  const closeRef = useRef<HTMLButtonElement>(null);
  const { refresh } = band;
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => { closeRef.current?.focus(); refresh(); listRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" }); }, [refresh]);
  return (
    <div className="music-sheet" role="dialog" aria-label="Music" onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <header>
        <button className="music-play" onClick={() => { if (playing) band.stop(); else band.play(tune); }}>{playing ? "Stop the music" : `Play ${tune.name}`}</button>
        <button ref={closeRef} onClick={onClose}>Done</button>
      </header>
      <ul aria-label="Tunes" ref={listRef}>
        {tunes.map((t) => {
          const on = t.id === tune.id;
          return (
            <li key={t.id}>
              <button aria-pressed={on} onClick={() => { band.play(t); }}>
                <span className="tune-name"><b>{t.name}</b><small>{t.yours ? "Yours, in " : ""}{t.key}, {t.bpm}</small></span>
                <TunePicture tune={t} through={on && playing ? band.through : null} />
              </button>
            </li>
          );
        })}
        {/* In a tab of its own, so the floor's still here to come back to. */}
        <li><a className="tune-own" href="#music" target="_blank" rel="noreferrer" onClick={() => { band.stop(); }}>Make your own on the music bench</a></li>
      </ul>
      <div className="music-key">
        <label><span>Key</span>
          <select value={String(choice.key === "yours" && band.yours === null ? "own" : choice.key)} onChange={(e) => { const to = e.target.value; band.set({ key: to === "own" || to === "yours" ? to : Number(to) }); }}>
            <option value="own">Each tune's own</option>
            {band.yours !== null && <option value="yours">Yours, {keyName({ key: band.yours, minor: false })}</option>}
            {Array.from({ length: 12 }, (_, key) => <option key={key} value={key}>{keyName({ key, minor: false })}</option>)}
          </select>
        </label>
        <button onClick={onFindKey}>{band.yours === null ? "Find your key" : "Find it again"}</button>
      </div>
      <label className="music-tempo">
        <span>Tempo <output>{choice.bpm}</output>, {howFast(choice.bpm)}</span>
        <input type="range" min={TEMPO.least} max={TEMPO.most} step={1} value={choice.bpm} aria-valuetext={`${String(choice.bpm)} beats a minute, ${howFast(choice.bpm)}`} onChange={(e) => { band.set({ bpm: Number(e.target.value) }); }} />
      </label>
      <div className="music-levels">
        {([["rhythm", "Drum and bass"], ["melody", "Melody"]] as const).map(([part, name]) => (
          <label key={part}><span>{name}</span><input type="range" min={0} max={1} step={0.05} value={choice[part]} onChange={(e) => { band.set({ [part]: Number(e.target.value) }); }} /></label>
        ))}
      </div>
    </div>
  );
}

export const Notes = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor"><path d="M6 3.2 16 1v11.2a2.6 2.3 0 1 1-1.8-2.2V5.2L7.8 6.6v7.8A2.6 2.3 0 1 1 6 12.2Z" /></svg>
);
