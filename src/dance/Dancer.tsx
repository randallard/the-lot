/**
 * One dancer on the floor.
 *
 * Position and facing are written straight onto the group ref from the frame loop —
 * the ADR-0002 shared-ref pattern, for the same reason every other mover uses it:
 * a `setState` per frame per dancer is not affordable.
 *
 * Body geometry comes from `services/body-shapes`, so dancers look like the rest of
 * the cast and inherit the editors rather than reimplementing a character.
 */

import { DoubleSide } from "three";
import type * as THREE from "three";
import {
  type CharacterBodyShape,
  NPC_BODY_CENTER_Y,
  computePositions,
  deg2rad,
  handRotations,
} from "../services/body-shapes";
import { eyesOf } from "./dancer-eyes";

/**
 * Floor on the chest facing marker, in world units. A debug annotation has to stay
 * legible on the smallest body the editors allow, so below this it stops shrinking
 * with the torso. For scale: the debug scene's joint markers are 0.035–0.045.
 */
const MIN_FACING_MARKER_RADIUS = 0.07;
/** A body or a head with this many sides or fewer is cut, not round. */
const CUT = 5;
const CUT_HEAD = 7;

/** The rig a driver writes transforms onto. */
export type DancerRig = React.RefObject<THREE.Group | null>;

/**
 * The two **forearm** groups, by the dancer's own anatomy. Characters face local `+z`
 * (townage's `atan2(dir.x, dir.z)` heading convention), so the anatomical left
 * arm is the group at `+x` — note this is the group the hand *styling* calls
 * "right", because hand-pose naming is viewer-mirrored (like the eye editor).
 *
 * **These are the forearms, not the arms, and that is the point** (ADR-0017). Each one
 * hangs inside a shoulder group that is pinned at the body's own shoulder and is not
 * exposed here, so there is no ref a driver could use to move a shoulder. The old
 * single group *was* the shoulder and a driver placed it wherever the pose arithmetic
 * needed — which put it 0.34 behind the body at bump range with nothing on screen to
 * say so. Making the shoulder unreachable is what stops that being expressible.
 */
export interface DancerArmRigs {
  left: DancerRig;
  right: DancerRig;
  /**
   * The two hand meshes, so a driver can turn a wrist (ADR-0052).
   *
   * 🔑 **Unlike the shoulder, this one is a pose and belongs to a driver.** Where a palm
   * faces is decided by where the forearm points, and only the code holding the hold knows
   * that — the authored `hand.rotation` below is the hand's *rest* orientation and the wrist
   * turns it from there, so both are needed and neither replaces the other.
   *
   * ⚠️ **Viewer-mirrored, like the hand-pose naming.** The mesh inside the `right` forearm
   * group is drawn with `handRotations(...).left`, and vice versa. A driver turning one of
   * these must solve from *that mesh's own* drawn map, not from the map of the same-named
   * side.
   */
  hands: { left: React.RefObject<THREE.Mesh | null>; right: React.RefObject<THREE.Mesh | null> };
}

interface DancerProps {
  shape: CharacterBodyShape;
  rig: DancerRig;
  /** Marker colour override — the debug scene tints dancers so paths are readable. */
  color?: string | undefined;
  /** When provided, the driver may pose the arms (grip aiming). */
  arms?: DancerArmRigs;
  /**
   * Body and head, for the expression channels an emote owns outright — lean, bob,
   * head turn. The driver writes them; nothing here reads the emote layer directly.
   */
  expression?: DancerExpressionRigs;
  /** With eyes, in place of the dot for the way their head faces, and their head the way round it was made. */
  eyes?: boolean;
  /** Somebody made on this device: their body reaches the floor however short they are, and a cut one has flat sides. */
  own?: boolean;
  /** Without the dot for the way their body faces, for a picture of them. */
  plain?: boolean;
}

/**
 * The parts an emote may move without touching the formation.
 *
 * `head` is the whole head *group* — the sphere and the facing marker together —
 * not the sphere alone. A rotated sphere is indistinguishable from an unrotated
 * one, so a head turn is only visible in the marker, and the two have to turn as
 * one thing.
 */
