/**
 * 🧪 `#squares` (2026-12-28): one to five squares of made-up dancers. The heads walk in and Star Thru with the dancer
 * opposite, go home, and the sides do the same. Everyone stands at home until the Star Thrus they need are worked out,
 * which is the wait that squaring up and greeting will fill.
 */
import { createRef, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type * as THREE from "three";
import { samplePair } from "./body-sample";
import { applyBaked, blendPoses, sampleBaked, type BakedTrack } from "./baked-tracks";
import { Dancer } from "./Dancer";
import { coupleKey, theQuickFloor } from "./quick-floor";
import { callAt, FIGURE, pairOf, ROUND, spotAt, squareOf, squarePlaces, turnOf, type Pair, type SquareSet } from "./square-set";
import { DEFAULT_BPM } from "./useDancePerformance";
import { bodyOf, restArm, toDials } from "./whole-move";
import "./review2-phone.css";

const SIZES = [1, 2, 3, 4, 5] as const;
/** Past `#live`'s made-up dancers. */
const FIRST_SAMPLE = 9000;
/** Each couple's beau and belle, one shade a couple. */
const COLORS = ["#e2725b", "#5b8ce2", "#c98a2b", "#3f9a8a", "#b4513c", "#3f68b4", "#8d6bb0", "#5f8f3e"] as const;
/** Room between two squares (m). */
const AISLE = 0.8;
const PAIRS = [0, 1, 2, 3] as const;
/** Beats to raise the arms out of a hang, or drop them back. */
const ARMS = 1;
const CALL_BEATS = 4;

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

function Square({ set, at, beatRef }: { set: SquareSet; at: { x: number; z: number }; beatRef: { readonly current: number } }) {
  const rigs = useMemo(() => set.shapes.map(() => createRef<THREE.Group>()), [set]);
  const four = useMemo(() => dances(set), [set]);
  useFrame(() => {
    rigs.forEach(({ current }, i) => {
      if (current === null) return;
      const p = spotAt(set, i, beatRef.current);
      current.position.set(p.x, 0, p.z);
      current.rotation.y = p.yaw;
    });
    four.forEach((d, k) => {
      const [a, b] = pairOf(k).map((i) => rigs[i]?.current);
      if (a && b) applyBaked([a, b], d.pair, armsAt(d, bakeOf(d.key), callAt(k, beatRef.current)));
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

/** One beat for the whole floor. It holds at the top of a figure until every pair in it has been worked out. */
function Caller({ beatRef, waitingFor }: { beatRef: { current: number }; waitingFor: readonly [readonly string[], readonly string[]] }) {
  useFrame((_, delta) => {
    const now = beatRef.current;
    const next = now + (Math.min(delta, 0.1) * DEFAULT_BPM) / 60;
    const top = Math.ceil(now / FIGURE) * FIGURE;
    if (next >= top) {
      const turn = Math.round(top / FIGURE) % 2 === 0 ? 0 : 1;
      const held = waitingFor[turn].some((k) => { const a = theQuickFloor.answer(k); return a === undefined || a === "asked"; });
      if (held) { beatRef.current = top; return; }
    }
    beatRef.current = next % ROUND;
  });
  return null;
}

export function SquaresScene() {
  const [count, setCount] = useState<number>(1);
  const [first, setFirst] = useState(FIRST_SAMPLE);
  const sets = useMemo(() => Array.from({ length: count }, (_, s) => squareOf(PAIRS.flatMap((c) => samplePair(first + s * 4 + c).shapes))), [first, count]);
  const four = useMemo(() => sets.map(dances), [sets]);
  const waitingFor = useMemo(() => {
    const of = (turn: 0 | 1) => four.flatMap((ds) => ds.filter((_, k) => turnOf(k) === turn).map((d) => d.key));
    return [of(0), of(1)] as const;
  }, [four]);
  const beatRef = useRef(0);
  useEffect(() => {
    beatRef.current = 0;
    // The heads dance first, so theirs are worked out first.
    for (const turn of [0, 1]) for (const ds of four) ds.forEach((d, k) => { if (turnOf(k) === turn) theQuickFloor.ask(d.pair); });
  }, [four]);
  const left = useSyncExternalStore(theQuickFloor.subscribe, () => waitingFor.flat().filter((k) => { const a = theQuickFloor.answer(k); return a === undefined || a === "asked"; }).length);

  const apart = 2 * Math.max(...sets.map((s) => s.home + Math.max(...s.shapes.map((b) => b.body.radius)))) + AISLE;
  const places = squarePlaces(count, apart);
  const wide = count === 1 ? 1 : 2;
  const deep = count === 5 ? 3 : Math.ceil(count / 2);
  // Far enough back for the widest row to fit the screen's width, or all the rows its height, seen from 43° up.
  const screen = Math.min(1.6, window.innerWidth / (window.innerHeight - 140));
  const back = apart * Math.max((1.25 * wide) / screen, 1.1 * deep) + (apart * deep) / 3;

  return (
    <div style={{ position: "fixed", inset: 0, height: "100dvh", display: "flex", flexDirection: "column", fontFamily: "system-ui, sans-serif", background: "#e8e8e4" }}>
      <div style={{ flex: "1 1 0", minHeight: 0 }}>
        <Canvas key={count} shadows camera={{ position: [0, back * 0.68, back * 0.73], fov: 45 }}>
          <OrbitControls makeDefault target={[0, 0.6, 0]} maxPolarAngle={Math.PI / 2} minDistance={1.5} maxDistance={80} />
          <ambientLight intensity={0.75} />
          <directionalLight position={[4, 8, 4]} intensity={1.4} castShadow shadow-camera-left={-apart * 2} shadow-camera-right={apart * 2} shadow-camera-top={apart * 2} shadow-camera-bottom={-apart * 2} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[80, 80, 20, 20]} />
            <meshStandardMaterial color="#e8e8e4" />
          </mesh>
          <gridHelper args={[80, 80, "#b9b9b3", "#d6d6d0"]} />
          <Caller beatRef={beatRef} waitingFor={waitingFor} />
          {sets.map((set, i) => <Square key={`${String(first)}-${String(i)}`} set={set} at={places[i] ?? { x: 0, z: 0 }} beatRef={beatRef} />)}
        </Canvas>
      </div>
      <div className="r2p">
        <p role="status" style={{ margin: 0 }}>
          {left > 0 ? `Working out ${String(left)} of ${String(count * 4)} pairs…` : `${String(count * 8)} dancers ready`}
        </p>
        <div role="group" aria-label="Squares" style={{ display: "flex", gap: 6 }}>
          {SIZES.map((n) => <button key={n} aria-label={`${String(n)} ${n === 1 ? "square" : "squares"}`} aria-pressed={count === n} style={{ flex: 1, ...(count === n ? { background: "#1c2530", color: "#fff" } : {}) }} onClick={() => { setCount(n); }}>{n}</button>)}
        </div>
        <button style={{ minHeight: 50 }} onClick={() => { setFirst((k) => k + count * 4); }}>New dancers</button>
      </div>
    </div>
  );
}
