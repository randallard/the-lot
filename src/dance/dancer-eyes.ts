/** 🧪 A dancer's two eyes as one thing to draw (2026-12-31), measured from the middle of their head: forty dancers with four pieces of eye each is a lot for a phone. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { deg2rad, type CharacterBodyShape } from "../services/body-shapes";
import { buildEyeShape, clipShape, eyeZOnSphere, type EyeShape } from "../services/eye-shapes";

/** Off the head by this much (m), so a flat eye's inner edge isn't under the curve of it. */
const PROUD = 0.022;
const known = new WeakMap<CharacterBodyShape, THREE.BufferGeometry>();

function painted(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const c = new THREE.Color(color), n = g.getAttribute("position").count;
  g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
}

/** The same places, sizes and tilts as townage's `Eyes`. */
export function eyesOf(shape: CharacterBodyShape): THREE.BufferGeometry {
  const was = known.get(shape);
  if (was !== undefined) return was;
  const { eyes, head: { radius } } = shape;
  const x = eyes.positioning.separation / 2;
  const y = radius * (1 - 2 * eyes.positioning.fromTopOfHead);
  // A wide eye on a big head has more curve under it. Arcs that bulge out to the sides make it wider by half of each.
  const across = eyes.right.width + (Math.max(0, eyes.right.arcLeft) + Math.max(0, eyes.right.arcRight)) / 2;
  const z = eyeZOnSphere(radius, x, y) + PROUD * Math.max(1, Math.min(across / 0.18, radius / 0.3));
  const one = (eye: EyeShape, side: 1 | -1) => {
    const whole = buildEyeShape(eye);
    const white = eyes.clipOverlap ? (clipShape(whole, "x", -side * x, side === 1) ?? whole) : whole;
    const parts = [...(eye.showWhite ? [painted(new THREE.ShapeGeometry(white, 16), "#ffffff")] : []), painted(new THREE.CircleGeometry((eye.irisSize * eye.height) / 2, 20).translate(0, eye.irisOffsetY, 0.004), eye.irisColor)];
    const tilt = side === -1 && eyes.rotationMirrored ? -eye.rotation : eye.rotation;
    return parts.map((g) => g.rotateZ(deg2rad(tilt)).translate(side * x, y, z));
  };
  const both = mergeGeometries([...one(eyes.right, 1), ...one(eyes.asymmetric ? eyes.left : eyes.right, -1)]);
  known.set(shape, both);
  return both;
}
