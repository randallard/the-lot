/**
 * 🧪 NPC Ryan (2026-12-30, exploratory), who looks like the player does in townage before anybody changes them (Ryan, 12-30). What he's doing is read every frame, so nothing re-renders as he moves.
 */
import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { computePositions, deg2rad, handRotations, PLAYER_DEFAULTS } from "../services/body-shapes";
import { Eyes } from "../world/Eyes";
/** `point` is which way to hold an arm out, in degrees from straight down towards his left (our right); `lively` is how fast he's being thrown. */
export interface Doing { point: number | null; wave: boolean; talk: boolean; lively: number; look: number }
const shape = PLAYER_DEFAULTS, at = computePositions(shape, 0.5, "open"), hand = shape.hand.open, turn = handRotations(hand);
const reach = at.shoulderY - at.handCenterY;
function Figure({ doing }: { readonly doing: React.RefObject<Doing> }) {
  const all = useRef<THREE.Group>(null), left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null), lids = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime, d = doing.current, k = 1 - Math.exp(-12 * dt);
    const flail = Math.min(1, d.lively / 900);
    const to = (g: THREE.Group | null, z: number) => { if (g) g.rotation.z += (z - g.rotation.z) * k; };
    const rest = 0.12 + Math.sin(t * 1.8) * 0.03;
    let [l, r] = [rest, -rest];
    if (d.point !== null) { const p = deg2rad(d.point); if (p >= 0) l = p; else r = p; }
    if (d.wave) l = 2.5 + Math.sin(t * 9) * 0.35;
    if (flail > 0.05) { l = 1.6 + Math.sin(t * 26) * flail; r = -1.6 - Math.sin(t * 23 + 1) * flail; }
    to(left.current, l); to(right.current, r);
    if (all.current) { all.current.position.y = -at.headY * 0.62 + Math.sin(t * 1.8) * 0.012 + (d.talk ? Math.abs(Math.sin(t * 7)) * 0.03 : 0); all.current.rotation.y += (d.look - all.current.rotation.y) * k; }
    if (lids.current) { const blink = t % 3.7 < 0.12 ? 0.1 : 1 + flail * 0.5; lids.current.scale.y = blink; }
  });
  const skin = <meshStandardMaterial color={shape.bodyColor} roughness={0.75} />;
  const eyesY = at.headY + shape.head.offsetY + shape.head.radius * (1 - 2 * shape.eyes.positioning.fromTopOfHead);
  const arm = (side: 1 | -1, ref: React.RefObject<THREE.Group | null>) => (
    <group ref={ref} position={[side * at.forearmX, at.shoulderY, at.shoulderZ]}>
      <mesh position={[0, at.forearmCenterY - at.shoulderY, 0]}><cylinderGeometry args={[shape.forearm.topRadius, shape.forearm.bottomRadius, shape.forearm.height, shape.forearm.radialSegments]} />{skin}</mesh>
      <mesh position={[0, -reach, 0]} scale={[1, 1, hand.flattenZ]} rotation={side === 1 ? turn.right : turn.left}><sphereGeometry args={[hand.radius, 20, 16]} />{skin}</mesh>
    </group>
  );
  return (
    <group ref={all}>
      <mesh position={[0, 0.5, 0]}><capsuleGeometry args={[shape.body.radius, shape.body.height, shape.body.capSegments, shape.body.radialSegments]} />{skin}</mesh>
      <mesh position={[shape.head.offsetX, at.headY + shape.head.offsetY, shape.head.offsetZ]}><sphereGeometry args={[shape.head.radius, 32, 24]} />{skin}</mesh>
      <group position={[0, eyesY, 0]}><group ref={lids}><group position={[0, -eyesY, 0]}><Eyes eyes={shape.eyes} headY={at.headY + shape.head.offsetY} headRadius={shape.head.radius} headOffsetX={shape.head.offsetX} headOffsetZ={shape.head.offsetZ} /></group></group></group>
      {arm(1, left)}{arm(-1, right)}
    </group>
  );
}
export const Ryan = ({ doing }: { readonly doing: React.RefObject<Doing> }) => (
  <Canvas camera={{ position: [0, 0.1, 5.44], fov: 30 }} gl={{ alpha: true }} dpr={[2, 3]} resize={{ offsetSize: true }} style={{ pointerEvents: "none" }}>
    <ambientLight intensity={1.5} /><directionalLight position={[2, 4, 5]} intensity={2.2} />
    <Figure doing={doing} />
  </Canvas>
);
