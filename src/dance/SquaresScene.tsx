/**
 * 🧪 `#squares` (2026-12-28): made-up dancers chat round the edge of the floor, square up when they're told to, and then
 * the heads walk in and Star Thru with the dancer opposite, go home, and the sides do the same. The Star Thrus are worked
 * out while all that goes on, and the first call waits for the last of the heads' if it has to.
 */
import { createRef, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type * as THREE from "three";
import { samplePair } from "./body-sample";
import { FOV, look, LOOK_AT, stageView } from "./floor-camera";
import { hugAt, hugDials, shakeAt, shakeDials } from "./greeting";
import { chat, fade, fidget, idleDials, STILL, stride, wave, type Idle } from "./idle";
import { applyBaked, blendPoses, sampleBaked, type BakedTrack } from "./baked-tracks";
import type { CharacterBodyShape } from "../services/body-shapes";
import { Dancer } from "./Dancer";
import { applyToRigs } from "./pose-dials";
import { coupleKey, theQuickFloor } from "./quick-floor";
import { callAt, FIGURE, pairOf, ROUND, spotAt, squareOf, squarePlaces, turnOf, type Pair, type SquareSet } from "./square-set";
import { EDGE, halfFloor, squaringUp, walkAt, wavesOf, type Greeting, type Talk, type Walk } from "./squaring-up";
import { DEFAULT_BPM } from "./useDancePerformance";
import { bodyOf, restArm, toDials } from "./whole-move";
import "./review2-phone.css";

const SIZES = [1, 2, 3, 4, 5] as const;
/** Past `#live`'s made-up dancers. */
const FIRST_SAMPLE = 9000;
const WATCHERS = 20000;
/** Each couple's beau and belle, one shade a couple. */
const COLORS = ["#e2725b", "#5b8ce2", "#c98a2b", "#3f9a8a", "#b4513c", "#3f68b4", "#8d6bb0", "#5f8f3e"] as const;
/** Room between two squares, back to back (m): to start with, and the least and most the dial goes to. */
const AISLE = { start: 1.8, min: 0.8, max: 4 } as const;
const PAIRS = [0, 1, 2, 3] as const;
/** Beats to raise the arms out of a hang, or drop them back. */
const ARMS = 1;
const CALL_BEATS = 4;
/** A breath between the last dancer home, or the last wave, and the call (s), and how long everyone takes to stand still for it. */
const BREATH = 0.6;
const CALM = 0.6;
/** The watchers' colours, none of them a dancer's. */
const WATCHERS_WEAR = ["#d4a5c9", "#e6c84f", "#7fc4d9", "#9ccb6b", "#e08fa0", "#b79ae0", "#f0a868", "#6fb7a4"] as const;

/** What the floor is doing, written every frame: seconds on screen, and seconds since "square up" (null before it). */
interface Night { clock: number; since: number | null; beat: number; /** 1 at ease, 0 standing still for the call. */ ease: number }
type NightRef = { readonly current: Night };
/** What someone who isn't dancing is doing. */
function idleOf(night: Night, walk: Walk, who: number, waves: number | undefined, watching: boolean): Idle {
  const { clock, since } = night;
  if (since === null) return chat(clock, who);
  const { gone, speed } = walkAt(walk, since);
  // They go on talking, a little less.
  if (watching) return fade(chat(clock, who), 1 - 0.35 * Math.min(1, since / 2));
  if (since < walk.home) return blend(chat(clock, who), stride(gone, speed), Math.min(1, gone / 0.4));
  // Off to say hello, they walk like anyone; standing, they fidget.
  const going = Math.min(1, speed / 0.6);
  const home = { ...fade(blend(STILL, fidget(clock, who), Math.min(1, since - walk.home)), 1 - going), arms: stride(gone, speed).arms };
  return fade(waves === undefined ? home : wave(since - waves, home), night.ease);
}
/** From one to the other. Arms go by way of hanging, so nobody's elbow swings through them. */
const blend = (a: Idle, b: Idle, u: number): Idle => (u < 0.5 ? fade(a, 1 - 2 * u) : fade(b, 2 * u - 1));

interface Dance { readonly pair: Pair; readonly key: string; readonly rest: Record<string, number>; readonly sides: readonly [number, number] }

const dances = (set: SquareSet): Dance[] => PAIRS.map((k) => {
  const [a, b] = pairOf(k).map((i) => set.shapes[i]);
  if (a === undefined || b === undefined) throw new RangeError("SquaresScene: a square without its eight");
  const rest: Record<string, number> = {};
  [a, b].forEach((shape, d) => {
    const arm = restArm(bodyOf(shape));
    for (const [key, v] of Object.entries(toDials({ x: 0, z: 0, yaw: 0, arms: [arm, arm] }, d))) if (!key.includes(".torso.")) rest[key] = v;
    for (const side of ["left", "right"]) rest[`${String(d)}.forearm-${side}.turn`] = 0;
    rest[`${String(d)}.offset.x`] = 0;
    rest[`${String(d)}.offset.z`] = 0;
  });
  return { pair: [a, b], key: coupleKey([a, b]), rest, sides: [a.forearm.radialSegments, b.forearm.radialSegments] };
});

const bakeOf = (key: string): BakedTrack | undefined => {
  const a = theQuickFloor.answer(key);
  return typeof a === "object" ? a.bake : undefined;
};

/** The pair's arms, `t` through their call: out of a hang before it, back to one after. */
function armsAt({ rest, sides }: Dance, bake: BakedTrack | undefined, t: number): Record<string, number> {
  if (bake === undefined) return rest;
  const away = (t < 0 ? -t : Math.max(0, t - 1)) * CALL_BEATS / ARMS;
  if (away >= 1) return rest;
  const pose = sampleBaked(bake, t, sides);
  return away === 0 ? pose : blendPoses(pose, rest, away * away * (3 - 2 * away));
}

function Square({ set, at, walks, waves, greetings, talks, first, nightRef }: { set: SquareSet; at: { x: number; z: number }; walks: readonly Walk[]; waves: readonly (number | undefined)[]; greetings: readonly Greeting[]; talks: readonly Talk[]; first: number; nightRef: NightRef }) {
  const rigs = useMemo(() => set.shapes.map(() => createRef<THREE.Group>()), [set]);
  const four = useMemo(() => dances(set), [set]);
  const hellos = useMemo(() => set.shapes.map((_, i) => ({
    greetings: greetings.filter((g) => g.a === first + i || g.b === first + i),
    talks: talks.filter((g) => g.who.includes(first + i)),
  })), [set, greetings, talks, first]);
  useFrame(() => {
    const night = nightRef.current;
    const dancing = night.ease <= 0;
    // Hanging arms at their own length first, whatever a call left them at.
    if (!dancing) four.forEach((d, k) => {
      const [a, b] = pairOf(k).map((i) => rigs[i]?.current);
      if (a && b) applyBaked([a, b], d.pair, d.rest);
    });
    rigs.forEach(({ current }, i) => {
      const walk = walks[i];
      const shape = set.shapes[i];
      if (current === null || walk === undefined || shape === undefined) return;
      const p = dancing ? spotAt(set, i, night.beat) : walkAt(walk, night.since ?? 0);
      const since = night.since ?? 0;
      const hello = dancing ? undefined : hellos[i]?.greetings.find((g) => since > g.from && since < g.from + g.lasts);
      const talk = dancing ? undefined : hellos[i]?.talks.find((g) => since > g.from && since < g.from + g.lasts);
      const out = hello === undefined ? 0 : (hello.kind === "shake" ? shakeAt : hugAt)(since - hello.from);
      const own = dancing ? STILL : idleOf(night, walk, first + i, waves[first + i], false);
      const talking = talk === undefined ? 0 : Math.min(1, (since - talk.from) / 0.4, (talk.from + talk.lasts - since) / 0.4);
      const idle = talking > 0 ? blend(own, chat(night.clock * 1.4, first + i), talking) : fade(own, 1 - out);
      current.position.set(dancing ? p.x : p.x - at.x, 0, dancing ? p.z : p.z - at.z);
      current.rotation.y = p.yaw + idle.sway;
      const goer = hello?.a === first + i;
      const hand = hello === undefined ? {} : hello.kind === "shake"
        ? shakeDials(goer ? hello.pose.a : hello.pose.b, since - hello.from, 0)
        : hugDials(goer ? hello.pose.a : hello.pose.b, since - hello.from, 0);
      applyToRigs([current], [shape], { ...idleDials(idle, 0), ...hand });
    });
    if (dancing) four.forEach((d, k) => {
      const [a, b] = pairOf(k).map((i) => rigs[i]?.current);
      if (a && b) applyBaked([a, b], d.pair, armsAt(d, bakeOf(d.key), callAt(k, night.beat)));
    });
  });
  return (
    <group position={[at.x, 0, at.z]}>
      {set.shapes.map((shape, i) => {
        const rig = rigs[i];
        return rig === undefined ? null : <Dancer key={i} rig={rig} shape={shape} color={COLORS[i % COLORS.length]} />;
      })}
    </group>
  );
}

function Watcher({ shape, walk, who, nightRef }: { shape: CharacterBodyShape; walk: Walk; who: number; nightRef: NightRef }) {
  const rig = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = rig.current;
    if (g === null) return;
    const night = nightRef.current;
    const p = walkAt(walk, 0);
    const idle = idleOf(night, walk, who, undefined, true);
    // Once people leave to square up, they turn most of the way to the floor, and still partly to each other.
    const floor = Math.atan2(-p.x, -p.z);
    const u = night.since === null ? 0 : Math.min(1, Math.max(0, (night.since - 2) / 2));
    const turn = Math.atan2(Math.sin(floor - p.yaw), Math.cos(floor - p.yaw));
    g.position.set(p.x, 0, p.z);
    g.rotation.y = p.yaw + 0.75 * turn * u * u * (3 - 2 * u) + idle.sway;
    applyToRigs([g], [shape], idleDials(idle, 0));
  });
  return <Dancer rig={rig} shape={shape} color={WATCHERS_WEAR[who % WATCHERS_WEAR.length]} />;
}

