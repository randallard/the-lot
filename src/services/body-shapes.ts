/**
 * Body shape configuration for player and NPCs.
 * Stores per-part geometry args and positional layout params.
 */

import * as THREE from "three";
import {
  type CharacterEyes,
  PLAYER_EYE_DEFAULTS,
  NPC_EYE_DEFAULTS,
  migrateEyes,
  complementaryColor,
} from "./eye-shapes";
import { isNumber, isRecord, readStoredJson } from "./json-guards";
import { getNpcById } from "../config/npcs";

export type { CharacterEyes };

const STORAGE_KEY = "townage-body-shapes";

export interface HeadShape {
  radius: number;
  widthSegments: number;
  heightSegments: number;
  /** Euler rotation in degrees [x, y, z] */
  rotation: [number, number, number];
  /** Position offset from computed placement (world units). 0 = default. */
  offsetX: number;
  /** offsetY > 0 = higher, < 0 = lower */
  offsetY: number;
  /** offsetZ > 0 = forward (toward camera), < 0 = back */
  offsetZ: number;
}

export interface BodyShape {
  radius: number;
  height: number;
  capSegments: number;
  radialSegments: number;
  /**
   * Body tilt in degrees. leanX: + = lean **forward**, − = lean back. (Said the opposite until
   * 2026-10-13; the rig turns `+x`, which tips the top toward `+z`, the way characters face —
   * Ember's 14° and her head 0.28 forward agree.)
   */
  leanX: number;
  /** Body tilt in degrees. leanZ: + = lean right, - = lean left */
  leanZ: number;
}

export interface ForearmShape {
  /** Top/elbow end radius (wider) */
  topRadius: number;
  /** Bottom/wrist end radius (narrower) */
  bottomRadius: number;
  height: number;
  radialSegments: number;
}

/**
 * One hand pose — full geometry description plus rotation.
 * Rotation is in degrees [x, y, z]. The left hand auto-mirrors Y and Z.
 */
export interface HandPose {
  radius: number;
  /** Z scale — 1.0 = sphere, 0.1 = very thin disc (flat of hand faces forward, parallel to body) */
  flattenZ: number;
  widthSegments: number;
  heightSegments: number;
  /** Euler rotation in degrees [x, y, z] — pivot is at the palm base (top of hand).
   *  x = flapper fwd/back, y = wrist-to-fingertip twist, z = lateral flapper.
   *  Right hand uses these directly.
   *  Left hand mirrors: [x, -y, -z] for natural symmetry. */
  rotation: [number, number, number];
  /** Gap between wrist (forearm bottom) and palm base. Negative = overlap */
  handForearmGap: number;
}

export interface HandShape {
  /** Natural resting state — what is rendered by default */
  open: HandPose;
  /** Fist / closed state — stored for future animation; not rendered yet */
  closed: HandPose;
}

export interface BodyLayout {
  /** How far left/right the forearms are from body center */
  forearmXOffset: number;
  /** Distance from body top down to the forearm elbow. 0 = flush with top, positive = hangs down */
  upperArmSpacing: number;
  /** Gap between head bottom and body top. Negative = overlap (natural look) */
  headBodyGap: number;
  /**
   * Where the shoulder joint actually sits, relative to `bodyCenterY` — the same frame
   * `body.height/2 + body.radius` (the body capsule's own top) is already in. Absent means
   * "the top of the body", which is every character before 2026-09-19 and everyone since who
   * hasn't set this.
   *
   * 🔴 **Separate from the head on purpose.** `headBodyGap` moves the *head*, and moving it to
   * fix a shoulder that reads wrong changes a look Ryan already chose. This instead moves
   * where the arm attaches — `computePositions`' `elbowY` (and everything hung off it:
   * `forearmCenterY`, `handCenterY`, `waistY`) — while `headCenterY` stays keyed to the body's
   * own top, unmoved. Myco is the first case: her head overlaps her body by design
   * (`headBodyGap -0.4`), but the shoulder was still being read at the body's top, above where
   * the head visibly starts. Set here instead: `0.05`, the base of her (unchanged) head.
   *
   * 🔑 **It does not shorten the arm it moves.** An arm is `upperArmSpacing + forearm.height
   * + hand` of fixed length hung from here, so putting a shoulder low enough puts the hand
   * underground; `arm-pose.ts`'s `clearFloor` swings such an arm out to the side rather than
   * through the floor, and the way to make it *hang* instead is to shorten the upper arm to
   * suit the new shoulder. That pairing — this and `upperArmSpacing` — is the whole
   * adjustment for a low-shouldered character.
   */
  shoulderY?: number | undefined;
}

export interface CharacterBodyShape {
  head: HeadShape;
  body: BodyShape;
  forearm: ForearmShape;
  hand: HandShape;
  layout: BodyLayout;
  eyes: CharacterEyes;
  bodyColor: string;
}

/** Y of body capsule center within character group (local space) */
export const PLAYER_BODY_CENTER_Y = 0;
export const NPC_BODY_CENTER_Y = 0.5;

