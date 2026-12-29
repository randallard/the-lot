/**
 * 🧪 **Find your key** (2026-12-29): call for a bit, see which notes your voice settles on, and hear the band there. A voice leaves its mark
 * on a keyboard: the longer it's on a note, the higher the bar over it, and home turns gold, as it is on the bench.
 */
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { FloorBand } from "../dance/use-band";
import { useBand } from "../dance/use-band";
import { keyName } from "../music/song";
import { letGo } from "../voice/listen";
import { noteIn } from "./pitch";
import { ENOUGH, HIGH, keysFor, LOW, mostOn, settles, SILENT, sing, type Sung } from "./voice-key";
import "./key-finder.css";

/** Something to call, if nothing comes to mind. */
const PATTER = ["Heads square thru, four hands around, get there and settle down", "Swing thru, that's what you do, boys run when the swing is through", "Couples circulate, one place more, move along and across the floor", "Bend the line and hold on tight, pass thru and leave by the right", "Allemande left with the left hand, here we go, right and left grand"] as const;
/** How often it listens (ms), and for how long at a time (samples). */
const [EVERY, SAMPLES] = [40, 4096];
const nameOf = (key: number): string => keyName({ key: ((key % 12) + 12) % 12, minor: false });

/** The microphone as it is: what cleans it up for speech would spoil the note. */
const openPlain = async (): Promise<MediaStream> => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });

export function KeyFinder({ band, onClose }: { band: FloorBand; onClose: () => void }) {
  const [sung, setSung] = useState(SILENT);
  const [open, setOpen] = useState<MediaStream | null>(null);
  const [done, setDone] = useState(false);
  const [trouble, setTrouble] = useState(false);
  /** The key somebody's picked instead of the one it found. */
  const [other, setOther] = useState<number | null>(null);
  const [before] = useState(band.choice.key);
  const headRef = useRef<HTMLHeadingElement>(null);
  const goneRef = useRef(false);
  const { mic, stop } = band;
  useEffect(() => { goneRef.current = false; headRef.current?.focus(); return () => { goneRef.current = true; }; }, []);

  const begin = () => {
    // The band would be what it heard.
    stop();
    mic(true);
    setTrouble(false);
    setSung(SILENT);
    setDone(false);
    setOther(null);
    openPlain().then((stream) => { if (goneRef.current) letGo(stream); else setOpen(stream); }, () => { mic(false); if (!goneRef.current) setTrouble(true); });
  };
  const finish = () => { setOpen(null); setDone(true); };
  const hear = useEffectEvent((note: number | null, seconds: number) => {
    const next = sing(sung, note, seconds);
    setSung(next);
    if (next.voiced >= ENOUGH) finish();
  });
  useEffect(() => {
    if (open === null) return;
    const ctx = new AudioContext();
    void ctx.resume();
    const analyser = new AnalyserNode(ctx, { fftSize: SAMPLES });
    ctx.createMediaStreamSource(open).connect(analyser);
    const samples = new Float32Array(SAMPLES);
    let last = performance.now();
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const now = performance.now();
      hear(noteIn(samples, ctx.sampleRate), Math.min(0.2, (now - last) / 1000));
      last = now;
    }, EVERY);
    return () => { clearInterval(timer); letGo(open); void ctx.close(); mic(false); };
  }, [open, mic]);

  const [best, ...rest] = keysFor(sung);
  const key = other ?? best?.key ?? 0;
  const found = done && sung.voiced > 1;
  const tryKey = (k: number) => { setOther(k); if (band.playing) band.set({ key: k }); else band.playIn(k); };
  const leave = () => { band.set({ key: before }); onClose(); };
  return (
    <main className="key-finder" onKeyDown={(e) => { if (e.key === "Escape") leave(); }}>
      <h1 ref={headRef} tabIndex={-1}>{found ? (other === null || other === best?.key ? `${nameOf(key)} is your key` : `Trying ${nameOf(key)}`) : "Find your key"}</h1>
      <p className="key-says" role="status">{
        trouble ? "The microphone is blocked. Allow it for this page, then start again."
        : open !== null ? "Call it like patter, on whatever note comes easily. Say this, or your own:"
        : found ? (settles(sung) ? `Your voice settles on ${nameOf(mostOn(sung) ?? 0)}. ${mostOn(sung) !== null && ((mostOn(sung) ?? 0) - (best?.key ?? 0)) % 12 === 0 ? "In this key, that's home." : `That's one of the notes that go with ${nameOf(best?.key ?? 0)}.`} Play the band and call over it to be sure.` : `You talk your calls more than you chant them, so most keys will do. ${nameOf(best?.key ?? 0)} is the closest.`)
        : done ? "There wasn't enough to go by. Get a little closer to the phone, and start again."
        : "Call for a few seconds, the way you do over patter music. It listens for the notes your voice settles on, and finds the key that has them at home."
      }</p>
      {open !== null && <p className="key-patter">{PATTER[Math.min(PATTER.length - 1, Math.floor((sung.voiced / ENOUGH) * PATTER.length))]}</p>}
      <Keyboard sung={sung} home={found ? key : null} now={open === null ? null : sung.last} />
      {open !== null && <div className="key-enough" role="progressbar" aria-label="Heard so far" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((100 * sung.voiced) / ENOUGH)}><i style={{ width: `${String(Math.min(100, (100 * sung.voiced) / ENOUGH))}%` }} /></div>}
      {found && (
        <>
          <div className="key-choices" role="group" aria-label="Keys to try">
            {[best, ...rest.slice(0, 2)].map((k) => k !== undefined && <button key={k.key} aria-pressed={band.playing && key === k.key} onClick={() => { tryKey(k.key); }}><b>{nameOf(k.key)}</b><small>{k === best ? "fits best" : "fits too"}</small></button>)}
          </div>
          <div className="key-row">
            <button aria-label="Down a half step" onClick={() => { tryKey((key + 11) % 12); }}>Lower</button>
            <button onClick={() => { if (band.playing) stop(); else tryKey(key); }}>{band.playing ? "Stop the band" : `Play the band in ${nameOf(key)}`}</button>
            <button aria-label="Up a half step" onClick={() => { tryKey((key + 1) % 12); }}>Higher</button>
          </div>
        </>
      )}
      <footer>
        {found ? <button className="is-main" onClick={() => { band.keepKey(key); onClose(); }}>Use {nameOf(key)} for my music</button>
          : open !== null ? <button onClick={finish}>That's enough</button>
          : <button className="is-main" onClick={begin}>Start calling</button>}
        <div className="key-row">
          {found && <button onClick={begin}>Listen again</button>}
          <button onClick={leave}>{found ? "Leave it as it was" : "Not now"}</button>
        </div>
        {!found && open === null && <p>What you call stays on this device. It isn't recorded.</p>}
      </footer>
    </main>
  );
}