export interface DancerExpressionRigs {
  body: React.RefObject<THREE.Mesh | null>;
  head: React.RefObject<THREE.Group | null>;
  /**
   * The two **shoulder** groups — the outer group of each arm, which ADR-0017 pins to the
   * body and hands to nobody.
   *
   * 🔴 **Handed out for one purpose only: keeping a shoulder attached to its own torso.**
   * `shoulderY` is `bodyCenterY + height/2 + radius`, so anything that changes a body's
   * height moves the shoulder it hangs from — and until now nothing moved it. The body mesh
   * scaled and the head group followed `ex.headY`, while the arms stayed at the height the
   * shape had at mount. Any emote with a `bodyHeightDelta` has been detaching arms from
   * torsos since the channel was wired up; it took a figure that *deliberately* changes a
   * torso ([`arch.ts`](arch.ts)) for anyone to look.
   *
   * ADR-0017's rule survives intact, because it was never "the shoulder does not move" — it
   * was **"no driver may choose where a shoulder is"**. This is not a pose. It is the same
   * derivation `Dancer` already does at mount, re-done against the shape the dancer is
   * currently wearing, exactly as the head group is. A driver writing anything else here is
   * writing a number it has no way to have computed.
   */
  shoulders: {
    left: React.RefObject<THREE.Group | null>;
    right: React.RefObject<THREE.Group | null>;
  };
}

