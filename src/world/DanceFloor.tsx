/** 🧪 The dance floor in town (2026-12-30, exploratory): boards, and a string of lights to see it by from a way off. */
import { FLOOR } from "../townage-dance/gather";

const HALF = 4;
const POSTS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
const LIGHTS = POSTS.flatMap(([x, z], k) => { const [x2, z2] = POSTS[(k + 1) % 4] ?? [x, z]; return [1, 2, 3, 4].map((n) => { const u = n / 5; return [HALF * (x + (x2 - x) * u), 2.9 - 0.45 * Math.sin(Math.PI * u), HALF * (z + (z2 - z) * u)] as const; }); });
export function DanceFloor() {
  return (
    <group position={[FLOOR.x, 0, FLOOR.z]}>
      <mesh position={[0, 0.03, 0]} receiveShadow><boxGeometry args={[2 * HALF, 0.06, 2 * HALF]} /><meshStandardMaterial color="#c79a63" /></mesh>
      {[-3, -2, -1, 0, 1, 2, 3].map((x) => <mesh key={x} position={[x, 0.063, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.03, 2 * HALF]} /><meshStandardMaterial color="#a87c49" /></mesh>)}
      {POSTS.map(([x, z]) => <mesh key={`${String(x)}${String(z)}`} position={[x * HALF, 1.45, z * HALF]} castShadow><cylinderGeometry args={[0.05, 0.06, 2.9, 8]} /><meshStandardMaterial color="#6b4a2b" /></mesh>)}
      {LIGHTS.map((at, k) => <mesh key={k} position={at}><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color={["#ffc247", "#e2725b", "#5b8ce2", "#66bb6a"][k % 4] ?? "#ffc247"} toneMapped={false} /></mesh>)}
    </group>
  );
}
