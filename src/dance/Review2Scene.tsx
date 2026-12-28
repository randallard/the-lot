/**
 * 🧪 The posing screen — **a prototype of the controls, not yet of the posing.** (2026-10-18)
 *
 * Reached at `#review2`, `#review2=<figure>/<beau>-<belle>`, or `…/only` for one couple alone.
 *
 * The 10-11 change of approach — *Ryan poses, the rules check* — needs a screen whose whole job
 * is putting two bodies where Ryan wants them along a move and keeping those moments as
 * keyframes. `#review` grew a lab bench of dials over a month of solver work; this starts again
 * with none of it, beside it rather than in place of it.
 *
 * | Control | State |
 * |---|---|
 * | pairing — figure, the 25-pairing list, swap | ✅ real (the live `DanceFloor`) |
 * | play / pause · step ±1/10 · scrub | ✅ real (the floor's own clock and `seek`) |
 * | click a body part → its name and dials | ✅ real — every dial **reads** the drawn pose (`pose-dials.ts`) |
 * | turning a dial, couple width | ✅ moves the **drawn** pose (`applyToRigs`), not the solver; no rule keeps anything else right |
 * | keyframes, the drawer, accept & lock | ✅ real — an event log in IndexedDB (`pose-events.ts`, `pose-store.ts`) |
 * | save / load | ✅ real — an event bundle; load merges, never overwrites |
 * | play: my keyframes | ✅ each couple eases in and out between its own keyframes (`sampleTrack`), blending with the solver at the edges |
 *
 * **Every couple vs one couple.** With no pairing highlighted in the drawer, a keyframe goes
 * straight to **every couple that isn't locked**. With a pairing highlighted, it goes to that
 * couple alone, on top of everyone's, and that couple is marked for review. A couple accepted
 * and locked keeps its timeline through both. See `pose-events.ts`.
 *
 * **State** follows ADR-0065. The facts are the event log; where you are by pairing is the URL;
 * the moment, the selection and the dial edits are one pure reducer (`review2-session.ts`).
 * Everything the screen shows is derived from those three. What stays local is either a
 * measurement (the rig readings, where the modal fits) or the floor's own clock, read on pause.
 *
 * See `work/square-dance-planning/review2/` for the plan and what each stub is waiting on.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { DanceFloor } from "./DanceFloor";
import { getBodyShape, type CharacterBodyShape } from "../services/body-shapes";
import { castRoster } from "../config/npcs";
import { REVIEW2_FIGURES, isSolved, roleOf } from "./review2-figures";
import { SolvedFloor } from "./SolvedFloor";
import { BAKED_TRACKS } from "./all-bakes";
import { findBake, isBakedTrack, type BakedTrack } from "./baked-tracks";
import { fullChange, measureStarThru, SOLVE_WEIGHTS, starThruBake, starThruProblem, steering, type Steer } from "./star-thru-solve";
import { VERDICT_FORMAT, type SolveVerdict } from "./solve-verdict";
import { SCHEDULE } from "./whole-move";
import { solveInWorkers } from "./whole-move-client";
import { pairingId, reviewPairings } from "./review-route";
import { poseTargetId, review2Hash, review2Target, type PoseTarget } from "./review2-route";
import { EDGE_BLEND, PARTS, WIDTH_KEY, applyToRigs, dialKey, isPartId, readRigs, sampleTrack, type Aspect, type PartId } from "./pose-dials";
import {
  fromBundle,
  lockedBehind,
  makeEvent,
  pairingTimeline,
  reduce,
  reviewFlag,
  timelinesOf,
  toBundle,
  type DialKey,
  type Keyframe,
  type PoseEvent,
  type PoseEventBody,
  type ReviewFlag,
  type Source,
} from "./pose-events";
import { downloadText, openPoseStore, type PoseStore } from "./pose-store";
import { toWorld, type Coord } from "./couple-disk";
import { PhoneControls, SolvePanel, type Solving } from "./Review2Phone";
import { usePhonePortrait } from "./use-phone-portrait";
import {
  editsHere,
  initialSession,
  PANEL_OPACITY_MIN,
  isMuted,
  keyframeHere,
  keyframeToKeep,
  reduce as reduceSession,
  restoreSession,
  sameMoment,
  setHere,
  snapshotSession,
  SPACING,
  type Anchor,
  type Session, torsoHere } from "./review2-session";
import { isNumber, isRecord, isString, readStoredJson } from "../services/json-guards";

const ORBIT_TARGET: [number, number, number] = [0, 0.9, 0];
const BOTTOM_HEIGHT = 128;
const DRAWER_WIDTH = 400;
const WIDTH_NUDGE = 2;
/**
 * 🧪 A set of four is two couples, about 2.5 m by 2 m, so the crowd spreads out for one (10-28).
 * Scales the spacing as drawn, not the spacing dial, so going back to a couple figure is unchanged.
 */
const SET_SPREAD = 2;

/** A keyframe on the timeline at the bottom, and where it came from. */
interface Shown {
  readonly keyframe: Keyframe;
  readonly source: Source;
}

const pct = (t: number) => `${(t * 100).toFixed(0)}%`;
const signed = (v: number) => `${v > 0 ? "+" : ""}${String(Math.round(v * 10) / 10)}`;

// ── Styles ─────────────────────────────────────────────────────────────────────────────────

const card: React.CSSProperties = {
  position: "absolute",
  background: "rgba(255,255,255,0.97)",
  border: "1px solid #ccc",
  borderRadius: 8,
  boxShadow: "0 4px 18px rgba(0,0,0,0.18)",
  padding: 12,
  fontSize: 13,
  zIndex: 2,
};
const stub: React.CSSProperties = { color: "#a35d00", fontSize: 11 };

// ── This browser's view (the top bar folded, the part card's opacity) ──────────────────────
// A convenience per viewer, not the work: lost with the site data, and the screen is fine without.

const VIEW_KEY = "townage-review2-view";

function readView(): Partial<Pick<Session, "topOpen" | "panelOpacity">> {
  try {
    const v = readStoredJson(VIEW_KEY);
    if (!isRecord(v)) return {};
    return {
      ...(typeof v.topOpen === "boolean" ? { topOpen: v.topOpen } : {}),
      ...(typeof v.panelOpacity === "number" ? { panelOpacity: Math.min(1, Math.max(PANEL_OPACITY_MIN, v.panelOpacity)) } : {}),
    };
  } catch {
    return {};
  }
}

function writeView(v: Pick<Session, "topOpen" | "panelOpacity">): void {
  try {
    localStorage.setItem(VIEW_KEY, JSON.stringify(v));
  } catch {
    // Private window or blocked storage: it just isn't remembered.
  }
}

// ── This tab's place (2026-12-26) ──────────────────────────────────────────────────────────
// Where you are, your unkept dials and the camera, put back after a reload: a phone reloads the page
// on every app switch. `sessionStorage`, so it is this tab's only and a new tab opens clean.

const PLACE_KEY = "townage-review2-place";
const TRIALS_KEY = "townage-review2-trials";
const CAMERA_KEY = "townage-review2-camera";

function readTab(key: string): unknown {
  try {
    const raw = sessionStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

const bakeUnder = (trial: BakedTrack) => BAKED_TRACKS.find((k) => k.call === trial.call && k.grow === trial.grow && k.bodies.join() === trial.bodies.join());
/** A solve made on this screen, and the keyframes that steered it. */
interface Trial { readonly bake: BakedTrack; readonly steers: readonly Steer[] }
const isSteer = (x: unknown): x is Steer => isRecord(x) && isNumber(x.t) && isNumber(x.weight) && isRecord(x.values) && Array.isArray(x.setKeys);
function readTrials(): ReadonlyMap<string, Trial> {
  const raw = readTab(TRIALS_KEY);
  const out = new Map<string, Trial>();
  // Only over the bake it was compared with: once that's re-baked, a solve from before would hide the new one.
  if (isRecord(raw)) for (const [id, v] of Object.entries(raw)) if (isRecord(v) && isBakedTrack(v.bake) && v.over === bakeUnder(v.bake)?.note) out.set(id, { bake: v.bake, steers: Array.isArray(v.steers) ? v.steers.filter(isSteer) : [] });
  return out;
}
function writeTab(key: string, v: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Blocked or full storage: a reload just starts fresh.
  }
}

const btn: React.CSSProperties = { padding: "3px 9px", fontSize: 13, cursor: "pointer" };

const SOURCE_COLOR: Readonly<Record<Shown["source"], string>> = {
  general: "#8a8a84",
  own: "#d4561e",
  hidden: "transparent",
};
const SOURCE_LABEL: Readonly<Record<Shown["source"], string>> = {
  general: "every couple (except locked)",
  own: "this couple's own",
  hidden: "general, hidden for this couple",
};
const FLAG: Readonly<Record<ReviewFlag, ReactNode>> = {
  none: null,
  custom: <span style={{ color: "#d4561e", fontSize: 11 }} title="has keyframes of its own">✎ custom — review</span>,
  stale: <span style={{ color: "#b03a2e", fontSize: 11, fontWeight: 600 }} title="every couple's timeline changed after this couple's own keyframes were made">⚠ custom, every couple's changed since — review</span>,
  locked: <span style={{ color: "#2e7d4f", fontSize: 11, fontWeight: 600 }} title="accepted at this timeline; changes to every couple pass it by">🔒 accepted</span>,
};
/** The same marks, as text for the pairing list's options. */
const FLAG_TEXT: Readonly<Record<ReviewFlag, string>> = { none: "", custom: "✎ ", stale: "⚠ ", locked: "🔒 " };

const POPOVER_WIDTH = 320;

/**
 * A 🧪 label that says more on hover — what the stub will do once it is built, and what it is
 * waiting on. A positioned popover rather than a `title`, because these run to a paragraph and a
 * native tooltip is slow to appear and cannot wrap. `fixed`, so the scrolling modal cannot clip it.
 */
function Explain({ children, why }: { children: ReactNode; why: ReactNode }) {
  const [at, setAt] = useState<{ x: number; y: number; above: boolean } | null>(null);
  return (
    <span
      style={{ ...stub, borderBottom: "1px dotted #a35d00", cursor: "help" }}
      onMouseEnter={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = Math.min(Math.max(8, r.left), window.innerWidth - POPOVER_WIDTH - 8);
        const above = r.top > window.innerHeight / 2;
        setAt({ x, y: above ? window.innerHeight - r.top + 6 : r.bottom + 6, above });
      }}
      onMouseLeave={() => { setAt(null); }}
    >
      {children}
      {at !== null && (
        <span
          style={{
            position: "fixed", left: at.x, width: POPOVER_WIDTH, zIndex: 10,
            ...(at.above ? { bottom: at.y } : { top: at.y }),
            background: "#fffaf0", color: "#333", border: "1px solid #d9b77a", borderRadius: 6,
            boxShadow: "0 4px 14px rgba(0,0,0,0.2)", padding: "8px 10px", fontSize: 12, lineHeight: 1.45,
            whiteSpace: "normal", pointerEvents: "none",
          }}
        >
          {why}
        </span>
      )}
    </span>
  );
}

