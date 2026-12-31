/**
 * 🧪 **One dancer drawn before anybody's seen** (2026-12-31, exploratory). The first time a dancer and a shadow are drawn the browser stops to build what draws them, and that was as the first
 * people came through the door. So there's somebody behind the back wall for the page's first few frames, where nobody can see them, and it's done while it's still loading.
 */
import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type * as THREE from "three";
import type { CharacterBodyShape } from "../services/body-shapes";
import { Dancer } from "./Dancer";

/** How many frames they're there for: one to draw them, and one or two for anything that waits for the first. */
const FRAMES = 4;

/** `at` is just behind the wall, where the camera's looking and the sun reaches. */
export function Warm({ shape, at }: { readonly shape: CharacterBodyShape; readonly at: readonly [number, number, number] }) {
  const [done, setDone] = useState(false);
  const frames = useRef(0);
  const rig = useRef<THREE.Group>(null);
  useFrame(() => {
    rig.current?.position.set(...at);
    if (++frames.current > FRAMES && !done) setDone(true);
  });
  return done ? null : <Dancer rig={rig} shape={shape} color="#888888" />;
}