const PLAYER_HAND_OPEN: HandPose = {
  radius: 0.09, flattenZ: 0.15, widthSegments: 10, heightSegments: 8,
  rotation: [3, -32, -17], handForearmGap: 0.005,
};
const PLAYER_HAND_CLOSED: HandPose = {
  radius: 0.07, flattenZ: 1, widthSegments: 12, heightSegments: 8,
  rotation: [3, 13, -3], handForearmGap: 0.025,
};
const NPC_HAND_OPEN: HandPose = {
  radius: 0.11, flattenZ: 0.15, widthSegments: 10, heightSegments: 8,
  rotation: [0, 0, 0], handForearmGap: 0.01,
};
const NPC_HAND_CLOSED: HandPose = {
  radius: 0.09, flattenZ: 0.28, widthSegments: 8, heightSegments: 6,
  rotation: [0, 0, 35], handForearmGap: 0.01,
};

export const PLAYER_DEFAULTS: CharacterBodyShape = {
  head: { radius: 0.28, widthSegments: 32, heightSegments: 24, rotation: [-180, -91, -93], offsetX: 0, offsetY: 0, offsetZ: 0 },
  body: { radius: 0.15, height: 0.52, capSegments: 2, radialSegments: 8, leanX: 0, leanZ: 0 },
  forearm: { topRadius: 0.065, bottomRadius: 0.035, height: 0.23, radialSegments: 8 },
  hand: { open: PLAYER_HAND_OPEN, closed: PLAYER_HAND_CLOSED },
  layout: { forearmXOffset: 0.25, upperArmSpacing: 0.22, headBodyGap: -0.02 },
  eyes: {
    ...PLAYER_EYE_DEFAULTS,
    positioning: { fromTopOfHead: 0.4, separation: 0.16 },
    clipOverlap: true,
    right: { width: 0.28, height: 0.18, cornerTL: 0, cornerTR: 0, cornerBL: 0, cornerBR: 0, arcTop: -0.06, arcBottom: -0.06, arcLeft: 0.06, arcRight: 0.06, irisColor: "#554bdd", irisSize: 0.75, irisOffsetY: 0, showWhite: true, rotation: 0 },
    left:  { width: 0.28, height: 0.18, cornerTL: 0, cornerTR: 0, cornerBL: 0, cornerBR: 0, arcTop: -0.06, arcBottom: -0.06, arcLeft: 0.06, arcRight: 0.06, irisColor: "#554bdd", irisSize: 0.75, irisOffsetY: 0, showWhite: true, rotation: 0 },
  },
  bodyColor: "#3f808d",
};

export const NPC_DEFAULTS: CharacterBodyShape = {
  head: { radius: 0.3, widthSegments: 12, heightSegments: 12, rotation: [0, 0, 0], offsetX: 0, offsetY: 0, offsetZ: 0 },
  body: { radius: 0.3, height: 0.3, capSegments: 8, radialSegments: 16, leanX: 0, leanZ: 0 },
  forearm: { topRadius: 0.058, bottomRadius: 0.045, height: 0.24, radialSegments: 10 },
  hand: { open: NPC_HAND_OPEN, closed: NPC_HAND_CLOSED },
  layout: { forearmXOffset: 0.46, upperArmSpacing: 0.33, headBodyGap: -0.20 },
  eyes: NPC_EYE_DEFAULTS,
  bodyColor: "#5a5a6e",
};

