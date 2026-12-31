import { useMemo } from "react";
import * as THREE from "three";
import {
  type CharacterEyes,
  type EyeShape,
  buildEyeShape,
  clipShape,
  resolveEye,
  eyeZOnSphere,
} from "../services/eye-shapes";
import { deg2rad } from "../services/body-shapes";

// ---------------------------------------------------------------------------
// Single eye — white shape + iris circle

interface SingleEyeProps {
  eye: EyeShape;
  position: [number, number, number];
  /** Clip the sclera at this local x. keepRight=true keeps x >= clipX, false keeps x <= clipX */
  whiteClipX?: number | undefined;
  keepRight?: boolean;
  /** Negate the eye's rotation (used for left eye when rotationMirrored is on) */
  mirrorRotation?: boolean;
}

function SingleEye({ eye, position, whiteClipX, keepRight = true, mirrorRotation = false }: SingleEyeProps) {
  const fullShape = useMemo(
    () => buildEyeShape(eye),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      eye.width, eye.height,
      eye.cornerTL, eye.cornerTR, eye.cornerBL, eye.cornerBR,
      eye.arcTop, eye.arcBottom, eye.arcLeft, eye.arcRight,
    ],
  );

  const displayShape = useMemo(() => {
    if (whiteClipX === undefined) return fullShape;
    return clipShape(fullShape, "x", whiteClipX, keepRight) ?? fullShape;
  }, [fullShape, whiteClipX, keepRight]);

  const irisRadius = (eye.irisSize * eye.height) / 2;

  const eyeRotation = mirrorRotation ? -eye.rotation : eye.rotation;

  return (
    <group position={position} rotation={[0, 0, deg2rad(eyeRotation)]}>
      {/* Sclera (white) — optional, clipped at midpoint when clipOverlap is on */}
      {eye.showWhite && (
        <mesh>
          <shapeGeometry args={[displayShape, 32]} />
          <meshStandardMaterial color="white" side={THREE.DoubleSide} />
        </mesh>
      )}
      {/* Iris */}
      <mesh position={[0, eye.irisOffsetY, eye.showWhite ? 0.001 : 0]}>
        <circleGeometry args={[irisRadius, 24]} />
        <meshStandardMaterial color={eye.irisColor} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Eyes — positions both eyes on the head sphere surface

export interface EyesProps {
  eyes: CharacterEyes;
  /** Y position of the head sphere center in the character's local group space */
  headY: number;
  headRadius: number;
  /** Head position offsets — shift eyes with the head when offsetX/Z are set */
  headOffsetX?: number;
  headOffsetZ?: number;
  /** If set, looks up and applies the matching expression overrides */
  expression?: string;
  /** Direct override — takes precedence over `expression` (used by the emote system) */
  expressionOverride?: Partial<EyeShape> | undefined;
}

export function Eyes({ eyes, headY, headRadius, headOffsetX = 0, headOffsetZ = 0, expression, expressionOverride }: EyesProps) {
  const { positioning, asymmetric, right, left, expressions, clipOverlap, rotationMirrored } = eyes;

  const expOverride = expressionOverride ?? (expression ? expressions[expression] : undefined);
  const rightEye = resolveEye(right, expOverride);
  const leftEye  = asymmetric ? resolveEye(left, expOverride) : rightEye;

  const eyeX      = positioning.separation / 2;
  const eyeLocalY = headRadius * (1 - 2 * positioning.fromTopOfHead);
  const eyeZ      = eyeZOnSphere(headRadius, eyeX, eyeLocalY) + headOffsetZ;
  const eyeWorldY = headY + eyeLocalY;

  const rightClipX = clipOverlap ? -eyeX : undefined;
  const leftClipX  = clipOverlap ?  eyeX : undefined;

  return (
    <>
      <SingleEye eye={rightEye} position={[ eyeX + headOffsetX, eyeWorldY, eyeZ]} whiteClipX={rightClipX} keepRight={true}  />
      <SingleEye eye={leftEye}  position={[-eyeX + headOffsetX, eyeWorldY, eyeZ]} whiteClipX={leftClipX}  keepRight={false} mirrorRotation={rotationMirrored} />
    </>
  );
}