/** As much of the orbit controls as the camera needs. */
interface Hands {
  readonly target: THREE.Vector3;
  addEventListener(type: "start", f: () => void): void;
  removeEventListener(type: "start", f: () => void): void;
}

/** How wide the floor is, and the lowest the camera goes (m). */
const FLOOR = 80;
const LOW = 0.3;

/**
 * Puts the camera at the stage, and leaves it alone once somebody has moved it, until `cue` changes. One finger, or the
 * mouse, looks round from where it stands; two fingers, or the wheel, are the orbit controls' own zoom and slide.
 */
function CameraCrew({ half, cue }: { half: { x: number; z: number }; cue: number }) {
  const heldRef = useRef(false);
  const controls = useThree((s) => s.controls) as unknown as Hands | null;
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    if (controls === null) return;
    const down = new Map<number, { x: number; y: number }>();
    const press = (e: PointerEvent) => { if (e.pointerType !== "mouse" || e.button === 0) down.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
    const move = (e: PointerEvent) => {
      const was = down.get(e.pointerId);
      if (was === undefined) return;
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (down.size > 1) return;
      heldRef.current = true;
      const p = camera.position;
      const t = controls.target;
      t.set(...look([p.x, p.y, p.z], [t.x, t.y, t.z], e.clientX - was.x, e.clientY - was.y, canvas.clientHeight));
      camera.lookAt(t);
    };
    const lift = (e: PointerEvent) => { down.delete(e.pointerId); };
    canvas.addEventListener("pointerdown", press);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    return () => {
      canvas.removeEventListener("pointerdown", press);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
    };
  }, [controls, camera, canvas]);
  useFrame((now) => {
    // Zooming out while looking up would go down through the floor, or off the end of it to where there's nothing to see.
    const hands = now.controls as unknown as Hands | null;
    if (hands === null) return;
    const p = now.camera.position;
    const most = FLOOR / 2 - 2;
    const [x, y, z] = [Math.min(most, Math.max(-most, p.x)), Math.max(LOW, p.y), Math.min(most, Math.max(-most, p.z))];
    const t = hands.target;
    t.set(t.x + x - p.x, t.y + y - p.y, t.z + z - p.z);
    p.set(x, y, z);
  });
  useEffect(() => {
    const hold = () => { heldRef.current = true; };
    controls?.addEventListener("start", hold);
    return () => { controls?.removeEventListener("start", hold); };
  }, [controls]);
  useEffect(() => { heldRef.current = false; }, [cue]);
  useEffect(() => {
    if (controls === null || heldRef.current) return;
    controls.target.set(...LOOK_AT);
    camera.position.set(...stageView(half, width / Math.max(1, height)));
    camera.lookAt(controls.target);
  }, [half, width, height, camera, controls, cue]);
  return null;
}