const MODAL_WIDTH = 380;
const MODAL_GAP = 16;
const MODAL_TOP = 64;

/**
 * Beside the couple, on the side of the part that was clicked — so the dials are a short move from
 * the click and cover neither dancer. The other side if that one has no room; if neither does, the
 * roomier side, pulled into the window (and then it overlaps, which beats leaving the screen).
 * `limit` is the right edge of the usable area — the window, less the drawer when it is open.
 */
function placeModal(a: Anchor, height: number, limit: number): { left: number; top: number; maxHeight: number } {
  const leftX = a.left - MODAL_GAP - MODAL_WIDTH;
  const rightX = a.right + MODAL_GAP;
  const fitsLeft = leftX >= 8;
  const fitsRight = rightX + MODAL_WIDTH <= limit - 8;
  const nearLeft = a.clickX < (a.left + a.right) / 2;
  let x: number;
  if (nearLeft && fitsLeft) x = leftX;
  else if (!nearLeft && fitsRight) x = rightX;
  else if (fitsLeft) x = leftX;
  else if (fitsRight) x = rightX;
  else x = a.left > limit - a.right ? 8 : limit - MODAL_WIDTH - 8;
  const floor = window.innerHeight - BOTTOM_HEIGHT - 10;
  const top = Math.min(Math.max(MODAL_TOP, a.clickY - Math.min(height, 260) / 2), Math.max(MODAL_TOP, floor - height));
  return { left: x, top, maxHeight: floor - top };
}

/**
 * Reads every dial off the drawn rigs, a few times a second — inside the canvas because the rigs
 * are. Paused, the values stop changing and so does the panel; playing, the dials follow the move.
 */
function RigReader({ focus, shapes, onRead }: { focus: string; shapes: readonly CharacterBodyShape[]; onRead: (v: Record<DialKey, number>) => void }) {
  const { scene } = useThree();
  const last = useRef(-1);
  useFrame(({ clock }) => {
    if (clock.elapsedTime - last.current < 0.15) return;
    last.current = clock.elapsedTime;
    const couple = scene.getObjectByName(`couple:${focus}`);
    if (couple !== undefined) onRead(readRigs(couple.getObjectsByProperty("name", "dancer"), shapes));
  });
  return null;
}

/**
 * Puts one couple's pose onto its drawn rigs, every frame, **after** the floor has posed them.
 * Mounted after the couple's `DanceFloor`, so its frame callback runs second.
 *
 * - `track`: playing my keyframes. The couple's timeline is sampled at the floor's clock, eased
 *   in and out between keyframes, and blended with the solver's pose into the first and out of the
 *   last. That pose is read off the rig **before** this writes over it: every frame while playing
 *   (the floor re-poses every frame), and on the frame of each seek while paused (the floor poses
 *   once, then holds).
 * - `values`: what's set at this moment (a keyframe here, unkept edits), on top of either.
 *
 * When either goes away the screen re-seeks every floor, which puts the solver's pose back.
 */
function PoseOverride({ id, shapes, values, track, clock, playing, seekToken }: {
  id: string;
  shapes: readonly CharacterBodyShape[];
  values: Readonly<Record<DialKey, number>> | undefined;
  track: readonly Keyframe[] | undefined;
  clock: { readonly current: number };
  playing: boolean;
  seekToken: number;
}) {
  const { scene } = useThree();
  const solver = useRef<Record<DialKey, number> | undefined>(undefined);
  const seen = useRef<number | null>(null);
  useFrame(() => {
    if (values === undefined && track === undefined) return;
    const couple = scene.getObjectByName(`couple:${id}`);
    if (couple === undefined) return;
    // Deep: the dancers sit inside the turn-around group, not directly under the couple.
    const rigs = couple.getObjectsByProperty("name", "dancer");
    if (track !== undefined && (playing || seen.current !== seekToken)) {
      solver.current = readRigs(rigs, shapes);
      seen.current = seekToken;
    }
    const sampled = track === undefined ? undefined : sampleTrack(track, clock.current, solver.current);
    if (values === undefined && sampled === undefined) return;
    applyToRigs(rigs, shapes, { ...sampled, ...values });
  });
  return null;
}

const FADE_SECONDS = 0.35;
/** A move shorter than this (spacing units) glides; anything longer fades out and back in. */
const GLIDE_UNDER = 0.75;
const GLIDE_RATE = 6;

/** Every material under a couple, faded together. Transparent only while fading, so a couple at rest draws exactly as before. */
function setOpacity(root: THREE.Object3D, opacity: number): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats as THREE.Material[] /* cast: `instanceof THREE.Mesh` gives `Mesh<any, any>`; a mesh's material is a Material or an array of them (ADR-0071) */) {
      const fading = opacity < 1;
      if (m.transparent !== fading) {
        m.transparent = fading;
        m.needsUpdate = true;
      }
      m.opacity = opacity;
    }
  });
}

/**
 * One couple's place on the floor. A short change of spot (a ring settling round a new focus)
 * glides there; a long one fades the couple out where it was and back in where it's going. A
 * change of **spacing** moves it straight there, because nobody changed places.
 */
function CoupleSlot({ id, coord, spacing, shown, named, turned, children }: { id: string; coord: Coord; spacing: number; shown: boolean; named: boolean; turned: boolean; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const label = useRef<HTMLDivElement>(null);
  const drawnAt = useRef<Coord>(coord);
  const fade = useRef<{ phase: "out" | "in"; t: number } | null>(null);
  useFrame((_, dt) => {
    const g = group.current;
    if (g === null) return;
    const target = coord;
    const off = Math.hypot(target[0] - drawnAt.current[0], target[1] - drawnAt.current[1]);
    if (fade.current === null && off > 1e-6) {
      if (off >= GLIDE_UNDER) fade.current = { phase: "out", t: 0 };
      else if (off < 1e-3) drawnAt.current = target;
      else {
        const k = Math.min(1, dt * GLIDE_RATE);
        const [x0, z0] = drawnAt.current;
        drawnAt.current = [x0 + (target[0] - x0) * k, z0 + (target[1] - z0) * k];
      }
    }
    const f = fade.current;
    if (f !== null) {
      f.t += dt / FADE_SECONDS;
      if (f.phase === "out" && f.t >= 1) {
        drawnAt.current = target;
        fade.current = { phase: "in", t: 0 };
      } else if (f.phase === "in" && f.t >= 1) {
        fade.current = null;
      }
      const now = fade.current;
      const opacity = now === null ? 1 : now.phase === "out" ? 1 - Math.min(1, now.t) : Math.min(1, now.t);
      setOpacity(g, opacity);
      if (label.current) label.current.style.opacity = String(opacity);
    }
    const { x, z } = toWorld(drawnAt.current, spacing);
    g.position.set(x, 0, z);
  });
  return (
    <group ref={group} name={`couple:${id}`} visible={shown}>
      {/* The couple stand centred on the slot, so half a turn here is exactly where a turn-under left them. */}
      <group rotation={[0, turned ? Math.PI : 0, 0]}>{children}</group>
      <Html position={[0, 2.5, 0]} center style={{ pointerEvents: "none" }} zIndexRange={[1, 0]}>
        <div ref={label} style={{ display: shown && named ? undefined : "none", fontSize: 11, color: "#444", background: "rgba(255,255,255,0.75)", padding: "1px 5px", borderRadius: 4, whiteSpace: "nowrap" }}>
          {id.replace("-", " → ")}
        </div>
      </Html>
    </group>
  );
}

/**
 * Glides the orbit camera to the focus couple: target and camera move by the same amount, so the
 * angle you were looking from is kept.
 */
function FollowFocus({ to }: { to: { x: number; z: number } }) {
  const controls = useThree((st) => st.controls) as unknown as { target: THREE.Vector3; update: () => void } | null /* cast: the scene's controls are the OrbitControls it mounts (ADR-0071) */;
  const camera = useThree((st) => st.camera);
  useFrame((_, dt) => {
    if (controls === null) return;
    const dx = to.x - controls.target.x;
    const dz = to.z - controls.target.z;
    if (Math.abs(dx) + Math.abs(dz) < 1e-4) return;
    const k = Math.min(1, dt * 4);
    controls.target.x += dx * k;
    controls.target.z += dz * k;
    camera.position.x += dx * k;
    camera.position.z += dz * k;
    controls.update();
  });
  return null;
}

/** Puts the camera back where this tab left it, and remembers it each time you let go of a drag or zoom. */
function RememberCamera() {
  const controls = useThree((st) => st.controls) as unknown as (THREE.EventDispatcher<{ end: object }> & { target: THREE.Vector3; update: () => void }) | null /* cast: the scene's controls are the OrbitControls it mounts (ADR-0071) */;
  const camera = useThree((st) => st.camera);
  useEffect(() => {
    if (controls === null) return;
    const v = readTab(CAMERA_KEY);
    if (Array.isArray(v) && v.length === 6 && v.every(isNumber)) {
      const [x = 0, y = 0, z = 0, tx = 0, ty = 0, tz = 0] = v;
      camera.position.set(x, y, z);
      controls.target.set(tx, ty, tz);
      controls.update();
    }
    const keep = () => { writeTab(CAMERA_KEY, [...camera.position.toArray(), ...controls.target.toArray()]); };
    controls.addEventListener("end", keep);
    return () => { controls.removeEventListener("end", keep); };
  }, [controls, camera]);
  return null;
}

/**
 * Lights the open part on the focus couple. Looked up every frame, because a new pairing, figure or
 * twirl remounts the meshes under it. An upper arm isn't drawn, so nothing lights for one.
 */
function LightPart({ focus, selected }: { focus: string; selected: Session["selected"] }) {
  const { scene } = useThree();
  const lit = useRef<{ mat: THREE.MeshStandardMaterial; was: number } | null>(null);
  useFrame(() => {
    const rig = selected === null ? undefined : scene.getObjectByName(`couple:${focus}`)?.getObjectsByProperty("name", "dancer")[selected.dancer];
    const mesh = selected === null ? undefined : rig?.getObjectByName(selected.part);
    const mat = mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial ? mesh.material : null;
    if (mat === (lit.current?.mat ?? null)) return;
    if (lit.current !== null) lit.current.mat.emissive.setHex(lit.current.was);
    lit.current = mat === null ? null : { mat, was: mat.emissive.getHex() };
    mat?.emissive.setHex(0x3355cc);
  });
  return null;
}

/** Focal length in px on a phone, so opening the dials crops the view instead of shrinking the dancers. */
const PHONE_FOCAL = 480;

function SteadyScale() {
  const camera = useThree((st) => st.camera);
  const height = useThree((st) => st.size.height);
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const was = camera.fov;
    camera.fov = 2 * Math.atan(height / (2 * PHONE_FOCAL)) * (180 / Math.PI);
    camera.updateProjectionMatrix();
    return () => { camera.fov = was; camera.updateProjectionMatrix(); };
  }, [camera, height]);
  return null;
}

