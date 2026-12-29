/**
 * 🧪 `#beat-test` (2026-12-29): does the phone still hear the caller with music playing? The same ten calls three times: no music, music on
 * the speaker, music in headphones. The matching and the level meter are `#voice-test`'s, and the band is what the squares will dance to.
 */
import { useEffect, useReducer, useRef, useState } from "react";
import { isRecord, isString } from "../services/json-guards";
import { VOICE_CALLS } from "../voice/call-vocabulary";
import { VAD_START, vadStep } from "../voice/vad";
import { callNow, NOT_STARTED, reduceBeatTest, TEN, type With } from "./beat-test";
import { TEMPO } from "./beat-clock";
import { strikeUp, type Band } from "./player";
import "./beat-test.css";

interface Heard { readonly resultIndex: number; readonly results: ArrayLike<{ readonly 0: { readonly transcript: string } }> }
interface Listener { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: Heard) => void) | null; onerror: ((e: { readonly error: string }) => void) | null; onend: (() => void) | null; start(): void; abort(): void }
type ListenerClass = new () => Listener;
const browser = window as unknown as { SpeechRecognition?: ListenerClass; webkitSpeechRecognition?: ListenerClass } /* cast: optional browser globals, checked before use (ADR-0071) */;
const ListenerImpl = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
/** Safari's say in how a page's sound and its microphone share the phone. */
const phone = navigator as unknown as { audioSession?: { type: string } } /* cast: only Safari has it, checked before use (ADR-0071) */;

const share = (type: "playback" | "play-and-record") => { if (phone.audioSession !== undefined) phone.audioSession.type = type; };
const now = () => performance.now();

const ROUNDS: readonly { readonly music: With; readonly name: string }[] = [{ music: "nothing", name: "No music" }, { music: "speaker", name: "Phone speaker" }, { music: "headphones", name: "Headphones" }];
const sayOf = (id: string | null) => VOICE_CALLS.find((c) => c.id === id)?.say ?? "";

