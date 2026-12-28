/**
 * 🧪 `#judge` (2026-12-28, dev server only): made-up couples dancing what the nearest solves and a short
 * polish gave them, one at a time, for Ryan to say which look right. It doesn't show how any of them
 * measured, so the answers can be held against the numbers. Nothing here touches a bake or a keyframe.
 *
 * Apart from `#review2` because that's built round the 25 stock pairings.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { DanceFloor } from "./DanceFloor";
import { JUDGE_FORMAT, LOOKS, readAnswers, readCouples, type Answer, type Answers, type JudgeCouple, type Look } from "./judge-answers";
import "./review2-phone.css";

const BEATS = 4;
/** The set's own, so answers about an earlier set aren't taken for this one's. */
const KEY = "townage-judge-hand-height";
/** Which option shows first. */
const FIRST = "New";
const LABEL: Readonly<Record<Look, string>> = { fine: "Looks fine", almost: "Almost", wrong: "Wrong" };
const NONE: Answer = { look: null, note: "" };
const set = import.meta.env.DEV ? import.meta.glob("./judge/star-thru.json", { import: "default" })["./judge/star-thru.json"] : undefined;

function stored(): Answers {
  try {
    return readAnswers(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return {};
  }
}

export function JudgeScene() {
  const [couples, setCouples] = useState<readonly JudgeCouple[] | null>(null);
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Answers>(stored);
  const [playing, setPlaying] = useState(true);
  const [seek, setSeek] = useState({ token: 0, beat: 0 });
  const [option, setOption] = useState(FIRST);
  const [notice, setNotice] = useState("");
  const beat = useRef(0);
  const slider = useRef<HTMLInputElement>(null);
  const read = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    void (set?.() ?? Promise.resolve(null)).then((raw) => { setCouples(readCouples(raw)); }, () => { setCouples([]); });
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(answers));
    } catch {}
  }, [answers]);

  const onBeat = useCallback((b: number) => {
    beat.current = b;
    if (slider.current !== null) slider.current.value = String(b);
    if (read.current !== null) read.current.textContent = `beat ${b.toFixed(2)}`;
  }, []);
  const goTo = (b: number) => {
    setPlaying(false);
    // Now, not when the floor next draws: a version picked straight after a drag starts from here.
    beat.current = Math.min(BEATS, Math.max(0, b));
    const to = beat.current;
    setSeek((s) => ({ token: s.token + 1, beat: to }));
  };
  const show = (i: number) => {
    setAt(i);
    setNotice("");
    setSeek((s) => ({ token: s.token + 1, beat: 0 }));
    setPlaying(true);
  };

  const couple = couples?.[at];
  if (couples === null || couple === undefined) return <p style={{ padding: 20, fontFamily: "system-ui, sans-serif" }}>{couples === null ? "Loading the couples…" : "There are no couples to judge. This page only works on the dev server."}</p>;
  const id = String(couple.sample);
  const showing = couple.options.find((o) => o.label === option) ?? couple.options[0];
  const answer = answers[id] ?? NONE;
  const change = (a: Partial<Answer>) => { setAnswers((prev) => ({ ...prev, [id]: { ...(prev[id] ?? NONE), ...a } })); setNotice(""); };
  const judged = couples.filter((c) => (answers[String(c.sample)]?.look ?? null) !== null).length;
  const send = async () => {
    try {
      const body = { format: JUDGE_FORMAT, version: 1, call: "star-thru", set: KEY, couples: couples.map((c, i) => ({ shown: i + 1, sample: c.sample, ...(answers[String(c.sample)] ?? NONE) })) };
      const r = await fetch("/__judge", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error(await r.text());
      setNotice(`Sent, ${String(judged)} of ${String(couples.length)} answered.`);
    } catch (e) {
      setNotice(`Not sent: ${e instanceof Error ? e.message : String(e)}. Your answers are still here.`);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, height: "100dvh", display: "flex", flexDirection: "column", fontFamily: "system-ui, sans-serif", background: "#e8e8e4" }}>
      <div style={{ flex: "1 1 0", minHeight: 0 }}>
        <Canvas shadows camera={{ position: [0, 2.6, 5], fov: 45 }}>
          <OrbitControls makeDefault target={[0, 0.8, 0]} maxPolarAngle={Math.PI / 2} minDistance={1.5} maxDistance={20} />
          <ambientLight intensity={0.75} />
          <directionalLight position={[4, 8, 4]} intensity={1.4} castShadow />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[40, 40]} />
            <meshStandardMaterial color="#e8e8e4" />
          </mesh>
          <gridHelper args={[40, 40, "#b9b9b3", "#d6d6d0"]} />
          <DanceFloor key={`${id}|${option}`} call="star-thru" shapes={couple.shapes} trial={showing?.bake} accommodation="reshape" paused={!playing} seek={seek} onBeat={onBeat} />
        </Canvas>
      </div>
      <div className="r2p">
        <div className="r2p-row" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button aria-label="Couple before" disabled={at === 0} onClick={() => { show(at - 1); }}>◂</button>
          <b style={{ flex: 1, textAlign: "center" }}>Couple {at + 1} of {couples.length}</b>
          <button aria-label="Next couple" disabled={at === couples.length - 1} onClick={() => { show(at + 1); }}>▸</button>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button onClick={() => { if (playing) goTo(beat.current); else setPlaying(true); }}>{playing ? "Pause" : "Play"}</button>
          <input ref={slider} type="range" aria-label="Beat" min={0} max={BEATS} step={0.01} defaultValue={0} onChange={(e) => { goTo(Number(e.target.value)); }} style={{ flex: 1, minWidth: 0 }} />
          <span ref={read} style={{ minWidth: 70, textAlign: "right" }}>beat 0.00</span>
        </div>
        {couple.options.length > 1 && (
          <div role="group" aria-label="Version" style={{ display: "flex", gap: 6 }}>
            {couple.options.map(({ label }) => (
              <button key={label} aria-pressed={showing?.label === label} style={{ flex: 1, padding: "0 4px", ...(showing?.label === label ? { background: "#1c2530", color: "#fff" } : {}) }} onClick={() => { setSeek((s) => ({ token: s.token + 1, beat: beat.current })); setOption(label); }}>{answer.option === label && answer.look !== null ? "✓ " : ""}{label}</button>
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          {LOOKS.map((l) => (
            <button key={l} aria-pressed={answer.look === l} style={{ flex: 1, ...(answer.look === l ? { background: "#ffc247", fontWeight: 600 } : {}) }} onClick={() => { change({ look: l, ...(showing === undefined ? {} : { option: showing.label }) }); }}>{LABEL[l]}</button>
          ))}
        </div>
        {/* 16 px: iOS zooms the page into any smaller field. */}
        <input key={id} aria-label="What's off, and when" placeholder="What's off, and when? (optional)" value={answer.note} onChange={(e) => { change({ note: e.target.value }); }} style={{ fontSize: 16, padding: "10px 12px", border: "1px solid #c5ccd4", borderRadius: 8, userSelect: "text", WebkitUserSelect: "text" }} />
        <button disabled={judged === 0} onClick={() => { void send(); }}>Send answers ({judged} of {couples.length})</button>
        {notice !== "" && <p role="status" style={{ margin: 0 }}>{notice}</p>}
      </div>
    </div>
  );
}