/** A thin 0–100% strip of keyframe diamonds, for the drawer's rows. */
function MiniTimeline({ frames }: { frames: readonly Shown[] }) {
  return (
    <div style={{ position: "relative", height: 14, background: "#f0f0ec", borderRadius: 3, margin: "4px 0 2px" }}>
      {frames.map((f) => (
        <div
          key={f.keyframe.t}
          style={{
            position: "absolute", left: pct(f.keyframe.t), top: 3, width: 7, height: 7,
            transform: "translateX(-50%) rotate(45deg)",
            background: SOURCE_COLOR[f.source], border: `1px solid ${f.source === "hidden" ? "#999" : "#333"}`,
          }}
        />
      ))}
    </div>
  );
}

export function Review2Scene({ initialTarget }: { initialTarget: PoseTarget }) {
  const phone = usePhonePortrait();
  const [targetId, setTargetId] = useState(poseTargetId(initialTarget));
  const target = useMemo(() => review2Target(`#review2=${targetId}`) ?? initialTarget, [targetId, initialTarget]);
  const { figure, pairing, only } = target;
  const pid = pairingId(pairing);
  const loadedKey = `${pid}|${figure.id}`;

  const allIds = useMemo(() => reviewPairings().map(pairingId), []);
  const [session, dispatch] = useReducer(reduceSession, undefined, () => restoreSession({ ...initialSession(targetId, loadedKey, allIds, pid), ...readView(), ...(phone ? { allCouples: false } : {}) }, readTab(PLACE_KEY)));
  const { t, playing, selected, anchor, drawerOpen, topOpen, panelOpacity, openFrame, mode, everything, notice, layout, spacing, handsOnArc, accommodation, baked, allCouples, turnAround, turned } = session;
  useEffect(() => { dispatch({ type: "retarget", scope: targetId, loaded: loadedKey, focus: pid }); }, [targetId, loadedKey, pid]);

  useEffect(() => {
    const want = review2Hash(target);
    if (window.location.hash !== want) window.history.replaceState(null, "", want);
  }, [target]);
  useEffect(() => {
    const onHash = () => {
      const t = review2Target(window.location.hash);
      if (t !== null) setTargetId(poseTargetId(t));
    };
    window.addEventListener("hashchange", onHash);
    return () => { window.removeEventListener("hashchange", onHash); };
  }, []);

  const labels = useMemo(() => new Map(castRoster().map((c) => [c.id, c.label])), []);
  const pairName = (p: { beau: string; belle: string }) => `${labels.get(p.beau) ?? p.beau} → ${labels.get(p.belle) ?? p.belle}`;
  const four = isSolved(figure);
  const nameOf = (dancer: number) => {
    const role = roleOf(dancer);
    const id = role === "beau" ? pairing.beau : pairing.belle;
    return `${labels.get(id) ?? id} (${role}${four ? `, couple ${String(Math.floor(dancer / 2) + 1)}` : ""})`;
  };
  const go = (beau: string, belle: string, opts: { figureId?: string; only?: boolean } = {}) => {
    const p = reviewPairings().find((x) => x.beau === beau && x.belle === belle);
    const f = REVIEW2_FIGURES.find((x) => x.id === (opts.figureId ?? figure.id));
    if (p !== undefined && f !== undefined) setTargetId(poseTargetId({ figure: f, pairing: p, only: opts.only ?? only }));
  };

  // A set of four made from a pairing is that couple twice (`review2-figures.ts`).
  const castOf = useCallback((p: { beau: string; belle: string }) => (four ? [p.beau, p.belle, p.beau, p.belle] : [p.beau, p.belle]), [four]);
  const allShapes = useMemo(
    () => new Map(reviewPairings().map((p) => [pairingId(p), castOf(p).map((id) => getBodyShape(id))])),
    [castOf],
  );
  const shapes = useMemo(() => castOf(pairing).map((id) => getBodyShape(id)), [castOf, pairing]);
  const drawnSpacing = spacing * (four ? SET_SPREAD : 1);
  const focusAt = useMemo(() => toWorld(layout[pid] ?? [0, 0], drawnSpacing), [layout, pid, drawnSpacing]);

  // ── The event log ────────────────────────────────────────────────────────────────────────

  const store = useRef<PoseStore | null>(null);
  const [persistent, setPersistent] = useState<boolean | null>(null);
  const [events, setEvents] = useState<readonly PoseEvent[]>([]);
  useEffect(() => {
    let live = true;
    void openPoseStore().then(async ({ store: s, persistent: p }) => {
      const all = await s.all();
      if (!live) return;
      store.current = s;
      setPersistent(p);
      setEvents(all);
    });
    return () => { live = false; };
  }, []);
  const append = useCallback((...bodies: PoseEventBody[]) => {
    const made = bodies.map((b) => makeEvent(b));
    setEvents((prev) => [...prev, ...made]);
    void store.current?.append(made);
  }, []);

  const state = useMemo(() => reduce(events), [events]);
  const fig = useMemo(() => timelinesOf(state, figure.id), [state, figure.id]);
  const timeline: readonly Shown[] = useMemo(
    () => (only ? pairingTimeline(fig, pid) : fig.general.map((keyframe) => ({ keyframe, source: "general" as const }))),
    [fig, only, pid],
  );

  // ── Readings, and what's set here ──────────────────────────────────────────────────────
  //
  // A dial shows what the figure is doing (the reading) unless something is set at this moment:
  // the keyframe the playhead is on, with your unkept edits over it. All derived.

  const [readings, setReadings] = useState<Record<DialKey, number>>({});
  const lastReading = useRef("");
  const onRead = useCallback((v: Record<DialKey, number>) => {
    const s = JSON.stringify(v);
    if (s === lastReading.current) return;
    lastReading.current = s;
    setReadings(v);
  }, []);

  const hereRaw = keyframeHere(session, timeline);
  const here = hereRaw !== undefined && !isMuted(session, figure.id, pid, hereRaw.keyframe.t) ? hereRaw : undefined;
  const edits = editsHere(session);
  const set = setHere(here?.keyframe, edits);
  const valueOf = (k: DialKey) => set[k] ?? readings[k];
  const bare = session.sheet === "solve";

  /*
   * What each couple wears on top of the solver right now, paused: its own keyframe at this
   * moment (unless muted for it), plus the unkept dial edits wherever they'd land if kept. That's
   * the highlighted couple alone, or with nothing highlighted every unlocked couple without a
   * keyframe of its own here. Derived; the floors are re-posed whenever it changes.
   */
  const overrides = useMemo(() => {
    const out = new Map<string, Record<DialKey, number>>();
    // The Solve sheet compares two solves, so it shows them bare: with a keyframe on top, the pose
    // asked for would hide the pose the solve came up with.
    if (playing || bare) return out;
    for (const id of allIds) {
      const tl = only && id === pid ? timeline : pairingTimeline(fig, id);
      const k = tl.find((f) => f.source !== "hidden" && sameMoment(f.keyframe.t, t));
      const kept = k !== undefined && !isMuted(session, figure.id, id, t) ? k.keyframe : undefined;
      const takesEdits = only ? id === pid : !fig.locked.has(id) && k?.source !== "own";
      const v = setHere(kept, takesEdits ? edits : {});
      if (Object.keys(v).length > 0) out.set(id, v);
    }
    return out;
  }, [playing, bare, allIds, only, pid, timeline, fig, t, session, figure.id, edits]);
  /** Playing my keyframes: each couple's timeline, less what it hides and what's muted for it. */
  const tracks = useMemo(() => {
    const out = new Map<string, readonly Keyframe[]>();
    if (mode !== "keyframes" || bare) return out;
    for (const id of allIds) {
      const frames = pairingTimeline(fig, id)
        .filter((f) => f.source !== "hidden" && !isMuted(session, figure.id, id, f.keyframe.t))
        .map((f) => f.keyframe);
      if (frames.length > 0) out.set(id, frames);
    }
    return out;
  }, [mode, bare, allIds, fig, session, figure.id]);
  const overridesKey = useMemo(
    () => JSON.stringify([[...overrides.entries()], mode, bare, events.length, session.muted]),
    [overrides, mode, bare, events.length, session.muted],
  );
  const firstKey = useRef(overridesKey);
  useEffect(() => {
    if (overridesKey === firstKey.current) return;
    firstKey.current = overridesKey;
    dispatch({ type: "repose" });
  }, [overridesKey]);
  const setEdit = (k: DialKey, v: number | null) => { dispatch({ type: "edit", key: k, value: v }); };

  useEffect(() => {
    if (notice === null) return;
    const id = setTimeout(() => { dispatch({ type: "dismissNotice", n: notice.n }); }, 4000);
    return () => { clearTimeout(id); };
  }, [notice]);

  // ── Transport ────────────────────────────────────────────────────────────────────────────
  //
  // `t` is the fraction of the move, 0–1. While playing, the floor's clock is the truth and
  // is written straight to the DOM (onBeat must not set state); paused, `t` is state and the
  // floor is told where to stand by a seek.

  // The floor's clock, read every frame for the playhead and handed to the reducer on pause or a
  // step. Not a copy of `t`: while paused the two agree because the floor is standing at `t`.
  const clock = useRef(0);
  const looping = useRef(false);
  const lastBeat = useRef(0);
  const scrubRef = useRef<HTMLInputElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const readRef = useRef<HTMLSpanElement>(null);

  const seek = useMemo(
    () => ({ token: session.seekToken, beat: t * figure.beats, arch: "declared" as const }),
    // `t` deliberately left out: a seek is the token's to announce, and `t` also moves on pause.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session.seekToken, figure.beats],
  );

  const onBeat = useCallback(
    (beat: number) => {
      const frac = Math.min(1, Math.max(0, beat / figure.beats));
      clock.current = frac;
      if (headRef.current) headRef.current.style.left = pct(frac);
      if (scrubRef.current && playing) scrubRef.current.value = String(frac);
      if (readRef.current) readRef.current.textContent = phone ? beat.toFixed(2) : `${pct(frac)} · beat ${beat.toFixed(2)} / ${String(figure.beats)}`;
      // The floor wraps by itself, so a loop is seen as the beat jumping from near the end back
      // to near the start while playing; a scrub or step doesn't jump like that.
      if (playing && lastBeat.current > figure.beats * 0.8 && beat < figure.beats * 0.2) dispatch({ type: "wrapped" });
      lastBeat.current = beat;
      if (playing && beat >= figure.beats && !looping.current) {
        looping.current = true;
        setTimeout(() => { looping.current = false; dispatch({ type: "loop" }); }, 250);
      }
    },
    [figure.beats, playing, phone],
  );

  // Kept on every change, and once more as the page goes to the background, for the clock mid-play.
  useEffect(() => {
    const keep = () => { writeTab(PLACE_KEY, snapshotSession(session, clock.current)); };
    keep();
    document.addEventListener("visibilitychange", keep);
    window.addEventListener("pagehide", keep);
    return () => {
      document.removeEventListener("visibilitychange", keep);
      window.removeEventListener("pagehide", keep);
    };
  }, [session]);

  const seekTo = useCallback((to: number) => { dispatch({ type: "seek", to }); }, []);
  const togglePlay = useCallback(() => {
    dispatch(playing ? { type: "pause", at: clock.current } : { type: "play" });
  }, [playing]);
  const stepBy = useCallback((dir: 1 | -1) => {
    dispatch({ type: "step", dir, from: playing ? clock.current : t });
  }, [playing, t]);
  const nudgeWidth = useCallback((by: number) => {
    dispatch({ type: "nudge", key: WIDTH_KEY, by, base: set[WIDTH_KEY] ?? readings[WIDTH_KEY] ?? 0, min: 0, max: 300 });
  }, [set, readings]);

  // ── Selection: click a mesh, find its part and its dancer ────────────────────────────────

  // The click handler is created once; these let it reach the current pairing and navigation.
  const pidRef = useRef(pid);
  pidRef.current = pid;
  const goRef = useRef(go);
  goRef.current = go;

  // Where the modal fits is a measurement of the card and the window, not managed state.
  const modalRef = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<{ left: number; top: number; maxHeight: number } | null>(null);
  const isOpen = selected !== null;
  // Placed once per click (and on a resize or the drawer moving), from the card's own height — not
  // on every render, or opening a linked part's section would move the dials out from under the mouse.
  useLayoutEffect(() => {
    if (anchor === null || modalRef.current === null) return;
    const place = () => {
      const limit = window.innerWidth - (drawerOpen ? DRAWER_WIDTH : 0);
      if (modalRef.current !== null) setPlaced(placeModal(anchor, modalRef.current.offsetHeight, limit));
    };
    place();
    window.addEventListener("resize", place);
    return () => { window.removeEventListener("resize", place); };
  }, [anchor, isOpen, drawerOpen]);

  const onPick = useCallback((e: ThreeEvent<MouseEvent>) => {
    const obj = e.object;
    let couple: THREE.Object3D | null = obj;
    while (couple !== null && !couple.name.startsWith("couple:")) couple = couple.parent;
    // A hidden couple is still in the scene: let the click through to whatever is behind it.
    if (couple !== null && !couple.visible) return;
    e.stopPropagation();
    if (!isPartId(obj.name)) return;
    const clicked = couple?.name.slice("couple:".length);
    if (clicked !== undefined && clicked !== pidRef.current) {
      // Another couple: bring it to the centre rather than open its dials.
      const p = reviewPairings().find((x) => pairingId(x) === clicked);
      if (p !== undefined) goRef.current(p.beau, p.belle);
      return;
    }
    let rig: THREE.Object3D | null = obj;
    while (rig !== null && rig.name !== "dancer") rig = rig.parent;
    if (rig === null || rig.parent === null) return;
    const dancer = rig.parent.children.filter((c) => c.name === "dancer").indexOf(rig);
    if (dancer < 0) return;
    // Where the couple stands on screen right now: both dancers' boxes, projected.
    const box = new THREE.Box3();
    for (const d of rig.parent.children) if (d.name === "dancer") box.expandByObject(d);
    const canvas = e.nativeEvent.target;
    if (!(canvas instanceof Element)) return;
    const rect = canvas.getBoundingClientRect();
    let left = Infinity;
    let right = -Infinity;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const v = new THREE.Vector3(x, y, z).project(e.camera);
      const sx = rect.left + ((v.x + 1) / 2) * rect.width;
      left = Math.min(left, sx);
      right = Math.max(right, sx);
    }
    dispatch({ type: "select", selected: { dancer, part: obj.name }, anchor: { left, right, clickX: e.nativeEvent.clientX, clickY: e.nativeEvent.clientY } });
  }, []);
  const closePart = useCallback(() => { dispatch({ type: "closePart" }); }, []);

  // ── Keyframes ────────────────────────────────────────────────────────────────────────────

  const setKeyframe = useCallback(() => {
    if (only && fig.locked.has(pid)) {
      dispatch({ type: "notify", text: "This couple is accepted and locked — unlock it in the drawer to change it" });
      return;
    }
    const at = playing ? clock.current : t;
    if (playing) dispatch({ type: "pause", at });
    const keyframe = keyframeToKeep(at, readings, set);
    append({ kind: "keyframe-set", figure: figure.id, scope: only ? { pairing: pid } : "all", keyframe });
    dispatch({ type: "kept", at: keyframe.t });
  }, [append, readings, set, figure.id, only, pid, playing, t, fig.locked]);

  // ── Solving from here ─────────────────────────────────────────────────────────────────────

  /** What's been solved on this screen, by couple. Kept in the tab, like your place: a phone reloads the page on every app switch. */
  const [trials, setTrials] = useState<ReadonlyMap<string, Trial>>(readTrials);
  useEffect(() => { writeTab(TRIALS_KEY, Object.fromEntries([...trials].map(([id, made]) => [id, { over: bakeUnder(made.bake)?.note, ...made }]))); }, [trials]);
  const canSolve = !four && figure.call === "star-thru";
  const couple = useMemo(() => [getBodyShape(pairing.beau), getBodyShape(pairing.belle)] as const, [pairing]);
  const bakeNow = useMemo(() => (canSolve ? findBake(BAKED_TRACKS, "star-thru", couple, "meet") : undefined), [canSolve, couple]);
  const bakedShare = bakeNow?.torso?.share ?? 1;
  const made = canSolve ? trials.get(pid) : undefined;
  const trial = made?.bake;
  const measured = useMemo(() => ({
    before: bakeNow === undefined ? undefined : measureStarThru(bakeNow, couple),
    after: trial === undefined ? undefined : measureStarThru(trial, couple),
  }), [bakeNow, trial, couple]);
  const unkept = Object.keys(edits).length > 0;
  const steers = useMemo(() => steering(fig, pid), [fig, pid]);
  const solveHere = async () => {
    if (!canSolve || session.solving !== null) return;
    let using = steers;
    if (unkept && !frozen) {
      // Kept first, so looking round the solve afterwards can't lose the pose that asked for it. The
      // event log only shows it on the next render, so it's added here by hand.
      const kept = keyframeToKeep(t, readings, set);
      setKeyframe();
      if (kept.setKeys.length > 0 && !fig.locked.has(pid)) using = [...steers.filter((k) => !sameMoment(k.t, kept.t)), { ...kept, weight: 1 }];
    }
    dispatch({ type: "solveStarted" });
    try {
      const share = torsoHere(session, bakedShare);
      const problem = starThruProblem({ pairing: pid, shapes: couple, steers: using, ...(bakeNow === undefined ? {} : { torso: { share, full: fullChange(bakeNow) } }) });
      const r = await solveInWorkers(problem.move, { ...SCHEDULE, weights: SOLVE_WEIGHTS }, SCHEDULE.tries, (done) => { dispatch({ type: "solveProgress", done }); });
      const { bake } = starThruBake(problem, r, "#review2");
      setTrials((prev) => new Map(prev).set(pid, { bake, steers: using }));
      dispatch({ type: "solveEnded", ok: true });
    } catch (e) {
      dispatch({ type: "solveEnded", ok: false });
      dispatch({ type: "notify", text: `The solve didn't finish: ${e instanceof Error ? e.message : String(e)}. Try it again.` });
    }
  };
  /** Keep: the dev server makes this solve the couple's bake. Either way it files it as an example. */
  const decide = async (verdict: "kept" | "tossed") => {
    if (made === undefined) return;
    const body: SolveVerdict<BakedTrack> = {
      format: VERDICT_FORMAT, version: 1, verdict, torso: made.bake.torso?.share ?? 1, measured, bake: made.bake,
      steers: made.steers.map((k) => ({ t: k.t, weight: k.weight, set: Object.fromEntries(k.setKeys.flatMap((key) => (k.values[key] === undefined ? [] : [[key, k.values[key]]]))) })),
    };
    // Off the floor before the answer: a kept one comes straight back as the bake, by hot reload.
    const drop = (from: ReadonlyMap<string, Trial>) => new Map([...from].filter(([id]) => id !== pid));
    try {
      const r = await fetch("/__solve-verdict", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error(await r.text());
      setTrials(drop);
      dispatch({ type: "repose" });
      dispatch({ type: "notify", text: verdict === "kept" ? `Kept: this is ${pairName(pairing)}'s ${figure.label} now` : "Tossed: back to how it was" });
    } catch (e) {
      dispatch({ type: "notify", text: `Not ${verdict}: ${e instanceof Error ? e.message : String(e)}. The solve is still here, so try again.` });
    }
  };
  const setOpenFrame = (at: number | null) => { dispatch({ type: "openFrame", at }); };

  const shown = timeline.find((f) => openFrame !== null && sameMoment(f.keyframe.t, openFrame)) ?? null;
  const generalAt = (at: number) => fig.general.some((k) => sameMoment(k.t, at));

  // A locked couple is read-only while it's the one being tuned.
  const frozen = only && fig.locked.has(pid);
  const lockedCount = fig.locked.size;
  const everyLabel = `every couple${lockedCount > 0 ? ` (not ${String(lockedCount)} locked)` : ""}`;
  /** What can be done to a keyframe from here, for both layouts. */
  const frameActions = (f: Shown): { label: string; run: () => void }[] => {
    const at = f.keyframe.t;
    const own = { figure: figure.id, scope: { pairing: pid }, t: at } as const;
    if (f.source === "general") {
      if (!only) return [{ label: "delete for every couple", run: () => { append({ kind: "keyframe-removed", figure: figure.id, scope: "all", t: at }); setOpenFrame(null); } }];
      return frozen ? [] : [{ label: "hide for this couple", run: () => { append({ kind: "keyframe-removed", ...own }); } }];
    }
    if (frozen) return [];
    const back = () => { append({ kind: "override-cleared", figure: figure.id, pairing: pid, t: at }); };
    if (f.source === "hidden") return [{ label: "bring back", run: back }];
    return [
      ...(generalAt(at) ? [{ label: "back to general's", run: back }] : []),
      { label: "delete", run: () => { append({ kind: "keyframe-removed", ...own }); if (!generalAt(at)) setOpenFrame(null); } },
    ];
  };
  const toggleLock = (id: string) => {
    append({ kind: fig.locked.has(id) ? "unlocked" : "locked", figure: figure.id, pairing: id });
  };

  // ── Save / load ──────────────────────────────────────────────────────────────────────────

  const fileRef = useRef<HTMLInputElement>(null);
  const save = () => {
    downloadText(`townage-pose-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(toBundle(events), null, 1));
  };
  // Dev server only (vite.config.ts `save-to-downloads`): posing on the phone over Tailscale, the
  // bundle lands in ~/Downloads on the dev machine, where the bake scripts read it.
  const saveToDevMachine = async () => {
    try {
      const r = await fetch("/__pose-bundle", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(toBundle(events), null, 1) });
      if (!r.ok) throw new Error(await r.text());
      const body: unknown = await r.json();
      const path = isRecord(body) && isString(body["path"]) ? body["path"] : "(no path in the reply)";
      dispatch({ type: "sent", count: events.length });
      dispatch({ type: "notify", text: `Sent to the dev machine: ${path.split("/").at(-1) ?? path}, ${String(events.length)} change${events.length === 1 ? "" : "s"} in all` });
    } catch (e) {
      dispatch({ type: "notify", text: `Not sent: ${String(e)}. Your keyframes are still here, so try again.` });
    }
  };
  const load = async (file: File) => {
    const got = fromBundle(await file.text());
    if ("error" in got) {
      dispatch({ type: "notify", text: `Didn't load ${file.name}: ${got.error}` });
      return;
    }
    const known = new Set(events.map((e) => e.id));
    const fresh = got.events.filter((e) => !known.has(e.id));
    await store.current?.append(fresh);
    setEvents((prev) => [...prev, ...fresh]);
    dispatch({ type: "notify", text: `Loaded ${file.name}: ${String(fresh.length)} new of ${String(got.events.length)} events — merged, nothing replaced` });
  };

  // ── Keys ─────────────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target instanceof HTMLElement ? e.target : null;
      if (e.ctrlKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        e.preventDefault();
        e.stopPropagation();
        dispatch({ type: "spacing", by: e.key === "ArrowUp" ? SPACING.nudge : -SPACING.nudge });
        return;
      }
      if (e.shiftKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
        // Captured ahead of a focused slider, which would otherwise take the arrow too.
        e.preventDefault();
        e.stopPropagation();
        nudgeWidth(e.key === "ArrowUp" ? WIDTH_NUDGE : -WIDTH_NUDGE);
        return;
      }
      if (el?.tagName === "INPUT" || el?.tagName === "SELECT" || el?.tagName === "TEXTAREA") return;
      if (e.key === " ") { e.preventDefault(); togglePlay(); }
      else if (e.key === "ArrowRight" || e.key === ".") stepBy(1);
      else if (e.key === "ArrowLeft" || e.key === ",") stepBy(-1);
      else if (e.key === "k") setKeyframe();
      else if (e.key === "Escape") dispatch({ type: "escape" });
    };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); };
  }, [nudgeWidth, togglePlay, stepBy, setKeyframe]);

  // The figure's own named moments, as landmarks behind the keyframes. Several steps can share a
  // beat (the turn-under styles), so they are grouped by where they fall.
  const landmarks = useMemo(() => {
    const at = new Map<number, string[]>();
    for (const s of figure.steps) {
      const f = s.pose.kind === "stand" ? 0 : s.pose.beat / figure.beats;
      at.set(f, [...(at.get(f) ?? []), s.label]);
    }
    return [...at.entries()].sort((a, b) => a[0] - b[0]);
  }, [figure]);

  const dialRow = (dancer: number, part: PartId, a: Aspect) => {
    const k = dialKey(dancer, part, a.id);
    const v = valueOf(k);
    const isSet = set[k] !== undefined;
    if (a.readOnly === true) {
      return (
        <div key={k} style={{ display: "grid", gridTemplateColumns: "128px 1fr 58px 20px", gap: 6, alignItems: "center", margin: "3px 0", color: "#777" }}>
          <span style={{ fontSize: 12 }}>{a.label}</span>
          <span style={{ fontSize: 11, fontStyle: "italic" }}>readout — follows the upper arm and forearm</span>
          <span style={{ fontVariantNumeric: "tabular-nums", fontSize: 12 }}>{v === undefined ? "—" : `${signed(v)}${a.unit}`}</span>
          <span />
        </div>
      );
    }
    return (
      <label key={k} style={{ display: "grid", gridTemplateColumns: "128px 1fr 58px 20px", gap: 6, alignItems: "center", margin: "3px 0" }}>
        <span style={{ fontSize: 12, fontWeight: isSet ? 600 : 400 }}>{isSet ? "● " : ""}{a.label}</span>
        <input
          type="range" min={a.min} max={a.max} step={a.step} value={v ?? 0} disabled={v === undefined || playing || frozen}
          onChange={(e) => { setEdit(k, Number(e.target.value)); }}
        />
        <span style={{ fontVariantNumeric: "tabular-nums", fontSize: 12, color: isSet ? "#000" : "#777" }}>
          {v === undefined ? "—" : `${signed(v)}${a.unit}`}
        </span>
        <button style={{ ...btn, padding: "0 4px" }} title="back to what the figure shows" disabled={!isSet || playing || frozen} onClick={() => { setEdit(k, null); }}>↺</button>
      </label>
    );
  };

  const describeKey = (k: DialKey) => {
    if (k === WIDTH_KEY) return { who: "couple", part: "", aspect: "width", unit: "cm" };
    const [d, part, aspect] = k.split(".") as [string, PartId, string] /* cast: a dial key is `<dancer>.<part>.<aspect>` (pose-events.ts) (ADR-0071) */;
    const spec = PARTS[part] as (typeof PARTS)[PartId] | undefined /* cast: a part from an older key may be missing, so `| undefined` (ADR-0071) */;
    const a = spec?.aspects.find((x) => x.id === aspect);
    return { who: nameOf(Number(d)), part: spec?.label ?? part, aspect: a?.label ?? aspect, unit: a?.unit ?? "" };
  };

  useEffect(() => { writeView({ topOpen, panelOpacity }); }, [topOpen, panelOpacity]);

  const widthValue = valueOf(WIDTH_KEY);
  const widthSet = set[WIDTH_KEY] !== undefined;
  const rightEdge = drawerOpen ? DRAWER_WIDTH : 0;

  const people = [...new Set(reviewPairings().map((p) => p.beau))].map((id) => ({ id, label: labels.get(id) ?? id }));
  const scene = (
    <Canvas shadows camera={{ position: [0, 3.2, 5.5], fov: 45 }}>
      <OrbitControls makeDefault target={ORBIT_TARGET} maxPolarAngle={Math.PI / 2} minDistance={1.5} maxDistance={40} />
      <FollowFocus to={focusAt} />
      <RememberCamera />
      {phone && <SteadyScale />}
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 8, 4]} intensity={1.4} castShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#e8e8e4" />
      </mesh>
      <gridHelper args={[400, 400, "#b9b9b3", "#d6d6d0"]} />
      {/* The focus couple's spot. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[focusAt.x, 0.005, focusAt.z]}>
        <ringGeometry args={four ? [2.1, 2.2, 64] : [1.05, 1.15, 48]} />
        <meshBasicMaterial color="#3355cc" />
      </mesh>
      {/* Every couple dances the same figure at the same moment, the focus couple in the
          middle of a filled disk of the other 24 (couple-disk.ts). Only the focus couple
          reports the clock and gets its dials read. */}
      <group onClick={onPick}>
        {reviewPairings().map((p) => {
          const id = pairingId(p);
          const coupleShapes = allShapes.get(id) ?? shapes;
          return (
            <CoupleSlot key={id} id={id} coord={layout[id] ?? [0, 0]} spacing={drawnSpacing} shown={allCouples || id === pid} named={!phone || allCouples} turned={turned}>
              {isSolved(figure) ? (
                <SolvedFloor
                  key={`${id}|${figure.id}`}
                  call={figure.solved}
                  cast={castOf(p)}
                  shapes={coupleShapes}
                  beats={figure.beats}
                  paused={!playing}
                  seek={seek}
                  {...(id === pid ? { onBeat } : {})}
                />
              ) : (
                <DanceFloor
                  key={`${id}|${figure.id}|${accommodation}|${String(baked)}`}
                  {...(accommodation === "coin" ? {} : { accommodation })}
                  baked={baked}
                  trial={session.take === "after" ? trials.get(id)?.bake : undefined}
                  call={figure.call}
                  {...(figure.sequence === undefined ? {} : { sequence: figure.sequence })}
                  {...(figure.waits === undefined ? {} : { waits: figure.waits })}
                  paused={!playing}
                  seek={seek}
                  {...(id === pid ? { onBeat } : {})}
                  shapes={coupleShapes}
                  joinArc={handsOnArc}
                />
              )}
              <PoseOverride key={`${id}|${figure.id}`} id={id} shapes={coupleShapes} values={overrides.get(id)} track={tracks.get(id)} clock={clock} playing={playing} seekToken={session.seekToken} />
            </CoupleSlot>
          );
        })}
      </group>
      <RigReader focus={pid} shapes={shapes} onRead={onRead} />
      <LightPart focus={pid} selected={selected} />
    </Canvas>
  );
  const fileInput = (
    <input
      ref={fileRef} type="file" accept="application/json,.json" style={{ display: "none" }}
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f !== undefined) void load(f);
        e.target.value = "";
      }}
    />
  );

  const solving: Solving | null = canSolve ? { ...measured, share: bakedShare, keyframes: steers.length, unkept: unkept && !frozen, run: () => { void solveHere(); }, decide: import.meta.env.DEV ? (v) => { void decide(v); } : null } : null;

  if (phone) {
    return (
      <div style={{ position: "fixed", inset: 0, height: "100dvh", display: "flex", flexDirection: "column", fontFamily: "system-ui, sans-serif", background: "#e8e8e4" }}>
        <div style={{ position: "relative", flex: "1 1 0", minHeight: 0 }}>
          {scene}
          {notice !== null && (
            <div role="status" style={{ position: "absolute", left: 12, right: 12, bottom: 10, zIndex: 11, pointerEvents: "none", padding: "10px 14px", borderRadius: 8, background: "#1c2530", color: "#fff", fontSize: 15, overflowWrap: "anywhere" }}>
              {notice.text}
            </div>
          )}
        </div>
        {fileInput}
        <PhoneControls
          session={session} dispatch={dispatch} beats={figure.beats} landmarks={landmarks} timeline={timeline}
          set={set} valueOf={valueOf} frozen={frozen} dancers={castOf(pairing).map((_, d) => nameOf(d))}
          headRef={headRef} readRef={readRef} clock={clock} togglePlay={togglePlay} stepBy={stepBy} setKeyframe={setKeyframe}
          describeKey={describeKey} frameActions={frameActions}
          figure={figure} figures={REVIEW2_FIGURES} people={people} beau={pairing.beau} belle={pairing.belle} only={only} go={go}
          flagOf={(beau, belle) => reviewFlag(fig, `${beau}-${belle}`)} toggleLock={() => { toggleLock(pid); }}
          unsent={import.meta.env.DEV ? Math.max(0, events.length - session.sentCount) : null} send={() => { void saveToDevMachine(); }}
          solve={solving}
          save={save} load={() => fileRef.current?.click()} persistent={persistent}
        />
      </div>
    );
  }

  return (
    <div style={{ position: "fixed", inset: 0, fontFamily: "system-ui, sans-serif", background: "#f4f4f1" }}>
      {bare && (
        <div style={{ ...card, top: 60, right: rightEdge + 50, zIndex: 4, width: 350, maxWidth: "calc(100vw - 60px)", maxHeight: "calc(100dvh - 70px)", overflowY: "auto", padding: 0 }}>
          <section className="r2p" style={{ maxHeight: "none", borderRadius: 8 }} aria-label="Solve">
            <header><h2>Solve this couple</h2><button className="r2p-close" aria-label="Close Solve" onClick={() => { dispatch({ type: "sheet", to: null }); }}>×</button></header>
            <SolvePanel session={session} dispatch={dispatch} solve={solving} names={[labels.get(pairing.beau) ?? pairing.beau, labels.get(pairing.belle) ?? pairing.belle]} />
          </section>
        </div>
      )}
      {/* ── Pairing, save / load (folds away to a tab) ─────────────────────────── */}
      {!topOpen && (
        <button
          onClick={() => { dispatch({ type: "toggleTop" }); }}
          title="open the top bar"
          style={{ ...btn, position: "absolute", top: 0, left: 10, zIndex: 3, borderRadius: "0 0 6px 6px", border: "1px solid #ccc", borderTop: "none", background: "#fff", fontSize: 12 }}
        >
          ▾ review2 · {figure.label} · {pairName(pairing)}
        </button>
      )}
      <div style={{ ...card, top: 10, left: 10, display: topOpen ? "flex" : "none", gap: 8, alignItems: "center", flexWrap: "wrap", maxWidth: `calc(100vw - ${String(rightEdge + 40)}px)` }}>
        <button style={{ ...btn, padding: "0 5px" }} title="fold the top bar away" onClick={() => { dispatch({ type: "toggleTop" }); }}>▴</button>
        <strong>review2</strong>
        <select value={figure.id} onChange={(e) => { go(pairing.beau, pairing.belle, { figureId: e.target.value }); }}>
          {REVIEW2_FIGURES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
        <span>pairing</span>
        {/* All 25 in matrix order, as `#review` lists them — beau → belle. */}
        <select
          value={pid}
          onChange={(e) => {
            const p = reviewPairings().find((x) => pairingId(x) === e.target.value);
            if (p !== undefined) go(p.beau, p.belle);
          }}
        >
          {reviewPairings().map((p) => (
            <option key={pairingId(p)} value={pairingId(p)}>{FLAG_TEXT[reviewFlag(fig, pairingId(p))]}{pairName(p)}</option>
          ))}
        </select>
        <button style={btn} title="swap beau and belle" onClick={() => { go(pairing.belle, pairing.beau); }}>⇄</button>
        <span style={{ borderLeft: "1px solid #ddd", paddingLeft: 8 }} />
        <button style={{ ...btn, fontWeight: 600 }} aria-expanded={bare} onClick={() => { dispatch({ type: "sheet", to: bare ? null : "solve" }); }}>Solve</button>
        <button style={btn} onClick={save} title="download every keyframe event as one file">💾 save</button>
        {import.meta.env.DEV && <button style={btn} onClick={() => { void saveToDevMachine(); }} title="write every keyframe event to ~/Downloads on the dev machine">⬆ dev machine</button>}
        <button style={btn} onClick={() => fileRef.current?.click()} title="merge a saved file in — nothing already here is replaced">📂 load</button>
        {fileInput}
        {persistent === false && (
          <span style={{ color: "#b03a2e", fontSize: 12, fontWeight: 600 }}>not being kept — this browser won&apos;t give us IndexedDB; save before closing</span>
        )}
        <Explain
          why={
            <>
              <b>Real:</b> the pairing, play / pause / step / scrub, clicking a part, every dial&apos;s
              reading, and the keyframes (kept in this browser, and saved / loaded as a file).
              <br />
              <b>Dials move the drawn pose</b> while paused: exactly what you dial, on top of the
              solver, with nothing keeping holds or shoulders right. Keyframes show on every couple
              at their moment, and <b>play: my keyframes</b> eases every couple through its own.
            </>
          }
        >
          🧪 prototype — dials move the drawn pose; keyframes play
        </Explain>
      </div>

      {/* ── Scene ───────────────────────────────────────────────────────────────── */}
      <div style={{ position: "absolute", top: 0, left: 0, right: rightEdge, bottom: BOTTOM_HEIGHT }}>
        {scene}
      </div>

      {/* ── Notices: over the scene, because the end of the bottom panel is off a phone's screen ── */}
      {notice !== null && (
        <div
          role="status"
          style={{
            position: "absolute", bottom: BOTTOM_HEIGHT + 12, left: "50%", transform: "translateX(-50%)", zIndex: 11, pointerEvents: "none",
            maxWidth: "80vw", padding: "8px 14px", borderRadius: 8, background: "#333", color: "#fff", fontSize: 14, overflowWrap: "anywhere",
          }}
        >
          {notice.text}
        </div>
      )}

      {/* ── Body-part modal ─────────────────────────────────────────────────────── */}
      {selected !== null && (
        <div
          ref={modalRef}
          style={{
            ...card, width: MODAL_WIDTH, overflowY: "auto", boxSizing: "border-box", opacity: panelOpacity,
            ...(placed === null
              ? { top: MODAL_TOP, right: 10 + rightEdge, maxHeight: `calc(100vh - ${String(BOTTOM_HEIGHT + 84)}px)` }
              : placed),
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{PARTS[selected.part].label}</div>
              <div style={{ color: "#555" }}>{nameOf(selected.dancer)} · at {pct(t)}</div>
            </div>
            <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <label style={{ display: "flex", gap: 4, alignItems: "center", fontSize: 11, color: "#777" }} title="how see-through this card is">
                👁
                <input
                  type="range" min={PANEL_OPACITY_MIN} max={1} step={0.05} value={panelOpacity} style={{ width: 70 }}
                  onChange={(e) => { dispatch({ type: "panelOpacity", value: Number(e.target.value) }); }}
                />
              </label>
              <button style={btn} onClick={closePart} title="Esc">×</button>
            </span>
          </div>
          {PARTS[selected.part].note !== undefined && (
            <div style={{ ...stub, margin: "4px 0" }}>
              {PARTS[selected.part].why === undefined
                ? PARTS[selected.part].note
                : <Explain why={PARTS[selected.part].why}>{PARTS[selected.part].note}</Explain>}
            </div>
          )}
          <div style={{ fontSize: 11, color: "#777" }}>grey = what the figure shows · <b>●</b> = set at this moment{here !== undefined ? " (this keyframe)" : ""}{playing ? " · pause to dial" : ""}</div>
          <div style={{ margin: "8px 0" }}>
            {PARTS[selected.part].aspects.map((a) => dialRow(selected.dancer, selected.part, a))}
          </div>
          <div style={{ fontWeight: 600, marginTop: 10, borderTop: "1px solid #ddd", paddingTop: 6 }}>Linked</div>
          {PARTS[selected.part].linked.map((lp) => (
            <details key={lp} style={{ margin: "4px 0" }}>
              <summary style={{ cursor: "pointer" }}>
                {PARTS[lp].label}{" "}
                <button style={{ ...btn, padding: "0 5px", fontSize: 11 }} onClick={(e) => { e.preventDefault(); dispatch({ type: "select", selected: { dancer: selected.dancer, part: lp } }); }}>
                  open
                </button>
              </summary>
              {PARTS[lp].aspects.map((a) => dialRow(selected.dancer, lp, a))}
            </details>
          ))}
          <div style={{ marginTop: 10, display: "flex", gap: 6, alignItems: "center" }}>
            <button style={btn} onClick={setKeyframe} disabled={frozen}>◆ set keyframe at {pct(t)}</button>
            <span style={{ fontSize: 11, color: frozen ? "#2e7d4f" : only ? "#d4561e" : "#777" }}>{frozen ? "🔒 accepted — unlock in the drawer to change" : only ? `${pairName(pairing)} only` : everyLabel}</span>
          </div>
        </div>
      )}

      {/* ── Keyframe detail ─────────────────────────────────────────────────────── */}
      {shown !== null && (
        <div style={{ ...card, bottom: BOTTOM_HEIGHT + 10, left: 10, width: 460, maxHeight: "45vh", overflowY: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>
              ◆ {pct(shown.keyframe.t)} <span style={{ color: "#666", fontWeight: 400 }}>· beat {(shown.keyframe.t * figure.beats).toFixed(2)}</span>
            </div>
            <button style={btn} onClick={() => { setOpenFrame(null); }}>×</button>
          </div>
          <div style={{ fontSize: 12, color: SOURCE_COLOR[shown.source] === "transparent" ? "#777" : SOURCE_COLOR[shown.source] }}>{SOURCE_LABEL[shown.source]}</div>
          {(() => {
            const set = shown.keyframe.setKeys;
            const rest = Object.keys(shown.keyframe.values).filter((k) => !set.includes(k));
            const row = (k: DialKey, bold: boolean) => {
              const d = describeKey(k);
              const v = shown.keyframe.values[k] ?? 0;
              return (
                <tr key={k} style={{ borderTop: "1px solid #eee", fontWeight: bold ? 600 : 400 }}>
                  <td>{d.who}</td><td>{d.part}</td><td>{d.aspect}</td>
                  <td style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{signed(v)}{d.unit}</td>
                </tr>
              );
            };
            return (
              <>
                <div style={{ fontWeight: 600, marginTop: 6 }}>Set by you ({set.length})</div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <tbody>
                    {set.map((k) => row(k, true))}
                    {set.length === 0 && <tr><td style={{ color: "#888" }}>Nothing — this keyframe holds the figure&apos;s own pose here.</td></tr>}
                  </tbody>
                </table>
                <label style={{ display: "flex", gap: 6, marginTop: 6, fontSize: 12, cursor: "pointer" }}>
                  <input type="checkbox" checked={everything} onChange={(e) => { dispatch({ type: "setEverything", on: e.target.checked }); }} />
                  everything else at this moment ({rest.length}, read off the figure)
                </label>
                {everything && (
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, color: "#555" }}>
                    <tbody>{rest.map((k) => row(k, false))}</tbody>
                  </table>
                )}
              </>
            );
          })()}
          <label style={{ display: "flex", gap: 6, marginTop: 8, fontSize: 12, cursor: "pointer", alignItems: "center" }}>
            <input
              type="checkbox"
              checked={!isMuted(session, figure.id, pid, shown.keyframe.t)}
              onChange={(e) => { dispatch({ type: "mute", figure: figure.id, pairing: pid, t: shown.keyframe.t, on: !e.target.checked }); }}
            />
            active on {pairName(pairing)}
            <span style={{ color: "#999" }}>— troubleshooting only, not saved</span>
          </label>
          <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
            <button style={btn} onClick={() => { seekTo(shown.keyframe.t); }}>go to</button>
            {frameActions(shown).map((x) => <button key={x.label} style={btn} onClick={x.run}>{x.label}</button>)}
          </div>
        </div>
      )}

      {/* ── Drawer: every pairing's timeline ────────────────────────────────────── */}
      <button
        onClick={() => { dispatch({ type: "toggleDrawer" }); }}
        title={drawerOpen ? "close the pairings drawer" : "open the pairings drawer"}
        style={{
          ...btn, position: "absolute", right: rightEdge, top: 120, zIndex: 3, padding: "10px 4px",
          writingMode: "vertical-rl", borderRadius: "6px 0 0 6px", border: "1px solid #ccc", background: "#fff",
        }}
      >
        {drawerOpen ? "▸ pairings" : "◂ pairings"}
      </button>
      {drawerOpen && (
        <div style={{ position: "absolute", top: 0, right: 0, bottom: BOTTOM_HEIGHT, width: DRAWER_WIDTH, background: "#fff", borderLeft: "1px solid #ccc", display: "flex", flexDirection: "column", zIndex: 2, boxSizing: "border-box" }}>
          <div style={{ padding: 10, borderBottom: "1px solid #ddd" }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: only ? "#d4561e" : "#333" }}>
              {only ? `changes go to ${pairName(pairing)} only` : `changes go to every couple${lockedCount > 0 ? ` except ${String(lockedCount)} locked` : ""}`}
            </div>
            <div style={{ fontSize: 11, color: "#777", marginTop: 6 }}>{figure.label} · every couple</div>
            <MiniTimeline frames={fig.general.map((keyframe) => ({ keyframe, source: "general" as const }))} />
            <div style={{ fontSize: 11, color: "#777", marginTop: 4 }}>
              click a pairing to tune it alone · click it again to go back to every couple
            </div>
          </div>
          <div style={{ overflowY: "auto", flex: "1 1 auto" }}>
            {reviewPairings().map((p) => {
              const id = pairingId(p);
              const hi = only && id === pid;
              const loaded = id === pid;
              return (
                <div
                  key={id}
                  onClick={() => { if (hi) go(p.beau, p.belle, { only: false }); else go(p.beau, p.belle, { only: true }); }}
                  style={{
                    padding: "6px 10px", cursor: "pointer", borderBottom: "1px solid #f0f0ec",
                    background: hi ? "#fff1e6" : fig.locked.has(id) ? "#eef7f1" : reviewFlag(fig, id) !== "none" ? "#fff8f2" : "transparent",
                    borderLeft: hi ? "4px solid #d4561e" : loaded ? "4px solid #ccc" : "4px solid transparent",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, fontSize: 13 }}>
                    <span style={{ fontWeight: loaded ? 600 : 400 }}>{pairName(p)}</span>
                    <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      {FLAG[reviewFlag(fig, id)]}
                      {lockedBehind(fig, id) && <span style={{ color: "#777", fontSize: 11 }} title="every couple's timeline has changed since this was accepted">· every couple's changed since</span>}
                      <button
                        style={{ ...btn, padding: "0 6px", fontSize: 11 }}
                        title={fig.locked.has(id) ? "unlock: back to the live timeline" : "accept this couple's timeline as it is, and lock it against changes to every couple"}
                        onClick={(e) => { e.stopPropagation(); toggleLock(id); }}
                      >
                        {fig.locked.has(id) ? "🔓 unlock" : "🔒 accept"}
                      </button>
                    </span>
                  </div>
                  <MiniTimeline frames={pairingTimeline(fig, id)} />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Transport + timeline ────────────────────────────────────────────────── */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: BOTTOM_HEIGHT, background: "#fff", borderTop: "1px solid #ccc", padding: "8px 14px", boxSizing: "border-box" }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button style={btn} onClick={() => { stepBy(-1); }} title="← or ,">◀ 1/10</button>
          <button style={{ ...btn, minWidth: 64 }} onClick={togglePlay} title="Space">{playing ? "⏸ pause" : "▶ play"}</button>
          <button style={btn} onClick={() => { stepBy(1); }} title="→ or .">1/10 ▶</button>
          <input
            ref={scrubRef}
            type="range" min={0} max={1} step={0.001}
            value={t}
            onChange={(e) => { seekTo(Number(e.target.value)); }}
            style={{ flex: "1 1 200px" }}
          />
          <span ref={readRef} style={{ fontVariantNumeric: "tabular-nums", minWidth: 150, fontSize: 12 }}>{pct(t)}</span>
          <span style={{ borderLeft: "1px solid #ddd", paddingLeft: 8, fontWeight: widthSet ? 600 : 400 }}>{widthSet ? "● " : ""}couple width</span>
          <input
            type="range" min={0} max={300} step={1} value={widthValue ?? 0} disabled={widthValue === undefined || playing || frozen}
            onChange={(e) => { setEdit(WIDTH_KEY, Number(e.target.value)); }} title="Shift+↑ / Shift+↓ — 2 cm"
          />
          <span style={{ fontVariantNumeric: "tabular-nums", fontSize: 12, minWidth: 54, color: widthSet ? "#000" : "#777" }}>
            {widthValue === undefined ? "—" : `${String(Math.round(widthValue))} cm`}
          </span>
          <button style={{ ...btn, padding: "0 4px" }} disabled={!widthSet} onClick={() => { setEdit(WIDTH_KEY, null); }} title="back to what the figure shows">↺</button>
          <span style={{ borderLeft: "1px solid #ddd", paddingLeft: 8 }}>couple spacing</span>
          <input
            type="range" min={SPACING.min} max={SPACING.max} step={SPACING.nudge} value={spacing}
            onChange={(e) => { dispatch({ type: "spacing", by: Number(e.target.value) - spacing }); }} title="Ctrl+↑ / Ctrl+↓"
          />
          <span style={{ fontVariantNumeric: "tabular-nums", fontSize: 12, minWidth: 40 }}>{spacing.toFixed(2)} m</span>
          <button style={btn} onClick={setKeyframe} title="k" disabled={frozen}>◆ set keyframe</button>
          <select value={mode} onChange={(e) => { dispatch({ type: "setMode", mode: e.target.value as "solver" | "keyframes" /* cast: a `<select>` whose options are exactly this union (ADR-0071) */ }); }} title="what play shows">
            <option value="solver">play: the move as solved</option>
            <option value="keyframes">play: my keyframes</option>
          </select>
          {mode === "keyframes" && (
            <Explain
              why={
                <>
                  Every couple plays its <b>own</b> timeline: its own keyframes over everyone&apos;s, or
                  its locked copy, less what it hides and what&apos;s switched off for it. Between two
                  keyframes each value eases in and out (angles the short way round). Over the tenth
                  of the move before a couple&apos;s first keyframe it blends in from the solver, and
                  over the tenth after its last it blends back out; further out the solver plays.
                  It moves the picture only: nothing keeps holds or shoulders right in between.
                </>
              }
            >
              ▶ keyframes — eased, blended with the solver at the edges
            </Explain>
          )}
          <label style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <input type="checkbox" checked={handsOnArc} onChange={(e) => { dispatch({ type: "handsOnArc", on: e.target.checked }); }} />
            <Explain
              why={
                <>
                  The joined hands travel one arc in one upright plane through the centre of the
                  exchange: low and a little in front of the couple, up over the centre as she
                  passes under, down a little in front of their new facing. How far along it they
                  are is how far she has turned. The bodies walk their own paths; the arms reach
                  for wherever the hands are. Off is the solver&apos;s own arch. A break (hands
                  apart) isn&apos;t touched.
                </>
              }
            >
              🧪 hands on the arc
            </Explain>
          </label>
          <label style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Explain
              why={
                <>
                  A twirl the arms can only make by stretching past twice their length is a reach,
                  and each couple tosses a coin for reach or break, as on every floor. Reach or
                  break here calls it for every couple, to check one or the other. A couple with no
                  solve for the side called gets the floor&apos;s own pose for it.
                </>
              }
            >
              🧪 twirl
            </Explain>
            <select
              value={accommodation}
              onChange={(e) => { dispatch({ type: "accommodation", to: e.target.value as "coin" | "reshape" | "break" /* cast: a `<select>` whose options are exactly this union (ADR-0071) */ }); }}
              style={{ fontSize: 12 }}
            >
              <option value="coin">🎲 coin flip</option>
              <option value="reshape">reach</option>
              <option value="break">break</option>
            </select>
          </label>
          <label style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <input type="checkbox" checked={baked} onChange={(e) => { dispatch({ type: "baked", on: e.target.checked }); }} />
            <Explain
              why={
                <>
                  On, every couple with a solve dances it: the arms, the step and the torsos as the
                  solver found them. Off, the floor poses them itself: its own reshape, its reach
                  (ADR-0048, the forearm lengthens) and its break. Flip it with the twirl set to
                  reach or break to compare the two on the same couple.
                </>
              }
            >
              🧪 solved
            </Explain>
          </label>
          <label style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <input type="checkbox" checked={allCouples} onChange={(e) => { dispatch({ type: "allCouples", on: e.target.checked }); }} />
            <Explain
              why={
                <>
                  On, all 25 couples dance round the focus couple. Off, only the focus couple is
                  drawn. The others keep dancing out of sight, so they come back in step, and
                  clicks go through them to the focus couple.
                </>
              }
            >
              all couples
            </Explain>
          </label>
          <label style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}>
            <input type="checkbox" checked={turnAround} onChange={(e) => { dispatch({ type: "turnAround", on: e.target.checked }); }} />
            <Explain
              why={
                <>
                  A turn-under ends with the couple turned half way round. On, each loop starts
                  where the last one ended, so playing shows the move from the front, then from the
                  back, then the front again. Off, every loop starts as the first did.
                </>
              }
            >
              🧪 turn around each loop{turned ? " (turned)" : ""}
            </Explain>
          </label>
        </div>

        {/* The move, 0–100%: named steps behind, keyframes on top, the playhead over both. */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 6px 0" }}>
          <span style={{ fontSize: 11, width: 120, color: only ? "#d4561e" : "#777", fontWeight: only ? 600 : 400 }}>
            {frozen ? `🔒 ${pairName(pairing)} — accepted` : only ? `${pairName(pairing)} only` : everyLabel}
          </span>
          <div
            style={{ position: "relative", height: 46, flex: "1 1 auto", background: only ? "#fff6ee" : "#f3f3ef", borderRadius: 4, cursor: "pointer", border: only ? "1px solid #f0c9a8" : "1px solid transparent" }}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              seekTo((e.clientX - r.left) / r.width);
            }}
          >
            {Array.from({ length: 11 }, (_, i) => (
              <div key={i} style={{ position: "absolute", left: pct(i / 10), top: 0, bottom: 0, borderLeft: "1px dotted #ccc" }} />
            ))}
            {/* Playing my keyframes: where this couple's keyframes are in charge, not the solver. */}
            {(() => {
              const tr = tracks.get(pid);
              const lo = tr?.[0]?.t;
              const hi = tr?.[tr.length - 1]?.t;
              if (lo === undefined || hi === undefined) return null;
              const inFrom = Math.max(0, lo - EDGE_BLEND);
              const outTo = Math.min(1, hi + EDGE_BLEND);
              const band = (from: number, to: number, background: string, title: string) => (
                <div title={title} style={{ position: "absolute", left: pct(from), width: `${((to - from) * 100).toFixed(2)}%`, bottom: 0, height: 4, background, opacity: 0.6, minWidth: 2 }} />
              );
              return (
                <>
                  {band(inFrom, lo, "linear-gradient(to right, transparent, #cc8a22)", "blending in from the solver")}
                  {band(lo, hi, "#cc8a22", "keyframes play here")}
                  {band(hi, outTo, "linear-gradient(to right, #cc8a22, transparent)", "blending back out to the solver")}
                </>
              );
            })()}
            {landmarks.map(([f, names]) => (
              <div key={f} title={names.join("\n")} style={{ position: "absolute", left: pct(f), top: 0, transform: "translateX(-50%)", fontSize: 10, color: "#888", whiteSpace: "nowrap" }}>
                <div style={{ width: 1, height: 10, background: "#aaa", margin: "0 auto" }} />
                {names.length > 1 ? `${names[0] ?? ""} +${String(names.length - 1)}` : names[0]}
              </div>
            ))}
            {timeline.map((f) => (
              <div
                key={f.keyframe.t}
                title={`${pct(f.keyframe.t)} — ${SOURCE_LABEL[f.source]}`}
                onClick={(e) => { e.stopPropagation(); setOpenFrame(f.keyframe.t); }}
                style={{
                  position: "absolute", left: pct(f.keyframe.t), bottom: 6, width: 14, height: 14,
                  transform: "translateX(-50%) rotate(45deg)",
                  background: SOURCE_COLOR[f.source],
                  border: shown?.keyframe.t === f.keyframe.t ? "2px solid #3355cc" : `1px solid ${f.source === "hidden" ? "#999" : "#333"}`,
                }}
              />
            ))}
            <div ref={headRef} style={{ position: "absolute", left: pct(t), top: -4, bottom: -4, width: 2, background: "#cc4433", pointerEvents: "none" }} />
          </div>
        </div>
        <div style={{ fontSize: 11, color: "#777", marginTop: 4 }}>
          click a body part · <b>Space</b> play/pause · <b>←/→</b> step 1/10 · <b>Shift+↑/↓</b> couple width · <b>Ctrl+↑/↓</b> couple spacing · click another couple to focus it · <b>k</b> keyframe · <b>Esc</b> close · drag to orbit
        </div>
      </div>
    </div>
  );
}
