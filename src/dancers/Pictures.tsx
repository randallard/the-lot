/** 🧪 Pictures of dancers, drawn by the floor's own `Dancer`: everybody along the wall in one canvas, and one to turn round while they're being made. */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type * as THREE from "three";
import { Dancer } from "../dance/Dancer";
import { useMedia } from "../dance/use-media";
import { shapeOf, USUAL, type Recipe } from "./recipe";

const Light = () => <><ambientLight intensity={1.5} /><directionalLight position={[2, 4, 5]} intensity={2.2} /></>;

function Still({ of }: { readonly of: Recipe }) {
  const rig = useRef<THREE.Group>(null), shape = useMemo(() => shapeOf(of), [of]);
  return <Dancer rig={rig} shape={shape} eyes own plain />;
}
export interface RowsProps { readonly people: readonly Recipe[]; readonly across: number; /** How tall a row is, and how far down it they stand, in pixels. */ readonly row: number; readonly foot: number; /** Pixels to a metre. */ readonly scale: number }
function Placed({ people, across, row, foot, scale }: RowsProps) {
  const { width, height } = useThree((s) => s.size);
  return people.map((p, i) => <group key={i} position={[((i % across) + 0.5) * (width / across) - width / 2, height / 2 - Math.floor(i / across) * row - foot, 0]} rotation={[0, -0.22, 0]} scale={scale}><Still of={p} /></group>);
}
export const Rows = (props: RowsProps) => (
  <Canvas className="dancers-rows" orthographic frameloop="demand" dpr={[1, 2]} camera={{ position: [0, 0, 1000], near: 1, far: 2000, zoom: 1 }} gl={{ alpha: true }} resize={{ offsetSize: true }} aria-hidden="true"><Light /><Placed {...props} /></Canvas>
);

/** Which way they've been turned, and how many times they've been asked to twirl. */
export interface Turning { yaw: number; twirls: number }
export function Stage({ of, beside, turning }: { readonly of: Recipe; /** With somebody the usual size beside them. */ readonly beside: boolean; readonly turning: React.RefObject<Turning> }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 1.15, 6], fov: 27 }} gl={{ alpha: true }} resize={{ offsetSize: true }} onCreated={({ camera }) => { camera.lookAt(0, 0.72, 0); }} aria-hidden="true">
      <Light /><Alone of={of} beside={beside} turning={turning} />
    </Canvas>
  );
}
const GRAY = { ...USUAL, eye: "dots", iris: "#8f979e" } as const;
function Alone({ of, beside, turning }: { readonly of: Recipe; readonly beside: boolean; readonly turning: React.RefObject<Turning> }) {
  const still = useMedia("(prefers-reduced-motion: reduce)");
  const shape = useMemo(() => shapeOf(of), [of]), usual = useMemo(() => shapeOf(GRAY), []);
  const all = useRef<THREE.Group>(null), rig = useRef<THREE.Group>(null), other = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null), head = useRef<THREE.Group>(null), left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null);
  const twirl = useRef({ done: 0, left: 0 });
  useFrame(({ clock }, dt) => {
    const { yaw, twirls } = turning.current, t = twirl.current;
    // `left` is how much of one there is to go, 1 to 0.
    if (t.done !== twirls) { t.done = twirls; t.left = 1; }
    t.left = Math.max(0, t.left - dt / 1.7);
    const u = 1 - t.left, up = t.left > 0 ? Math.sin(Math.PI * u) : 0;
    if (all.current) { all.current.rotation.y = yaw + (t.left > 0 ? u * u * (3 - 2 * u) * Math.PI * 4 : 0); all.current.position.x += ((beside ? 0.42 : 0) - all.current.position.x) * (1 - Math.exp(-10 * dt)); }
    const rest = 0.12 + (still ? 0 : Math.sin(clock.elapsedTime * 1.8) * 0.03);
    if (left.current) left.current.rotation.z = rest + 2.7 * up;
    if (right.current) right.current.rotation.z = -rest - 0.9 * up;
  });
  return (
    <>
      <group ref={all}><Dancer rig={rig} shape={shape} expression={{ body, head, shoulders: { left, right } }} eyes own plain /></group>
      {beside && <group position={[-0.62, 0, -0.1]}><Dancer rig={other} shape={usual} color="#a4abb1" eyes own plain /></group>}
    </>
  );
}
