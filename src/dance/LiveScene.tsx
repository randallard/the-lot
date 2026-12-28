/**
 * 🧪 `#live` (2026-12-28): made-up dancers walk on and dance a Star Thru nobody has solved for them. Each couple waits
 * until theirs is worked out: without it the floor walks them through with their arms hanging. A ring marks one outside
 * Ryan's line, so he can say whether the line is right.
 */
import { useMemo, useState, useSyncExternalStore } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { samplePair } from "./body-sample";
import { DanceFloor } from "./DanceFloor";
import { coupleKey, theQuickFloor } from "./quick-floor";
import "./review2-phone.css";

const SIZES = [1, 4, 20] as const;
/** Past the library (325) and the couples it's been tested on (1000 to 1047, 2000 up). */
const FIRST_SAMPLE = 5000;
const APART = 3.4;
const START = { token: 0, beat: 0 } as const;

export function LiveScene() {
  const [count, setCount] = useState<number>(4);
  const [first, setFirst] = useState(FIRST_SAMPLE);
  const couples = useMemo(() => Array.from({ length: count }, (_, i) => ({ sample: first + i, shapes: samplePair(first + i).shapes })), [first, count]);
  const keys = useMemo(() => couples.map((c) => coupleKey(c.shapes)), [couples]);
  // Text, so the store's snapshot is the same value until something changes.
  const states = useSyncExternalStore(theQuickFloor.subscribe, () => keys.map((k) => {
    const a = theQuickFloor.answer(k);
    return typeof a === "object" ? (a.ok ? "ok" : "outside") : a === "none" ? "failed" : "waiting";
  }).join(" ")).split(" ");
  const how = (s: string) => states.filter((x) => x === s).length;
  // Narrow and deep, for a phone held upright.
  const across = Math.ceil(Math.sqrt(count * 0.6));
  const down = Math.ceil(count / across);

  return (
    <div style={{ position: "fixed", inset: 0, height: "100dvh", display: "flex", flexDirection: "column", fontFamily: "system-ui, sans-serif", background: "#e8e8e4" }}>
      <div style={{ flex: "1 1 0", minHeight: 0 }}>
        <Canvas key={count} shadows camera={{ position: [0, 1.6 + across * 2.4, 1.5 + across * 5.5 + (down * APART) / 3], fov: 45 }}>
          <OrbitControls makeDefault target={[0, 0.8, 0]} maxPolarAngle={Math.PI / 2} minDistance={1.5} maxDistance={60} />
          <ambientLight intensity={0.75} />
          <directionalLight position={[4, 8, 4]} intensity={1.4} castShadow />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[80, 80]} />
            <meshStandardMaterial color="#e8e8e4" />
          </mesh>
          <gridHelper args={[80, 80, "#b9b9b3", "#d6d6d0"]} />
          {couples.map(({ sample, shapes }, i) => {
            const origin = { x: ((i % across) - (across - 1) / 2) * APART, z: (Math.floor(i / across) - (down - 1) / 2) * APART };
            return (
              <group key={sample}>
                <DanceFloor call="star-thru" shapes={shapes} accommodation="reshape" loop seek={START} paused={states[i] === "waiting"} origin={origin} />
                {states[i] === "outside" && (
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[origin.x, 0.005, origin.z]}>
                    <ringGeometry args={[1.35, 1.45, 48]} />
                    <meshBasicMaterial color="#d98200" />
                  </mesh>
                )}
              </group>
            );
          })}
        </Canvas>
      </div>
      <div className="r2p">
        <p role="status" style={{ margin: 0 }}>
          {how("waiting") > 0 ? `Working out ${String(how("waiting"))} of ${String(count)}…` : `${String(how("ok"))} of ${String(count)} inside your limits`}
          {how("outside") > 0 && `, ${String(how("outside"))} outside (ringed)`}
          {how("failed") > 0 && `, ${String(how("failed"))} couldn't be worked out`}
        </p>
        <div role="group" aria-label="Couples" style={{ display: "flex", gap: 6 }}>
          {SIZES.map((n) => <button key={n} aria-pressed={count === n} style={{ flex: 1, ...(count === n ? { background: "#1c2530", color: "#fff" } : {}) }} onClick={() => { setCount(n); }}>{n === 1 ? "1 couple" : `${String(n)} couples`}</button>)}
        </div>
        <button style={{ minHeight: 50 }} onClick={() => { setFirst((k) => k + count); }}>New dancers</button>
      </div>
    </div>
  );
}