export function Dancer({ shape, rig, color, arms, expression, eyes = false, own = false, plain = false }: DancerProps) {
  const { head, body, forearm, hand } = shape;
  const pos = computePositions(shape, NPC_BODY_CENTER_Y);
  const rot = handRotations(hand.open);
  const COLOR = color ?? shape.bodyColor;
  const top = NPC_BODY_CENTER_Y + body.height / 2 + body.radius;
  const cut = own && body.radialSegments <= CUT;
  const [tx, ty, tz] = eyes ? head.rotation : [0, 0, 0];

  // Mesh heights relative to the **elbow**, which is where the forearm group now sits.
  // The shoulder group holds the elbow at `elbowY − shoulderY` and the meshes hang off
  // that, so the two offsets compose back to the same rest heights they always had —
  // the rest pose is unchanged by construction (ADR-0017).
  const elbowLocalY = pos.elbowY - pos.shoulderY;
  const forearmLocalY = pos.forearmCenterY - pos.elbowY;
  const handLocalY = pos.handCenterY - pos.elbowY;
  const facingMarkerRadius = Math.max(body.radius * 0.16, MIN_FACING_MARKER_RADIUS);

  return (
    <group ref={rig} name="dancer">
      {/* 🔴 The torso is seated at `NPC_BODY_CENTER_Y`, and it had been sitting at the
          rig origin — half a world unit low, with nothing else moved to match. Every
          other height in this component comes from `computePositions(shape,
          NPC_BODY_CENTER_Y)`: the shoulders the arms hang from, the head, the chest
          marker. Only the mesh that draws the body was left at 0, so a dancer's head
          and arms floated half a unit clear of their torso — and, for a shape as tall
          as Ember's, most of the torso was under the floor.
          `Npc.tsx` has always placed the same capsule at the same constant; the dance
          rig was written from scratch and the offset did not come with it. It survived
          the arm work because every measurement that *reasons* about a dancer —
          `armMetrics`, `silhouetteMetrics`, `rigidParts`, the frame scale — reads the
          constant and was therefore right the whole time. Only the picture was wrong,
          which is why no test caught it and looking did. */}
      <mesh
        name="torso"
        ref={expression?.body ?? null}
        position={[0, own ? top / 2 : NPC_BODY_CENTER_Y, 0]}
        rotation={[deg2rad(body.leanX), 0, deg2rad(body.leanZ)]}
        castShadow
      >
        <capsuleGeometry args={[body.radius, own ? top - 2 * body.radius : body.height, body.capSegments, body.radialSegments]} />
        <meshStandardMaterial key={String(cut)} color={COLOR} flatShading={cut} />
      </mesh>

      {/* Chest facing marker — the *body's* heading, which stopped being the same
          question as the head's the moment heads could turn. An emote may turn a
          dancer's head all the way round; it may never turn their body, and with
          only the head marker there was no way to see the difference. Parented to
          the rig rather than to the body mesh, so it reports yaw alone and an
          emote's lean cannot tilt it into looking like a turn.

          Sized with a floor rather than purely off `body.radius`: that is the one
          dimension the cast varies most (SHAPE_BOUNDS runs 0.1 → 0.6, and the debug
          scene's size casts exercise both ends), so a proportional marker vanished on
          exactly the thin bodies it was needed on. Seated at chest height on the
          cylindrical section, and always left standing proud of the widest point of
          the torso, so no body shape can swallow it. */}
      {!plain && (
        <mesh position={[0, NPC_BODY_CENTER_Y + body.height * 0.25, body.radius + facingMarkerRadius * 0.35]}>
          <sphereGeometry args={[facingMarkerRadius, 10, 10]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
      )}

      {/* Head group, pivoting on the head center so a head turn sweeps the marker
          around the sphere instead of spinning a featureless ball. Anchored here
          rather than on each mesh so it stays right on caricature heads with
          offsets. */}
      <group ref={expression?.head ?? null} position={[head.offsetX, pos.headY + head.offsetY, head.offsetZ]}>
        <mesh name="head" rotation={[deg2rad(tx), deg2rad(ty), deg2rad(tz)]} castShadow>
          <sphereGeometry args={[head.radius, head.widthSegments, head.heightSegments]} />
          <meshStandardMaterial key={String(own && head.widthSegments <= CUT_HEAD)} color={COLOR} flatShading={own && head.widthSegments <= CUT_HEAD} />
        </mesh>

        {/* Facing marker on local +z — the axis townage characters face: rotation.y
            is atan2(dir.x, dir.z) everywhere, which points local +z along the
            heading, and the cast's eyes sit at +eyeZOnSphere. */}
        {eyes ? <mesh geometry={eyesOf(shape)}><meshStandardMaterial vertexColors side={DoubleSide} /></mesh> : (
          <mesh position={[0, 0, head.radius * 0.95]}>
            <sphereGeometry args={[head.radius * 0.28, 8, 8]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>
        )}
      </group>

      {/* Anatomical RIGHT arm (at −x; facing is +z). Styling uses rot.left — the
          hand-pose names are viewer-mirrored.

          Two groups, not one, per ADR-0017: the outer one is the **shoulder** and the inner
          one is the **elbow**. The undrawn upper arm is the gap between them, and it is a
          real, measurable span rather than an assumption baked into a single origin.

          🔴 The shoulder used to have no ref at all, so that nothing could move it. It has
          one now, and it is handed to the *expression* rigs rather than to `arms` — see
          `DancerExpressionRigs.shoulders`. The rule it was protecting is unchanged: no
          driver chooses where a shoulder is. What the ref is for is the shoulder staying
          attached to a torso whose height has changed, which is a derivation and not a
          pose, and which nothing was doing. */}
      <group ref={expression?.shoulders.right ?? null} position={[-pos.forearmX, pos.shoulderY, pos.shoulderZ]}>
        <group ref={arms?.right ?? null} position={[0, elbowLocalY, 0]}>
          <mesh name="forearm-right" position={[0, forearmLocalY, 0]} castShadow>
            <cylinderGeometry args={[forearm.topRadius, forearm.bottomRadius, forearm.height, forearm.radialSegments]} />
            <meshStandardMaterial color={COLOR} />
          </mesh>
          <mesh name="hand-right" ref={arms?.hands.right ?? null} position={[0, handLocalY, 0]} scale={[1, 1, hand.open.flattenZ]} rotation={rot.left}>
            <sphereGeometry args={[hand.open.radius, hand.open.widthSegments, hand.open.heightSegments]} />
            <meshStandardMaterial color={COLOR} />
          </mesh>
        </group>
      </group>

      {/* Anatomical LEFT arm (at +x). */}
      <group ref={expression?.shoulders.left ?? null} position={[pos.forearmX, pos.shoulderY, pos.shoulderZ]}>
        <group ref={arms?.left ?? null} position={[0, elbowLocalY, 0]}>
          <mesh name="forearm-left" position={[0, forearmLocalY, 0]} castShadow>
            <cylinderGeometry args={[forearm.topRadius, forearm.bottomRadius, forearm.height, forearm.radialSegments]} />
            <meshStandardMaterial color={COLOR} />
          </mesh>
          <mesh name="hand-left" ref={arms?.hands.left ?? null} position={[0, handLocalY, 0]} scale={[1, 1, hand.open.flattenZ]} rotation={rot.right}>
            <sphereGeometry args={[hand.open.radius, hand.open.widthSegments, hand.open.heightSegments]} />
            <meshStandardMaterial color={COLOR} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