const BLACK: ReadonlySet<number> = new Set([1, 3, 6, 8, 10]);
/** White keys are all as wide as each other, and a black one sits over the join. */
const WHITES = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i).filter((n) => !BLACK.has(n % 12));
const middle = (note: number): number => { const at = WHITES.indexOf(note); return at >= 0 ? at + 0.5 : WHITES.indexOf(note - 1) + 1; };
/** How high the bars go, and the keys under them. */
const [BARS, KEYS] = [12, 6.4];
function Keyboard({ sung, home, now }: { sung: Sung; home: number | null; now: number | null }) {
  const most = Math.max(0.6, ...sung.on);
  const on = now === null ? null : Math.round(now);
  const look = (n: number) => `${n % 12 === home ? " is-home" : ""}${n === on ? " is-on" : ""}`;
  const all = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i);
  return (
    <svg className="key-board" viewBox={`0 0 ${String(WHITES.length)} ${String(BARS + KEYS)}`} role="img" aria-label={mostOn(sung) === null ? "A keyboard, with nothing on it yet" : `A keyboard: your voice was on ${nameOf(mostOn(sung) ?? 0)} most`}>
      {all.map((n) => { const high = ((sung.on[n - LOW] ?? 0) / most) * (BARS - 0.6); return <rect key={`bar-${String(n)}`} className={`bar${look(n)}`} x={middle(n) - 0.31} width={0.62} y={BARS - high} height={high} />; })}
      {WHITES.map((n) => <rect key={n} className={`white${look(n)}`} x={middle(n) - 0.47} width={0.94} y={BARS + 0.3} height={KEYS - 0.4} rx={0.14} />)}
      {all.filter((n) => BLACK.has(n % 12)).map((n) => <rect key={n} className={`black${look(n)}`} x={middle(n) - 0.32} width={0.64} y={BARS + 0.3} height={3.5} rx={0.1} />)}
    </svg>
  );
}

/** The page by itself, at `#key`. */
export function KeyScene() {
  const band = useBand(false);
  const [kept, setKept] = useState(false);
  if (kept) return <main className="key-finder"><h1>{band.yours === null ? "Find your key" : `Your key is ${nameOf(band.yours)}`}</h1><p className="key-says">{band.yours === null ? "Nothing's been kept." : "The squares will play their music in it."}</p><footer><button className="is-main" onClick={() => { band.stop(); window.location.hash = "#squares"; window.location.reload(); }}>Go to the squares</button><button onClick={() => { band.stop(); setKept(false); }}>Listen again</button></footer></main>;
  return <KeyFinder band={band} onClose={() => { band.stop(); setKept(true); }} />;
}