/** One clock for the whole floor. It holds at the top of a figure until every pair in it has been worked out. */
function Caller({ nightRef, settled, waitingFor, onDancing }: { nightRef: { current: Night }; settled: number; waitingFor: readonly [readonly string[], readonly string[]]; onDancing: () => void }) {
  useFrame((_, frame) => {
    const night = nightRef.current;
    const delta = Math.min(frame, 0.1);
    night.clock += delta;
    if (night.since === null) return;
    night.since += delta;
    const held = (turn: 0 | 1) => waitingFor[turn].some((k) => { const a = theQuickFloor.answer(k); return a === undefined || a === "asked"; });
    if (night.ease > 0) {
      if (night.since < settled + BREATH || (night.ease === 1 && held(0))) return;
      night.ease = Math.max(0, night.ease - delta / CALM);
      if (night.ease === 0) onDancing();
      return;
    }
    const next = night.beat + (delta * DEFAULT_BPM) / 60;
    const top = Math.ceil(night.beat / FIGURE) * FIGURE;
    if (next >= top && held(Math.round(top / FIGURE) % 2 === 0 ? 0 : 1)) { night.beat = top; return; }
    night.beat = next % ROUND;
  });
  return null;
}

export function SquaresScene() {
  const [count, setCount] = useState<number>(1);
  const [first, setFirst] = useState(FIRST_SAMPLE);
  const [settings, setSettings] = useState(false);
  // The dial's number follows the thumb; the floor is worked out again once it rests.
  const [dial, setDial] = useState<number>(AISLE.start);
  const [aisle, setAisle] = useState<number>(AISLE.start);
  useEffect(() => {
    const id = setTimeout(() => { setAisle(dial); }, 150);
    return () => { clearTimeout(id); };
  }, [dial]);
  const sets = useMemo(() => Array.from({ length: count }, (_, s) => squareOf(PAIRS.flatMap((c) => samplePair(first + s * 4 + c).shapes))), [first, count]);
  const four = useMemo(() => sets.map(dances), [sets]);
  const waitingFor = useMemo(() => {
    const of = (turn: 0 | 1) => four.flatMap((ds) => ds.filter((_, k) => turnOf(k) === turn).map((d) => d.key));
    return [of(0), of(1)] as const;
  }, [four]);
  const apart = 2 * Math.max(...sets.map((s) => s.home + Math.max(...s.shapes.map((b) => b.body.radius)))) + aisle;
  const places = useMemo(() => squarePlaces(count, apart), [count, apart]);
  const up = useMemo(() => squaringUp({ sets, places, apart }, Array.from({ length: 2 + count }, (_, i) => samplePair(WATCHERS + first + i).shapes[0]), first), [sets, places, apart, count, first]);
  const { waves, settled } = useMemo(() => wavesOf(up, count), [up, count]);
  const nightRef = useRef<Night>({ clock: 0, since: null, beat: 0, ease: 1 });
  const [cue, setCue] = useState(0);
  const [stage, setStage] = useState<"chatting" | "squaring" | "dancing">("chatting");
  const gather = () => {
    nightRef.current = { clock: 0, since: null, beat: 0, ease: 1 };
    setStage("chatting");
  };
  const squareUp = () => {
    nightRef.current.since = 0;
    setStage("squaring");
  };
  const skip = () => {
    nightRef.current.since = settled + BREATH;
    setStage("squaring");
  };
  useEffect(() => {
    // The heads dance first, so theirs are worked out first.
    for (const turn of [0, 1]) for (const ds of four) ds.forEach((d, k) => { if (turnOf(k) === turn) theQuickFloor.ask(d.pair); });
  }, [four]);
  const left = useSyncExternalStore(theQuickFloor.subscribe, () => waitingFor.flat().filter((k) => { const a = theQuickFloor.answer(k); return a === undefined || a === "asked"; }).length);

  const half = useMemo(() => halfFloor({ places, apart }), [places, apart]);
  const reach = Math.hypot(half.x, half.z) + EDGE + 1;

  return (
    <div style={{ position: "fixed", inset: 0, height: "100dvh", display: "flex", flexDirection: "column", fontFamily: "system-ui, sans-serif", background: "#e8e8e4" }}>
      <div style={{ flex: "1 1 0", minHeight: 0 }}>
        <Canvas key={count} shadows camera={{ position: [0, 20, 20], fov: FOV }}>
          <OrbitControls makeDefault target={LOOK_AT} enableRotate={false} minDistance={1.5} maxDistance={80} />
          <ambientLight intensity={0.75} />
          <directionalLight position={[4, 8, 4]} intensity={1.4} castShadow shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach} shadow-camera-near={-reach} shadow-camera-far={reach * 2} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[FLOOR, FLOOR, 20, 20]} />
            <meshStandardMaterial color="#e8e8e4" />
          </mesh>
          <gridHelper args={[FLOOR, FLOOR, "#b9b9b3", "#d6d6d0"]} />
          <CameraCrew half={half} cue={cue} />
          <Caller nightRef={nightRef} settled={settled} waitingFor={waitingFor} onDancing={() => { setStage("dancing"); }} />
          {sets.map((set, i) => <Square key={`${String(first)}-${String(i)}`} set={set} at={places[i] ?? { x: 0, z: 0 }} walks={up.walks.slice(8 * i, 8 * i + 8)} waves={waves} greetings={up.greetings} talks={up.talks} first={8 * i} nightRef={nightRef} />)}
          {up.watchers.map((shape, i) => {
            const walk = up.walks[8 * count + i];
            return walk === undefined ? null : <Watcher key={`${String(first)}-w${String(i)}`} shape={shape} walk={walk} who={8 * count + i} nightRef={nightRef} />;
          })}
        </Canvas>
      </div>
      <div className="r2p">
        <p role="status" style={{ margin: 0 }}>
          {stage === "chatting" ? `${String(count * 8)} dancers and ${String(up.watchers.length)} watching` : stage === "squaring" ? "Squaring up" : "Dancing"}
          {left > 0 ? `. Working out ${String(left)} of ${String(count * 4)} pairs…` : ". Every pair is ready."}
        </p>
        {settings && (
          <div role="group" aria-label="Settings" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44 }}>
              <span>Between squares</span>
              <input type="range" min={AISLE.min} max={AISLE.max} step={0.1} value={dial} aria-valuetext={`${dial.toFixed(1)} meters`} style={{ flex: 1, minWidth: 0, minHeight: 44 }} onChange={(e) => { setDial(Number(e.target.value)); }} />
              <span style={{ fontVariantNumeric: "tabular-nums" }}>{dial.toFixed(1)} m</span>
            </label>
            <button style={{ minHeight: 44 }} onClick={() => { setCue((k) => k + 1); }}>View from the stage</button>
          </div>
        )}
        <div role="group" aria-label="Squares" style={{ display: "flex", gap: 6 }}>
          {SIZES.map((n) => <button key={n} aria-label={`${String(n)} ${n === 1 ? "square" : "squares"}`} aria-pressed={count === n} style={{ flex: 1, ...(count === n ? { background: "#1c2530", color: "#fff" } : {}) }} onClick={() => { setCount(n); gather(); }}>{n}</button>)}
          <button aria-expanded={settings} style={{ flex: 1.7 }} onClick={() => { setSettings((on) => !on); }}>Settings</button>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {stage === "chatting"
            ? <button style={{ flex: 2, minHeight: 50 }} onClick={squareUp}>Square up</button>
            : <button style={{ flex: 2, minHeight: 50 }} onClick={gather}>Back to chatting</button>}
          {stage !== "dancing" && <button style={{ flex: 1, minHeight: 50 }} onClick={skip}>Skip</button>}
          <button style={{ flex: 1, minHeight: 50 }} onClick={() => { setFirst((k) => k + count * 4); gather(); }}>New dancers</button>
        </div>
      </div>
    </div>
  );
}