export const MYCO_DEFAULTS: CharacterBodyShape = {
  head: { radius: 0.49, widthSegments: 32, heightSegments: 24, rotation: [-77, 0, -93], offsetX: 0, offsetY: 0, offsetZ: 0 },
  body: { radius: 0.3, height: 0.3, capSegments: 8, radialSegments: 16, leanX: 0, leanZ: 0 },
  // 🔑 **Her arm was re-authored on screen, 2026-09-20, and these five numbers go together.**
  // `headBodyGap -0.4` sinks her head deep into her body on purpose, which puts her shoulder
  // nowhere near her body's own top (0.45) — so `shoulderY` moves the joint down to where a
  // shoulder visibly is on her, and the arm hung from it has to shorten to suit (ADR-0055:
  // *"`shoulderY` and `upperArmSpacing` are one adjustment, not two"*). Ryan set them against
  // `#review=california-twirl/stand/player-myco`; the sweep behind them is in
  // `journal/2026-09-20-1`.
  //
  // What they buy, measured against the player at defaults: the arch fits at the couple's own
  // handhold width (0.880 both, so no reach and no `sizeArch` let-go), `clearFloor` stays
  // silent, flatness **0.018** against the 0.25 target, and her forearm sits **34°** off
  // vertical where her old 0.33 upper arm put it at 128° — pointing up.
  //
  // 🔑 **The hand radius is load-bearing and is not a look.** At 0.08 the worst forearm gap on
  // this pairing is **−0.018**, the least-fouling it has ever measured (0.11 sends it back to
  // −0.047); a smaller hand is a smaller thing for a partner's forearm to be inside of.
  //
  // 🔴 **Costs 0.028 of `upperArmStrain` on her, deliberately.** Her arm is that much short of
  // the hold, so her elbow wings out to 99° off the hang. Every length that zeroes the strain
  // (upper arm ≥ 0.22) rotates her forearm back past horizontal to 100–120°, which is the look
  // this re-authoring existed to get rid of. The grid of the trade is in the journal.
  forearm: { topRadius: 0.058, bottomRadius: 0.045, height: 0.16, radialSegments: 10 },
  hand: {
    open:   { radius: 0.08, flattenZ: 0.23, widthSegments: 10, heightSegments: 8, rotation: [0, 0, 0], handForearmGap: 0.01 },
    closed: { ...NPC_HAND_CLOSED },
  },
  layout: { forearmXOffset: 0.46, upperArmSpacing: 0.10, headBodyGap: -0.4, shoulderY: 0.11 },
  eyes: {
    ...NPC_EYE_DEFAULTS,
    positioning: { fromTopOfHead: 0.36, separation: 0.2 },
    right: { width: 0.13, height: 0.08, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#e4a1df", irisSize: 0.75, irisOffsetY: 0, showWhite: false, rotation: 0 },
    left:  { width: 0.13, height: 0.08, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#e4a1df", irisSize: 0.75, irisOffsetY: 0, showWhite: false, rotation: 0 },
  },
  bodyColor: "#1B5E20",
};

export const EMBER_DEFAULTS: CharacterBodyShape = {
  head: { radius: 0.44, widthSegments: 3, heightSegments: 3, rotation: [-180, 78, 113], offsetX: 0, offsetY: 0.05, offsetZ: 0.28 },
  body: { radius: 0.22, height: 1.41, capSegments: 2, radialSegments: 4, leanX: 14, leanZ: 0 },
  forearm: { topRadius: 0.1, bottomRadius: 0.025, height: 0.52, radialSegments: 3 },
  hand: {
    open:   { radius: 0.07, flattenZ: 0.15, widthSegments: 4, heightSegments: 3, rotation: [-23, 45, -14], handForearmGap: 0.015 },
    closed: { ...NPC_HAND_CLOSED },
  },
  layout: { forearmXOffset: 0.36, upperArmSpacing: 0.33, headBodyGap: -0.2 },
  eyes: {
    ...NPC_EYE_DEFAULTS,
    positioning: { fromTopOfHead: 0.36, separation: 0.2 },
    right: { width: 0.16, height: 0.095, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#0fcd00", irisSize: 0.75, irisOffsetY: -0.006, showWhite: false, rotation: 0 },
    left:  { width: 0.16, height: 0.095, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#0fcd00", irisSize: 0.75, irisOffsetY: -0.006, showWhite: false, rotation: 0 },
  },
  bodyColor: "#ff7e55",
};

export const RYAN_DEFAULTS: CharacterBodyShape = {
  head: { radius: 0.34, widthSegments: 12, heightSegments: 12, rotation: [0, 0, 4], offsetX: 0, offsetY: 0.16, offsetZ: 0 },
  body: { radius: 0.3, height: 0.3, capSegments: 8, radialSegments: 16, leanX: 0, leanZ: 0 },
  forearm: { topRadius: 0.058, bottomRadius: 0.045, height: 0.24, radialSegments: 10 },
  hand: {
    open:   { radius: 0.11, flattenZ: 0.15, widthSegments: 10, heightSegments: 8, rotation: [0, 0, 0], handForearmGap: 0.01 },
    closed: { ...NPC_HAND_CLOSED },
  },
  layout: { forearmXOffset: 0.46, upperArmSpacing: 0.33, headBodyGap: -0.2 },
  eyes: {
    ...NPC_EYE_DEFAULTS,
    positioning: { fromTopOfHead: 0.36, separation: 0.2 },
    right: { width: 0.13, height: 0.08, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#605b00", irisSize: 0.6, irisOffsetY: 0, showWhite: true, rotation: 0 },
    left:  { width: 0.13, height: 0.08, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#605b00", irisSize: 0.6, irisOffsetY: 0, showWhite: true, rotation: 0 },
  },
  bodyColor: "#0300e3",
};

export const SPROUT_DEFAULTS: CharacterBodyShape = {
  head: { radius: 0.19, widthSegments: 3, heightSegments: 3, rotation: [0, -1, 0], offsetX: 0, offsetY: 0.24, offsetZ: 0 },
  body: { radius: 0.1, height: 0.3, capSegments: 2, radialSegments: 4, leanX: 0, leanZ: 0 },
  forearm: { topRadius: 0.025, bottomRadius: 0.01, height: 0.14, radialSegments: 3 },
  hand: {
    open:   { radius: 0.05, flattenZ: 0.15, widthSegments: 10, heightSegments: 8, rotation: [0, 0, 0], handForearmGap: 0.01 },
    closed: { ...NPC_HAND_CLOSED },
  },
  layout: { forearmXOffset: 0.2, upperArmSpacing: 0.1, headBodyGap: -0.2 },
  eyes: {
    ...NPC_EYE_DEFAULTS,
    positioning: { fromTopOfHead: 0.36, separation: 0.2 },
    right: { width: 0.13, height: 0.08, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#3a6ea8", irisSize: 0.75, irisOffsetY: 0, showWhite: false, rotation: 0 },
    left:  { width: 0.13, height: 0.08, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#3a6ea8", irisSize: 0.75, irisOffsetY: 0, showWhite: false, rotation: 0 },
  },
  bodyColor: "#15ba00",
};

/**
 * **How the player looks in townage until they change it** (Ryan's pick, 2026-12-30): round-headed and purple, about as deep a color as NPC Ryan's teal. It's drawn darker than it's written, as townage's light is dim. The eyes are near the middle of the head because they're flat, and
 * any higher the head bulges out over the bottom of them.
 */
export const PLAYER_LOOK: CharacterBodyShape = {
  head: { radius: 0.31, widthSegments: 32, heightSegments: 24, rotation: [0, 0, 0], offsetX: 0, offsetY: 0.05, offsetZ: 0 },
  body: { radius: 0.255, height: 0.4, capSegments: 10, radialSegments: 24, leanX: 0, leanZ: 0 },
  forearm: { topRadius: 0.062, bottomRadius: 0.045, height: 0.23, radialSegments: 14 },
  hand: {
    open:   { radius: 0.1, flattenZ: 0.5, widthSegments: 16, heightSegments: 12, rotation: [0, 0, 0], handForearmGap: 0.005 },
    closed: { ...PLAYER_HAND_CLOSED },
  },
  layout: { forearmXOffset: 0.36, upperArmSpacing: 0.24, headBodyGap: -0.16 },
  eyes: {
    ...PLAYER_EYE_DEFAULTS,
    positioning: { fromTopOfHead: 0.48, separation: 0.14 },
    clipOverlap: true,
    right: { width: 0.105, height: 0.11, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#3b1d5c", irisSize: 0.6, irisOffsetY: 0, showWhite: true, rotation: 0 },
    left:  { width: 0.105, height: 0.11, cornerTL: 0.5, cornerTR: 0.5, cornerBL: 0.5, cornerBR: 0.5, arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisColor: "#3b1d5c", irisSize: 0.6, irisOffsetY: 0, showWhite: true, rotation: 0 },
  },
  bodyColor: "#8259ad",
};
/** **How NPC Ryan looks, in townage and in the dance lessons.** It was the player's until 2026-12-30. */
export const RYAN_LOOK: CharacterBodyShape = PLAYER_DEFAULTS;

export const SHAPE_BOUNDS = {
  head: {
    radius:         { min: 0.10, max: 0.60, step: 0.01 },
    widthSegments:  { min: 3,    max: 32,   step: 1 },
    heightSegments: { min: 3,    max: 24,   step: 1 },
    rotation:       { min: -180, max: 180,  step: 1 },
    offsetX:        { min: -0.5, max: 0.5,  step: 0.01 },
    offsetY:        { min: -0.5, max: 0.5,  step: 0.01 },
    offsetZ:        { min: -0.5, max: 0.5,  step: 0.01 },
  },
  body: {
    radius:         { min: 0.10, max: 0.60, step: 0.01 },
    height:         { min: 0.10, max: 2.00, step: 0.01 },
    capSegments:    { min: 2,    max: 16,   step: 1 },
    radialSegments: { min: 4,    max: 32,   step: 1 },
    leanX:          { min: -45,  max: 45,   step: 1 },
    leanZ:          { min: -45,  max: 45,   step: 1 },
  },
  forearm: {
    topRadius:      { min: 0.02, max: 0.15, step: 0.005 },
    bottomRadius:   { min: 0.01, max: 0.12, step: 0.005 },
    height:         { min: 0.05, max: 0.60, step: 0.01 },
    radialSegments: { min: 3,    max: 24,   step: 1 },
  },
  hand: {
    radius:         { min: 0.04, max: 0.25, step: 0.01 },
    flattenZ:       { min: 0.05, max: 1.00, step: 0.01 },
    widthSegments:  { min: 4,    max: 24,   step: 1 },
    heightSegments: { min: 3,    max: 16,   step: 1 },
    rotation:       { min: -180, max: 180,  step: 1 },
    handForearmGap: { min: -0.10, max: 0.20, step: 0.005 },
  },
  layout: {
    forearmXOffset:  { min: 0.20, max: 1.00, step: 0.01 },
    // 🔴 **A length, not a gap, and the floor is 0 because the dance layer has no meaning
    // for a negative one.** `computePositions` returns this verbatim as `upperArmLength`, and
    // `arm-pose`'s `armMetrics` spends it as `elbowReach` and inside `wristReach` — both of
    // them *radii*. Negative, every reach budget inverts without erroring:
    // `touchSpanAt`'s `gap = |drop| − elbowReach` **adds** the upper arm to the gap it is
    // meant to subtract and returns 0 sideways reach, `wristReach` goes negative and
    // `bandedHeight` squares it into a height band a hand's width tall, and `handReach` comes
    // out negative because the hand computes *above* the shoulder. The visible end of it is a
    // couple who cannot make their own arch, fall through `sizeArch`'s last resort, let go and
    // stand at twice the room (`arch.ts`, ADR-0040) — measured at −0.40 on both dancers of
    // `player/myco`: a stance of 1.602 against a handhold width of 0.801, both forearms at
    // 180°, strain 0.533.
    //
    // ⚠️ **0 itself is legal here and still degenerate**: a zero-length upper arm puts the
    // elbow *at* the shoulder, and `touchPose`'s `Math.abs(along) >= upper` then sends every
    // handhold through `reachPose` instead. Nothing inverts, but there is no upper arm left to
    // angle — which is what a dancer authored at 0 looks like when a hold moves and their
    // elbow does not. The bound stops the arithmetic going backwards; it does not make every
    // value in range a good one to author.
    upperArmSpacing: { min: 0, max: 1.00, step: 0.01 },
    headBodyGap:     { min: -0.40, max: 0.30, step: 0.01 },
    // Absolute, relative to bodyCenterY, not a gap — so its range is the body capsule's own
    // span across the cast: `±(body.height/2 + body.radius)` runs to roughly 1.3 over
    // SHAPE_BOUNDS.body's own extremes, and a shoulder may be put anywhere on the body it
    // belongs to, top to bottom. A sunken head (Myco's `headBodyGap -0.4`) is the case that
    // wants the low end — the shoulder reads at the base of the head, well under the body's
    // own top — and a deeply sunken head on a tall body wants a lot of it.
    //
    // 🔑 **Safe to go this low because a hanging arm now clears the ground on its own**
    // (`arm-pose.ts`'s `clearFloor`, 2026-09-19). An arm is a fixed length hung from wherever
    // this puts the shoulder, so a low enough value used to compute the forearm and hand to
    // below the floor plane at y=0, where the opaque ground mesh cut them off — a limb
    // plunging into the dirt. That was live on the shipped cast at Myco's own authored 0.05,
    // not something this bound introduced, and it is the clamp that fixes it rather than the
    // bound. Widen the bound freely; the clamp is the thing that must keep holding.
    shoulderY:       { min: -1.30, max: 1.50, step: 0.01 },
  },
} as const;

/**
 * Where the waist sits as a fraction of shoulder height.
 *
 * Half, because a legless capsule's waist is its own middle and the capsule runs from
 * the floor to the shoulder. A figure *with* legs would want roughly 0.73 (waist at
 * 0.6 of stature over a shoulder at 0.82); if this cast ever grows legs, that is the
 * number to change to and this is the one place it lives.
 */
export const WAIST_OF_SHOULDER = 0.5;

export interface ComputedPositions {
  headY: number;
  /** Top of body = shoulder joint height — carried round with the body's forward lean. */
  shoulderY: number;
  /**
   * How far **forward** of the rig's origin the shoulders sit: `0` for an upright body.
   *
   * The torso mesh tilts by `body.leanX` about its own centre, and the shoulders have to go
   * with it or they hang in the air behind the top of the body. Ryan, 2026-10-13, of Ember's
   * 14° lean: *"shoulders should stay at the top of the body, following when it leans."* Before
   * this they sat at `z = 0` on every character, 0.224 behind the top of her torso.
   *
   * 🔴 `leanZ` (side lean) is **not** followed: it would put the two shoulders at different
   * heights, and every arm measure here is one number for both sides. No shipped character has
   * a side lean.
   */
  shoulderZ: number;
  /** Top of forearm = elbow joint height */
  elbowY: number;
  /** Length of the invisible upper arm (shoulder → elbow) */
  upperArmLength: number;
  /** Forearm cylinder center Y (for legacy flat-mesh world characters) */
  forearmCenterY: number;
  /** Hand mesh center Y (for legacy flat-mesh world characters) */
  handCenterY: number;
  /** Horizontal distance from body center to arm */
  forearmX: number;
  /**
   * Waist height — the middle of the standing figure, floor to shoulder.
   *
   * This cast has no legs: a character is a capsule with a head on it, so the waist
   * that *reads* on screen is the middle of the capsule rather than the anthropometric
   * 0.6-of-stature. Defined off `bodyTop` (the body capsule's own top) because that is
   * what tracks how tall a shape actually is — `bodyCenterY` is one constant applied to
   * the whole cast, so anything derived from it alone would give a 0.95-shouldered dancer
   * and a 1.43-shouldered one the same waist.
   *
   * Added for touch hands: joined hands sit at a waist, and a waist is a body fact, so
   * it belongs next to the shoulder rather than being reconstructed by the arm layer.
   * **Not `shoulderY`** — `layout.shoulderY` (2026-09-19) lets the arm's attachment move
   * independently of the body, and a waist tracking that would move the couple's hold
   * height every time someone nudges where an arm hangs.
   */
  waistY: number;
}

/**
 * The same shape with its torso resized, and an **authored shoulder moved with the torso's top**.
 *
 * `layout.shoulderY` (2026-09-19) is measured from the body's centre, so on its own a taller torso
 * left it where it was while the top and the head rose: the arms detached from a growing torso
 * again, for every body with an authored shoulder (Myco's), the defect `expression-channels`
 * pinned when the shoulder was always the top (found 2026-10-31). The top is
 * `centre + height/2 + radius`, so the shoulder moves by half the height change plus the radius
 * change. A body without an authored shoulder needs nothing: its shoulder *is* the top. For a
 * change to a worn body (an emote, an accommodation), not for authoring, where the shoulder is set
 * on its own.
 */
export function resizeBody(shape: CharacterBodyShape, height: number, radius: number): CharacterBodyShape {
  const topMoves = (height - shape.body.height) / 2 + (radius - shape.body.radius);
  const shoulderY = shape.layout.shoulderY;
  return {
    ...shape,
    body: { ...shape.body, height, radius },
    layout: shoulderY === undefined ? shape.layout : { ...shape.layout, shoulderY: shoulderY + topMoves },
  };
}

/**
 * Derive mesh center positions from shape params.
 * bodyCenterY is the Y of the body capsule mesh within the character group.
 */
export function computePositions(
  shape: CharacterBodyShape,
  bodyCenterY: number,
  pose: "open" | "closed" = "open",
): ComputedPositions {
  const { body, head, forearm, hand, layout } = shape;
  const activePose = hand[pose];

  const bodyTop = bodyCenterY + body.height / 2 + body.radius;
  // `layout.shoulderY` overrides where the joint sits; absent, it's the body's own top, as
  // it always was. The head stays keyed to `bodyTop` either way — moving the shoulder is not
  // the head-body relationship changing, it's where the arm attaches.
  const authoredShoulderY = layout.shoulderY !== undefined ? bodyCenterY + layout.shoulderY : bodyTop;
  // The shoulder rides the torso's forward lean: the same rotation about the body's centre that
  // the mesh is drawn with (`rotation.x = leanX`, which tips the top toward `+z`, the facing).
  const lean = deg2rad(body.leanX);
  const shoulderY = bodyCenterY + (authoredShoulderY - bodyCenterY) * Math.cos(lean);
  const shoulderZ = (authoredShoulderY - bodyCenterY) * Math.sin(lean);
  const elbowY = shoulderY - layout.upperArmSpacing;
  const upperArmLength = layout.upperArmSpacing;
  const forearmCenterY = elbowY - forearm.height / 2;
  const forearmWristY = forearmCenterY - forearm.height / 2;
  // Y is unscaled (flat is in Z); hand center is one full radius below the palm base
  const handHalfHeight = activePose.radius;
  const handCenterY = forearmWristY - activePose.handForearmGap - handHalfHeight;
  const headCenterY = bodyTop + layout.headBodyGap + head.radius;

  return {
    headY: headCenterY,
    shoulderY,
    shoulderZ,
    elbowY,
    upperArmLength,
    forearmCenterY,
    handCenterY,
    forearmX: layout.forearmXOffset,
    // Off `bodyTop`, not the (now overridable) `shoulderY` — `layout.shoulderY` moves where
    // the arm attaches, not the body's own proportions, and a waist is a body fact (see the
    // field doc). Before `layout.shoulderY` existed the two were always equal; keeping this
    // on `bodyTop` is what lets a dancer's shoulder height move without dragging her waist,
    // and the couple's joined-hand hold height (`arm-pose.ts` picks the taller dancer's
    // `waistY`), down to the floor with it.
    waistY: bodyTop * WAIST_OF_SHOULDER,
  };
}

/** Convert degrees to radians. */
export function deg2rad(d: number): number {
  return (d * Math.PI) / 180;
}

/**
 * One rigid part of a character for clearance purposes: a vertical segment
 * `[y0, y1]` (a sphere is zero-length) with an effective lateral radius.
 */
export interface RigidPart {
  readonly y0: number;
  readonly y1: number;
  readonly radius: number;
}

/**
 * The rigid parts of a character — the body capsule and the head — as
 * {@link RigidPart}s for pairwise clearance (ADR-0012).
 *
 * Arms and hands are excluded deliberately. They are articulated, real square
 * dancers brush arms on a pass, and arm contact is the dance's tactile channel —
 * how arms look in a close pass is pose work, not spacing work.
 *
 * "Lateral" means side-to-side. Forward/back overhangs — `head.offsetZ`, a
 * forward lean — do **not** count: dancers pass each other side-on in lanes, and
 * a forward-jutting caricature head never narrows the lane gap. Sideways
 * contributions (`head.offsetX`, `leanZ`) count conservatively.
 */
export function rigidParts(
  shape: CharacterBodyShape,
  bodyCenterY: number = NPC_BODY_CENTER_Y,
): readonly RigidPart[] {
  const { body, head } = shape;
  const lateralLean = Math.sin(deg2rad(Math.abs(body.leanZ))) * (body.height / 2);
  const headCenterY = computePositions(shape, bodyCenterY).headY + head.offsetY;
  return [
    {
      y0: bodyCenterY - body.height / 2,
      y1: bodyCenterY + body.height / 2,
      radius: body.radius + lateralLean,
    },
    {
      y0: headCenterY,
      y1: headCenterY,
      radius: head.radius + Math.abs(head.offsetX),
    },
  ];
}

/** Vertical gap between two parts' segments; 0 when their spans overlap. */
function segmentGap(a: RigidPart, b: RigidPart): number {
  return Math.max(0, Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1));
}

/**
 * The smallest side-by-side distance at which no rigid part of one character
 * touches any rigid part of the other.
 *
 * 3D-honest rather than a disc sum: parts at different heights need less
 * lateral room — a child's head passes under an adult's, and a pair only needs
 * `√((r₁+r₂)² − dy²)` where their heights come within `r₁+r₂`. This is what
 * keeps mixed squares close enough to touch (ADR-0012).
 */
export function lateralClearance(
  a: readonly RigidPart[],
  b: readonly RigidPart[],
): number {
  let needed = 0;
  for (const pa of a) {
    for (const pb of b) {
      const rsum = pa.radius + pb.radius;
      const dy = segmentGap(pa, pb);
      if (dy >= rsum) continue;
      needed = Math.max(needed, Math.sqrt(rsum * rsum - dy * dy));
    }
  }
  return needed;
}

/**
 * Euler rotation [x, y, z] in radians for each hand.
 * Left hand mirrors Y and Z for natural symmetry.
 */
export function handRotations(pose: HandPose): {
  left: [number, number, number];
  right: [number, number, number];
} {
  const [rx, ry, rz] = pose.rotation;
  return {
    right: [deg2rad(rx), deg2rad(ry), deg2rad(rz)],
    left:  [deg2rad(rx), deg2rad(-ry), deg2rad(-rz)],
  };
}

/**
 * A 3×3, row-major. Small enough to pass by value and plain enough that the geometry
 * layer can use one without importing a renderer.
 */
export type Mat3 = readonly number[];

/**
 * The hand as it is **drawn**, as a linear map from the unit sphere — this pose's
 * `flattenZ` and its own `rotation`, in the forearm group's frame.
 *
 * 🔴 It exists because `radius` is not how big a hand is. A hand mesh is a sphere of
 * `radius` *flattened* to `flattenZ` in z and then rotated, so the distance from its centre
 * to its surface is between `radius · flattenZ` and `radius` depending which way you ask —
 * Myco's open hand is 0.11 across and 0.025 thick. Everything that asked `handRadius` how far
 * a hand reaches has been asking about a ball that is not drawn, and the couple's stacked
 * palms are where that showed: solved tangent, drawn 0.0415 apart.
 *
 * Built here rather than in `arm-pose` on purpose. This is the **renderer's** composition —
 * `Dancer` puts a `sphereGeometry(radius)` inside a mesh with `scale=[1,1,flattenZ]` and
 * `rotation=handRotations(pose)[side]`, and three composes local matrices as `T·R·S` — so it
 * belongs beside `handRotations`, next to the numbers it reads. `arm-pose` stays free of
 * three, and gets a matrix instead of a second opinion about how a hand is built.
 */
export function handDrawnMap(pose: HandPose, side: "left" | "right"): Mat3 {
  const r = handRotations(pose)[side];
  const e = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(r[0], r[1], r[2]))
    .elements; // column-major: e[c * 4 + row]
  const sx = pose.radius;
  const sy = pose.radius;
  const sz = pose.radius * pose.flattenZ;
  return [
    e[0] * sx, e[4] * sy, e[8] * sz,
    e[1] * sx, e[5] * sy, e[9] * sz,
    e[2] * sx, e[6] * sy, e[10] * sz,
  ];
}

// ---------------------------------------------------------------------------
// Storage

function load(): Record<string, unknown> {
  const all = readStoredJson(STORAGE_KEY);
  return isRecord(all) ? all : {};
}

function save(shapes: Record<string, unknown>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(shapes));
  } catch {}
}

function defaultsForId(id: string): CharacterBodyShape {
  if (id === "player") return PLAYER_DEFAULTS;
  if (id === "myco")   return MYCO_DEFAULTS;
  if (id === "ember")  return EMBER_DEFAULTS;
  if (id === "ryan")   return RYAN_DEFAULTS;
  if (id === "sprout") return SPROUT_DEFAULTS;
  return NPC_DEFAULTS;
}

/**
 * How somebody looks in townage before anybody changes them. The dance floor's made-up dancers, and the arms worked out for them ahead of time, come from {@link PLAYER_DEFAULTS} and
 * {@link RYAN_DEFAULTS} as they were, so those stay, and {@link getBodyShape} goes by them: townage asks {@link getLook}.
 */
const lookForId = (id: string): CharacterBodyShape => (id === "player" ? PLAYER_LOOK : id === "ryan" ? RYAN_LOOK : defaultsForId(id));

/** A saved number, or `undefined` when the field is missing or isn't one. */
function num(v: unknown): number | undefined {
  return isNumber(v) ? v : undefined;
}

/** A saved `[x, y, z]`, or `undefined` when the field is missing or isn't one. */
function vec3(v: unknown): [number, number, number] | undefined {
  if (!Array.isArray(v) || v.length !== 3) return undefined;
  const items: unknown[] = v;
  const [x, y, z] = items;
  return isNumber(x) && isNumber(y) && isNumber(z) ? [x, y, z] : undefined;
}

/** The fields of a saved section; `{}` when it's missing or isn't an object. */
function section(v: unknown): Record<string, unknown> {
  return isRecord(v) ? v : {};
}

/**
 * A hand pose from its saved fields over `d`; `flattenY` is the old name for `flattenZ`. A pose
 * without `handForearmGap` takes the default's, not the layout's old gap: the old migration meant
 * to carry that gap over but never did (the defaults were spread in first), so this keeps what
 * players already see.
 */
function handPose(raw: Record<string, unknown>, d: HandPose): HandPose {
  return {
    radius:         num(raw.radius) ?? d.radius,
    flattenZ:       num(raw.flattenZ) ?? num(raw.flattenY) ?? d.flattenZ,
    widthSegments:  num(raw.widthSegments) ?? d.widthSegments,
    heightSegments: num(raw.heightSegments) ?? d.heightSegments,
    rotation:       vec3(raw.rotation) ?? d.rotation,
    handForearmGap: num(raw.handForearmGap) ?? d.handForearmGap,
  };
}

/**
 * Migrate and fill defaults for any missing fields (handles schema evolution). A saved field is
 * kept when it has its field's type; anything else falls back as a missing one would.
 */
function migrate(raw: unknown, id: string, defaults = defaultsForId(id)): CharacterBodyShape {
  if (!isRecord(raw)) return structuredClone(defaults);

  const r = raw;
  const rawHand = section(r.hand);
  const rawLayout = section(r.layout);

  // Old flat HandShape → { open, closed }: the flat fields become the open pose, at rest.
  const hand: HandShape = isRecord(rawHand.open)
    ? {
        open:   handPose(rawHand.open, defaults.hand.open),
        closed: handPose(section(rawHand.closed), defaults.hand.closed),
      }
    : {
        open:   handPose(rawHand, { ...defaults.hand.open, rotation: [0, 0, 0] }),
        closed: structuredClone(defaults.hand.closed),
      };

  // An old `elbowYFromBodyCenter` can't be turned into `upperArmSpacing` without the body, so a
  // layout missing `upperArmSpacing` takes the default either way.
  const layout: BodyLayout = {
    forearmXOffset:  num(rawLayout.forearmXOffset) ?? defaults.layout.forearmXOffset,
    upperArmSpacing: num(rawLayout.upperArmSpacing) ?? defaults.layout.upperArmSpacing,
    headBodyGap:     num(rawLayout.headBodyGap) ?? defaults.layout.headBodyGap,
    shoulderY:       num(rawLayout.shoulderY) ?? defaults.layout.shoulderY,
  };

  // Body color: saved value → NPC config color → default
  // "#5a5a6e" is the old generic NPC_DEFAULTS.bodyColor that got written for all NPCs
  // before per-NPC config colors were respected — treat it as "not set" so we upgrade.
  const OLD_GENERIC_NPC_COLOR = "#5a5a6e";
  const savedColor = typeof r.bodyColor === "string" ? r.bodyColor : null;
  const npcConfigColor = getNpcById(id)?.appearance.bodyColor;
  const bodyColor = (savedColor && savedColor !== OLD_GENERIC_NPC_COLOR)
    ? savedColor
    : (npcConfigColor ?? defaults.bodyColor);

  // Default iris: player = black, ryan = blue, others = RGB complement of body color
  const isPlayer = id === "player";
  const defaultIrisColor = isPlayer
    ? "#000000"
    : id === "ryan"
      ? "#4a90d9"
      : complementaryColor(bodyColor);

  const rawHead = section(r.head);
  const rawBody = section(r.body);
  const rawForearm = section(r.forearm);

  return {
    head: {
      radius:         num(rawHead.radius) ?? defaults.head.radius,
      widthSegments:  num(rawHead.widthSegments) ?? defaults.head.widthSegments,
      heightSegments: num(rawHead.heightSegments) ?? defaults.head.heightSegments,
      rotation:       vec3(rawHead.rotation) ?? defaults.head.rotation,
      offsetX:        num(rawHead.offsetX) ?? 0,
      offsetY:        num(rawHead.offsetY) ?? 0,
      offsetZ:        num(rawHead.offsetZ) ?? 0,
    },
    body: {
      radius:         num(rawBody.radius) ?? defaults.body.radius,
      height:         num(rawBody.height) ?? defaults.body.height,
      capSegments:    num(rawBody.capSegments) ?? defaults.body.capSegments,
      radialSegments: num(rawBody.radialSegments) ?? defaults.body.radialSegments,
      leanX:          num(rawBody.leanX) ?? 0,
      leanZ:          num(rawBody.leanZ) ?? 0,
    },
    forearm: {
      topRadius:      num(rawForearm.topRadius) ?? defaults.forearm.topRadius,
      bottomRadius:   num(rawForearm.bottomRadius) ?? defaults.forearm.bottomRadius,
      height:         num(rawForearm.height) ?? defaults.forearm.height,
      radialSegments: num(rawForearm.radialSegments) ?? defaults.forearm.radialSegments,
    },
    hand,
    layout,
    eyes: migrateEyes(r.eyes, isPlayer, defaultIrisColor),
    bodyColor,
  };
}

export function getBodyShape(id: string): CharacterBodyShape {
  const all = load();
  return migrate(all[id], id);
}

/** How they look in townage. Resetting used to save the look of the time, so one that's just as the player or Ryan came before 2026-12-30 is nobody's choice, and gives way to the new one. */
export function getLook(id: string): CharacterBodyShape {
  const look = lookForId(id);
  const saved = migrate(load()[id], id, look);
  const was = defaultsForId(id);
  return look !== was && JSON.stringify(saved) === JSON.stringify(migrate(was, id, was)) ? structuredClone(look) : saved;
}

export function setBodyShape(id: string, shape: CharacterBodyShape): void {
  save({ ...load(), [id]: shape });
}

export function resetBodyShape(id: string): CharacterBodyShape {
  const fresh = structuredClone(lookForId(id));
  save({ ...load(), [id]: fresh });
  return fresh;
}