export function BeatTestScene() {
  const [s, dispatch] = useReducer(reduceBeatTest, NOT_STARTED);
  const [bpm, setBpm] = useState<number>(TEMPO.start);
  const [melody, setMelody] = useState(true);
  const [solo, setSolo] = useState(false);
  const [beat, setBeat] = useState(0);
  const bandRef = useRef<Band | null>(null);
  const stopRef = useRef<(() => void) | null>(null);
  const call = callNow(s);
  const quiet = () => { stopRef.current?.(); stopRef.current = null; bandRef.current = null; setSolo(false); };
  useEffect(() => () => { stopRef.current?.(); }, []);
  // The last call of a round ends it.
  const over = s.now === null && !solo;
  useEffect(() => { if (over) { stopRef.current?.(); stopRef.current = null; bandRef.current = null; } }, [over]);
  useEffect(() => { bandRef.current?.tempo(bpm); }, [bpm]);
  useEffect(() => { bandRef.current?.volume(0.8, melody ? 0.7 : 0); }, [melody]);
  useEffect(() => { const id = setInterval(() => { setBeat(Math.floor(bandRef.current?.beat() ?? 0)); }, 60); return () => { clearInterval(id); }; }, []);

  const band = (ctx: AudioContext) => { const b = strikeUp(ctx, bpm); b.volume(0.8, melody ? 0.7 : 0); bandRef.current = b; };
  const justMusic = () => {
    quiet();
    share("playback");
    const ctx = new AudioContext();
    void ctx.resume();
    band(ctx);
    stopRef.current = () => { bandRef.current?.stop(); void ctx.close(); };
    setSolo(true);
  };
  const begin = async (music: With) => {
    quiet();
    if (ListenerImpl === undefined) { dispatch({ type: "notice", text: "This browser can't listen for speech. Try Safari on the phone." }); return; }
    share("play-and-record");
    // Made and started in the tap itself, or a phone won't let it sound.
    const ctx = new AudioContext();
    void ctx.resume();
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { void ctx.close(); dispatch({ type: "notice", text: `The microphone didn't open: ${String(e)}` }); return; }
    const analyser = new AnalyserNode(ctx, { fftSize: 512 });
    ctx.createMediaStreamSource(stream).connect(new BiquadFilterNode(ctx, { type: "highpass", frequency: 150 })).connect(new BiquadFilterNode(ctx, { type: "lowpass", frequency: 4000 })).connect(analyser);
    const buffer = new Float32Array(analyser.fftSize);
    let vad = VAD_START;
    let levels: number[] = [];
    const meter = window.setInterval(() => {
      analyser.getFloatTimeDomainData(buffer);
      const level = Math.sqrt(buffer.reduce((sum, v) => sum + v * v, 0) / buffer.length);
      const step = vadStep(vad, level, now());
      vad = step.state;
      for (const e of step.events) if (e.type === "speech-end") dispatch({ type: "quiet", at: e.at });
      // A second at a time, so that it's the music's level and not a gap between two notes.
      levels.push(level);
      if (levels.length >= 50) { dispatch({ type: "room", level: levels.reduce((a, b) => a + b, 0) / levels.length }); levels = []; }
    }, 20);
    if (music !== "nothing") band(ctx);
    const ear = new ListenerImpl();
    let wanted = true;
    stopRef.current = () => { wanted = false; ear.abort(); window.clearInterval(meter); bandRef.current?.stop(); stream.getTracks().forEach((t) => { t.stop(); }); void ctx.close(); };
    Object.assign(ear, { lang: "en-US", continuous: true, interimResults: true });
    ear.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) { const text = e.results[i]?.[0].transcript.trim(); if (text !== undefined && text !== "") dispatch({ type: "wrote", text, at: now() }); } };
    ear.onerror = ({ error }) => { if (error !== "no-speech" && error !== "aborted") dispatch({ type: "notice", text: `The phone stopped listening: ${error}` }); };
    ear.onend = () => { if (wanted) try { ear.start(); } catch { dispatch({ type: "notice", text: "The phone stopped listening. Stop, and start this round again." }); } };
    dispatch({ type: "start", music, bpm, at: now() });
    ear.start();
  };
  const save = async () => {
    try {
      const reply = await fetch("/__beat-test", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ format: "beat-test", version: 1, at: new Date().toISOString(), userAgent: navigator.userAgent, melody, audioSession: phone.audioSession?.type ?? null, rounds: s.rounds }) });
      if (!reply.ok) throw new Error(await reply.text());
      const body: unknown = await reply.json();
      dispatch({ type: "notice", text: isRecord(body) && isString(body.path) ? "Sent." : "Sent, but there was no reply to say where." });
    } catch (e) { dispatch({ type: "notice", text: `It didn't send: ${String(e)}` }); }
  };

  const playing = solo || (s.now !== null && s.now.music !== "nothing");
  return (
    <main className="beat-test">
      <h1>Calling over music</h1>
      {s.notice !== null && <p role="status" className="beat-test-notice">{s.notice}</p>}
      {s.now !== null && call !== null ? (
        <section className="beat-test-say">
          <p>Call {s.now.said.length + 1} of {TEN.length}. Say it once:</p>
          <strong>{sayOf(call)}</strong>
          <p className="beat-test-wrote">{s.now.wrote.at(-1) ?? "Listening…"}</p>
          <button onClick={() => { dispatch({ type: "missed", at: now() }); }}>It missed that one</button>
          <button className="beat-test-quiet" onClick={() => { quiet(); dispatch({ type: "stop" }); }}>Stop this round</button>
        </section>
      ) : (
        <section>
          <p>The same ten calls, three times. Each one moves on by itself when it's heard.</p>
          {ROUNDS.map(({ music, name }) => {
            const done = s.rounds.find((r) => r.music === music);
            return <button key={music} className="beat-test-round" onClick={() => { void begin(music); }}><span>{name}</span><b>{done === undefined ? "Start" : `${String(done.said.filter((x) => x.named !== null).length)} of ${String(TEN.length)} heard`}</b></button>;
          })}
          {s.rounds.length > 0 && <button onClick={() => { void save(); }}>Send the results</button>}
        </section>
      )}
      <section>
        <div className="beat-test-beats" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} className={playing && beat % 8 === i ? "on" : undefined} />)}</div>
        <label>Tempo <output>{bpm}</output> beats a minute{bpm >= TEMPO.comfortable[0] && bpm <= TEMPO.comfortable[1] ? ", comfortable" : bpm < TEMPO.comfortable[0] ? ", slow" : ", fast"}
          <input type="range" min={TEMPO.least} max={TEMPO.most} step={1} value={bpm} onChange={(e) => { setBpm(Number(e.target.value)); dispatch({ type: "bpm", bpm: Number(e.target.value) }); }} />
        </label>
        <label className="beat-test-tick"><input type="checkbox" checked={melody} onChange={(e) => { setMelody(e.target.checked); }} /> Melody</label>
        {s.now === null && <button onClick={solo ? quiet : justMusic}>{solo ? "Stop the music" : "Just play the music"}</button>}
      </section>
    </main>
  );
}
