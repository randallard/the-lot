/** 🧪 A drawn dancer made taller or shorter for a while, from where they stand ([ADR-0043](../../docs/adr/0043-a-body-grows-from-where-it-stands.md)). */
import type * as THREE from "three";
import { computePositions, NPC_BODY_CENTER_Y, type CharacterBodyShape } from "../services/body-shapes";

const places = new WeakMap<CharacterBodyShape, { readonly head: number; readonly shoulder: number }>();
/** Wears `by` (m) on this rig: the torso's longer, its head and shoulders go with its top, and its feet stay where they are. */
export function wear(rig: THREE.Object3D, shape: CharacterBodyShape, by: number): void {
  let at = places.get(shape);
  if (at === undefined) { const p = computePositions(shape, NPC_BODY_CENTER_Y); at = { head: p.headY + shape.head.offsetY, shoulder: p.shoulderY }; places.set(shape, at); }
  // The rig rises by half, and everything at the top of the body by half again.
  rig.position.y = by / 2;
  const torso = rig.getObjectByName("torso");
  const long = shape.body.height + 2 * shape.body.radius;
  if (torso) torso.scale.y = (long + by) / long;
  const head = rig.getObjectByName("head")?.parent;
  if (head) head.position.y = at.head + by / 2;
  for (const side of ["left", "right"]) { const shoulder = rig.getObjectByName(`forearm-${side}`)?.parent?.parent; if (shoulder) shoulder.position.y = at.shoulder + by / 2; }
}
