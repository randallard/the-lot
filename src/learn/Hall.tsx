/** 🧪 The room `#learn` is danced in, seen from behind the player (2026-12-30, exploratory), and what's drawn for a thumb to do. */
import { createRef, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { DANCERS } from "square-one";
import { applyBaked, bakedGrow } from "../dance/baked-tracks";
import { called, STAR } from "../dance/called";
import { Dancer } from "../dance/Dancer";
import { armsAt, armsIn, bakeOf, LET_GO, lowered, pairIn } from "../dance/dancing";
import { chat, fidget, idleDials, stride } from "../dance/idle";
import { standingHands } from "../dance/joined";
import { applyToRigs } from "../dance/pose-dials";
import { allStanding, type Spot } from "../dance/square-set";
import { useMedia } from "../dance/use-media";
import { wear } from "../dance/wear";
import { Ryan, type Doing } from "../guide/Ryan";
import { RYAN_LOOK } from "../services/body-shapes";
import { goTo } from "./build";
import { isTap, type Drawn } from "./cue";
import { NO_STRAY } from "./did";
import { HALL, more, ours, type Cast, type Lens, type Showing } from "./glass";
import type { Side } from "./thumbs";
import type { Want } from "./wants";

/** Half the room, wall to wall, with the door in the far end of it from the caller; and how fast anybody walks to a place when nothing's being danced (m, m/s). */
const [ROOM, WALKS] = [10, 2.6];
const DOOR = { x: 0, z: -ROOM } as const;
const CALLER = { x: 0, z: ROOM - 2.6 } as const;
/** How far behind them it's seen from, how high, and how far ahead of them it looks (m). */
const SEEN = { behind: 3.3, high: 5.2, ahead: 0.9 } as const;
/** From further over their heads with no music, or whoever's just gone by is in the way as they turn round. */
const SEEN_SLOW = { behind: 2.7, high: 6.3, ahead: 0.7 } as const;
/** From further up with eight, coming round more slowly, and looking partly to the middle, so that whoever they're to meet doesn't go off the edge as they turn. */
const SEEN_EIGHT = { behind: 4.4, high: 7.6, ahead: 0.6 } as const;
const [TO_MIDDLE, ROUND_FOUR, ROUND_EIGHT] = [0.3, 3.2, 2];
/** From the caller's end while the others come in, so the door's in it. */
const SEEN_DOOR = { x: 0, y: 7, z: ROOM - 0.6, at: { x: 0, y: 0.4, z: -2.4 } } as const;
/** The newcomers', none of them like anybody's in town. */
const NEW_COLORS = ["#e8b84a", "#e39ac0", "#6fc3dc", "#f1ece0"] as const;

/** Behind the start of it, over the middle of it, and from further up the further it goes. */
function seenAcross(path: readonly Spot[]): { readonly x: number; readonly z: number; readonly yaw: number; readonly behind: number; readonly high: number; readonly ahead: number } | null {
  const [first] = path;
  if (first === undefined) return null;
  const [xs, zs] = [path.map((p) => p.x), path.map((p) => p.z)];
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const far = Math.max(0, Math.hypot(x1 - x0, z1 - z0) - 1.6);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: first.yaw, behind: 2.7 + 0.4 * far, high: 6.3 + 1.1 * far, ahead: 0.3 };
}
const DOTS = 25;
/** Which way along it to go: a ripple runs from the start to the end, or if things are to keep still, they get bigger. */
const dotSize = (part: number, seconds: number | null): number => (seconds === null ? 0.7 + part : 1 + 1.1 * Math.exp(-(((part - ((seconds / 1.8) % 1.3)) / 0.09) ** 2)));
/** An arm held out to whoever's to take it, and one that isn't. */
const GIVES = { raise: 38, toward: 8, pitch: 4, heading: 0 } as const;
const HANGS = { raise: 0, toward: 0, pitch: -90, heading: 0 } as const;
/** How fast the player's dancer keeps up with what they've been told to do (m/s, and degrees a second), and how far behind the others they can be and still be holding on to somebody (beats). */
const [KEEPS_UP, COMES_ROUND, TOGETHER] = [5, 420, 0.5];
/** A finger this near to the middle of a dancer is on them (px). */
const A_TAP = 60;
/** Whoever's got to where the player's dancer still is, while they're being put in their place, is seen through this much, from this near (m). */
const [THROUGH, ON_THEM] = [0.22, 0.75];
function seenThrough(rig: THREE.Group, through: boolean): void {
  if (rig.userData["through"] === through) return;
  rig.userData["through"] = through;
  rig.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = !through;
    for (const m of [o.material as THREE.Material | THREE.Material[]].flat()) { m.transparent = through; m.opacity = through ? THROUGH : 1; m.depthWrite = !through; m.needsUpdate = true; }
  });
}

function Dancers({ cast: { set, me }, eight, slow = false, placedAlready = false, showing, onLens }: { /** All of them are in their places from the start, and nobody comes in at the door. */ readonly placedAlready?: boolean; /** Told every frame what a finger's worth. */ readonly onLens?: (l: Lens) => void; readonly cast: Cast; readonly slow?: boolean; /** Whether all eight are here. */ readonly eight: boolean; /** Run every frame, with how long it's been (s) and whether everybody's where they should be, and it's seen from behind the player. */ readonly showing: (frame: number, settled: boolean) => Showing }) {
  const calm = useMedia("(prefers-reduced-motion: reduce)");
  const rigs = useMemo(() => set.shapes.map(() => createRef<THREE.Group>()), [set]);
  const eye = useRef<number | null>(null);
  /** Where it's seen from, and what it looks at: it moves over to a new place, and doesn't jump. */
  const view = useRef<readonly number[] | null>(null);
  const settledRef = useRef(false);
  const ring = useRef<THREE.Mesh>(null);
  const goal = useRef<THREE.Mesh>(null);
  const arrow = useRef<THREE.Group>(null);
  const dots = useRef<THREE.Group>(null);
  /** Where each of them is while nothing's being danced: they walk to where they should be, from wherever they were, or from the door. */
  const feet = useRef(new Map<number, { x: number; z: number; yaw: number; gone: number }>());
  useEffect(() => { eye.current = null; view.current = null; feet.current.clear(); }, [set]);
  const here = eight ? DANCERS.map((_, n) => n) : ours;
  useFrame(({ camera, clock, size }, frame) => {
    const { at, going, coming, still, stray, own: theirs, put = null, across = [], marks } = showing(Math.min(frame, 0.1), settledRef.current);
    const beat = going?.beat ?? 0;
    const plan = going === null ? null : called(set, at, going.danced);
    const spots = allStanding(set, at);
    const step = Math.min(frame, 0.1);
    const ownBeat = theirs ?? beat;
    /** Where they are, and how fast they're walking. If a call's started and somebody's still on their way, they catch up in its first beat. */
    const placed = new Map(here.map((i) => {
      if (put !== null && i === me) { feet.current.set(i, { ...put.spot, gone: 0 }); return [i, { ...put.spot, gone: 0, walking: false }] as const; }
      const to = plan?.spot(i, i === me ? ownBeat : beat) ?? spots[i] ?? { x: 0, z: 0, yaw: 0 };
      const own = feet.current.get(i);
      if (i === me && plan !== null && theirs !== undefined && own !== undefined) {
        const aim = { ...goTo(to, to.yaw, stray.right, stray.ahead), yaw: to.yaw - (stray.turn * Math.PI) / 180 };
        const [dx, dz] = [aim.x - own.x, aim.z - own.z];
        const far = Math.hypot(dx, dz);
        const [on, most] = [far > KEEPS_UP * step ? (KEEPS_UP * step) / far : 1, (COMES_ROUND * step * Math.PI) / 180];
        // Half round could be either way, and it's the way they said.
        const by = Math.atan2(Math.sin(aim.yaw - own.yaw), Math.cos(aim.yaw - own.yaw));
        const said = Math.abs(by) > 3 && stray.turn !== 0 ? -Math.sign(stray.turn) * Math.abs(by) : by;
        const now = { x: own.x + dx * on, z: own.z + dz * on, yaw: own.yaw + Math.max(-most, Math.min(most, said)), gone: own.gone + far * on };
        feet.current.set(i, now);
        return [i, { ...now, walking: false }] as const;
      }
      const was = feet.current.get(i) ?? (placedAlready || ours.includes(i) ? { ...to, gone: 0 } : { ...DOOR, x: DOOR.x + (more.indexOf(i) - 1.5) * 0.9, yaw: 0, gone: 0 });
      const [dx, dz] = [to.x - was.x, to.z - was.z];
      const far = Math.hypot(dx, dz);
      const most = (plan === null ? WALKS : 8) * step;
      const walking = far > most;
      const on = walking && !(plan !== null && beat > 1) ? most / far : 1;
      const aim = walking && plan === null && far > 0.4 ? Math.atan2(dx, dz) : to.yaw;
      const by = Math.atan2(Math.sin(aim - was.yaw), Math.cos(aim - was.yaw));
      const now = { x: was.x + dx * on, z: was.z + dz * on, yaw: plan !== null && !walking ? to.yaw : was.yaw + by * Math.min(1, step * 9), gone: was.gone + (walking ? most : 0) };
      feet.current.set(i, now);
      return [i, { ...now, walking: walking && plan === null }] as const;
    }));
    // As a call starts, what they were holding while they waited comes down.
    const heldBy = (i: number): number => (going !== null ? Math.max(0, 1 - (i === me ? ownBeat : beat) / (LET_GO * 2)) : 1);
    const hands = Math.max(heldBy(me), heldBy(-1)) > 0 ? standingHands(set, at) : [];
    /** Not where the others think they are. */
    const adrift = theirs !== undefined && (Math.abs(theirs - beat) > TOGETHER || stray !== NO_STRAY);
    const giving = put?.hand ?? stray.hand;
    for (const c of [0, 2, 4, 6]) {
      const [a, b] = [rigs[c]?.current, rigs[c + 1]?.current];
      const own = pairIn(set, c, c + 1);
      if (a && b) applyBaked([a, b], own.pair, own.rest);
    }
    const settled = [...placed.values()].every((p) => !p.walking);
    for (const i of here) {
      const [rig, shape, spot] = [rigs[i]?.current, set.shapes[i], placed.get(i)];
      if (!rig || shape === undefined || spot === undefined) continue;
      const held = heldBy(i);
      const arms = i === me && (put !== null || (theirs !== undefined && giving !== null)) ? { idle: { arms: [giving === "left" ? GIVES : HANGS, giving === "right" ? GIVES : HANGS] as const, turn: 0, nod: 0, sway: 0 }, hand: {} } : plan === null ? { idle: spot.walking ? stride(spot.gone, 0.8) : fidget(clock.elapsedTime, i), hand: {} } : armsIn(plan, i, i === me ? ownBeat : beat);
      const idle = plan === null && Object.keys(hands[i] ?? {}).length > 0 ? { ...arms.idle, sway: 0 } : arms.idle;
      // With their own beat, it's in where they are already.
      const own = i === me && theirs === undefined ? stray : NO_STRAY;
      const stood = goTo(spot, spot.yaw, own.right, own.ahead);
      rig.position.set(stood.x, 0, stood.z);
      rig.rotation.y = spot.yaw + idle.sway - (own.turn * Math.PI) / 180;
      wear(rig, shape, plan?.grow(i, i === me ? ownBeat : beat) ?? 0);
      seenThrough(rig, put !== null && i !== me && Math.hypot(spot.x - put.spot.x, spot.z - put.spot.z) < ON_THEM);
      applyToRigs([rig], [shape], { ...idleDials(idle, 0), ...(held > 0 && settled ? lowered(set, i, hands[i] ?? {}, held) : {}), ...arms.hand });
    }
    for (const { pair, from } of plan?.stars ?? []) {
      const [a, b] = [rigs[pair[0]]?.current, rigs[pair[1]]?.current];
      const two = pairIn(set, ...pair);
      const pose = armsAt(two, bakeOf(two.key), (beat - from) / STAR);
      if (a && b && here.includes(pair[0]) && !((put !== null || adrift) && pair.includes(me))) { applyBaked([a, b], two.pair, pose); [a, b].forEach((rig, d) => { const shape = two.pair[d]; if (shape) wear(rig, shape, bakedGrow(pose, d)); }); }
    }
    const mine = placed.get(me);
    if (mine === undefined) return;
    const under = goTo(mine, mine.yaw, theirs === undefined ? stray.right : 0, theirs === undefined ? stray.ahead : 0);
    ring.current?.position.set(under.x, marks?.round === true ? -1 : 0.012, under.z);
    goal.current?.position.set(marks?.to?.x ?? 0, marks?.to ? 0.014 : -1, marks?.to?.z ?? 0);
    const faces = marks?.face ?? null;
    if (arrow.current !== null) { arrow.current.visible = faces !== null; arrow.current.position.set(mine.x, 0.016, mine.z); arrow.current.rotation.y = faces?.yaw ?? 0; }
    dots.current?.children.forEach((dot, k) => { const p = marks?.path[Math.round((k * ((marks.path.length || 1) - 1)) / (DOTS - 1))]; dot.visible = p !== undefined; dot.position.set(p?.x ?? 0, 0.013, p?.z ?? 0); dot.scale.setScalar((marks?.round === true ? 0.5 : 1) * dotSize(k / (DOTS - 1), calm ? null : clock.elapsedTime)); });
    if (onLens !== undefined) {
      const far = Math.max(1, Math.hypot(camera.position.x - mine.x, camera.position.y, camera.position.z - mine.z));
      const each = camera instanceof THREE.PerspectiveCamera ? (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / size.height : 0.01;
      const on = new THREE.Vector3(mine.x, 0.4, mine.z).project(camera);
      const floorAt: Lens["floorAt"] = (px, py) => {
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2((px / size.width) * 2 - 1, 1 - (py / size.height) * 2), camera);
        const on = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
        return on === null ? null : { x: on.x, z: on.z };
      };
      const seen = [...placed].map(([i, { x, z }]) => { const at = new THREE.Vector3(x, 0.6, z).project(camera); return { i, x: ((at.x + 1) / 2) * size.width, y: ((1 - at.y) / 2) * size.height }; });
      const whoAt: Lens["whoAt"] = (px, py) => { const [near] = seen.map((d) => ({ i: d.i, far: Math.hypot(d.x - px, d.y - py) })).sort((a, b) => a.far - b.far); return near !== undefined && near.far < A_TAP ? near.i : null; };
      onLens({ floorAt, whoAt, across: each, ahead: (each * far) / Math.max(1, camera.position.y), x: ((on.x + 1) / 2) * size.width, y: ((1 - on.y) / 2) * size.height });
    }
    const framed = seenAcross(across);
    if (still && view.current !== null && framed === null) return;
    // Behind them, coming round after them as they turn.
    const facing = framed?.yaw ?? mine.yaw;
    const turn = eye.current === null ? 0 : Math.atan2(Math.sin(facing - eye.current), Math.cos(facing - eye.current));
    eye.current = eye.current === null ? facing : eye.current + turn * (1 - Math.exp(-(eight ? ROUND_EIGHT : ROUND_FOUR) * Math.min(frame, 0.1)));
    settledRef.current = settled && Math.abs(turn) < 0.12;
    const [s, c] = [Math.sin(eye.current), Math.cos(eye.current)];
    const { behind, high, ahead } = framed ?? (eight ? SEEN_EIGHT : slow ? SEEN_SLOW : SEEN);
    const mid = framed ?? mine;
    const inward = eight && framed === null ? 1 - TO_MIDDLE : 1;
    const from = coming ? [SEEN_DOOR.x, SEEN_DOOR.y, SEEN_DOOR.z, SEEN_DOOR.at.x, SEEN_DOOR.at.y, SEEN_DOOR.at.z] : [mid.x - s * behind, high, mid.z - c * behind, (mid.x + s * ahead) * inward, 0.55, (mid.z + c * ahead) * inward];
    const seen = view.current?.map((v, k) => v + ((from[k] ?? v) - v) * (1 - Math.exp((coming ? -2.5 : -7) * Math.min(frame, 0.1)))) ?? from;
    view.current = seen;
    const [x = 0, y = 0, z = 0, tx = 0, ty = 0, tz = 0] = seen;
    camera.position.set(x, y, z);
    camera.lookAt(tx, ty, tz);
  });
  return (
    <>
      {here.map((i) => { const [rig, shape] = [rigs[i], set.shapes[i]]; return rig === undefined || shape === undefined ? null : <Dancer key={i} rig={rig} shape={shape} color={NEW_COLORS[more.indexOf(i)]} eyes />; })}
      {/* Which of them is theirs. */}
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.44, 0.54, 40]} /><meshBasicMaterial color="#ffc247" toneMapped={false} /></mesh>
      <mesh ref={goal} position={[0, -1, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.34, 0.6, 40]} /><meshBasicMaterial color="#ffc247" toneMapped={false} /></mesh>
      {/* Over the top of everybody, or a big partner hides where to go. */}
      <group ref={dots}>{Array.from({ length: DOTS }, (_, k) => <mesh key={k} position={[0, -1, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}><circleGeometry args={[0.05, 16]} /><meshBasicMaterial color="#ffc247" toneMapped={false} transparent depthTest={false} depthWrite={false} /></mesh>)}</group>
      {/* Points the way they're to face, out in front of them. */}
      <group ref={arrow} visible={false}><mesh position={[0, 0, 0.82]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}><circleGeometry args={[0.34, 3]} /><meshBasicMaterial color="#ffc247" toneMapped={false} side={THREE.DoubleSide} /></mesh></group>
    </>
  );
}

/** Held sideways, as learn.css has it, and how much further down the picture everything is then, so that the call's over the floor and not over whoever's opposite. */
const SIDEWAYS = "(orientation: landscape) and (max-height: 560px)";
const LOWER = 0.1;
function Lowered({ upright }: { /** Upright as well: there's more over the floor when it's saying what to do. */ readonly upright: boolean }) {
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);
  const sideways = useMedia(SIDEWAYS);
  const lower = sideways || upright;
  useEffect(() => {
    if (!lower || !(camera instanceof THREE.PerspectiveCamera)) return;
    camera.setViewOffset(width, height, 0, -LOWER * height, width, height);
    return () => { camera.clearViewOffset(); };
  }, [camera, width, height, lower]);
  return null;
}

/** NPC Ryan, at the end of the room, facing them. */
function Caller() {
  const rig = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (rig.current !== null) applyToRigs([rig.current], [RYAN_LOOK], idleDials(chat(clock.elapsedTime, 3), 0)); });
  return <group position={[CALLER.x, 0, CALLER.z]} rotation={[0, Math.PI, 0]}><Dancer rig={rig} shape={RYAN_LOOK} eyes /></group>;
}
function Room({ hall }: { readonly hall: (typeof HALL)[keyof typeof HALL] }) {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><planeGeometry args={[2 * ROOM, 2 * ROOM]} /><meshStandardMaterial color={hall.floor} /></mesh>
      <gridHelper args={[2 * ROOM, 20, hall.lines, hall.lines]} />
      {[0, 1, 2, 3].map((k) => <mesh key={k} position={[ROOM * Math.sin((k * Math.PI) / 2), 2.5, ROOM * Math.cos((k * Math.PI) / 2)]} rotation={[0, Math.PI + (k * Math.PI) / 2, 0]}><planeGeometry args={[2 * ROOM, 5]} /><meshBasicMaterial color={hall.wall} toneMapped={false} /></mesh>)}
      <mesh position={[DOOR.x, 1.4, DOOR.z + 0.02]}><planeGeometry args={[3.6, 2.8]} /><meshBasicMaterial color={hall.door} toneMapped={false} /></mesh>
    </>
  );
}

export function Hall({ hall, ...dancers }: { readonly hall: (typeof HALL)[keyof typeof HALL] } & Parameters<typeof Dancers>[0]) {
  return (
    <Canvas shadows camera={{ position: [0, SEEN.high, 5], fov: 44 }}>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 8, 3]} intensity={1.8} castShadow shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-mapSize={[1024, 1024]} />
      <Room hall={hall} />
      <Caller />
      <Lowered upright={dancers.slow === true} />
      <Dancers {...dancers} />
    </Canvas>
  );
}

/** What to draw with a thumb: a dot to hold, a line to swipe, or a curve to go round. The way it goes is the arrow's. */
export function Shape({ want, side, show = false }: { readonly want: Want; readonly side: Side; /** A dot goes along it, the way a thumb would. */ readonly show?: boolean }) {
  const calm = useMedia("(prefers-reduced-motion: reduce)");
  if (want.act === "wait") return null;
  const flip = want.way === "left" ? "scale(-1 1) translate(-100 0)" : undefined;
  const d = want.act === "ahead" ? "M50 82 V22" : want.act === "back" ? "M50 18 V78" : want.act === "turn" || want.act === "slide" ? (want.act === "turn" && want.half ? "M24 74 V50 A26 26 0 0 1 76 50 V72" : "M22 52 H76") : null;
  return (
    <svg className="learn-shape" viewBox="0 0 100 100" aria-hidden="true">
      <defs><marker id={`learn-tip-${side}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0 L10 5 L0 10 z" /></marker></defs>
      {d === null ? <circle cx="50" cy="50" r="17" /> : <g transform={want.act === "turn" || want.act === "slide" ? flip : undefined}><path d={d} markerEnd={`url(#learn-tip-${side})`} /><circle cx={want.act === "ahead" || want.act === "back" ? 50 : want.act === "turn" && want.half ? 24 : 22} cy={want.act === "ahead" ? 82 : want.act === "back" ? 18 : want.act === "turn" && want.half ? 74 : 52} r="8" />{show && !calm && <circle className="learn-dot" r="11"><animateMotion dur="1.7s" repeatCount="indefinite" path={d} calcMode="spline" keyTimes="0;0.75;1" keyPoints="0;1;1" keySplines="0.4 0 0.4 1;0 0 1 1" /></circle>}</g>}
    </svg>
  );
}

/** One they've chosen themselves: the path they take, or what they drew. */
/** The dancer's own path, on a bit of floor. */
export function OnFloor({ drawn }: { readonly drawn: Drawn }) {
  return <><svg className="learn-shape is-floor" viewBox="0 0 100 100" aria-hidden="true"><path d="M-34 96 L-10 4 H110 L134 96 Z" /></svg><Own drawn={drawn} side="left" /></>;
}
export function Own({ drawn, side }: { readonly drawn: Drawn; readonly side: Side }) {
  const [xs, ys] = [drawn.points.map(([x]) => x), drawn.points.map(([, y]) => y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = 62 / Math.max(0.2, x1 - x0, y1 - y0);
  const line = drawn.points.map(([x, y]) => [50 + (x - (x0 + x1) / 2) * k, 50 + (y - (y0 + y1) / 2) * k] as const);
  const [first = [50, 50] as const] = line;
  return (
    <svg className="learn-shape" viewBox="0 0 100 100" aria-hidden="true">
      <defs><marker id={`learn-own-${side}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0 L10 5 L0 10 z" /></marker></defs>
      {isTap(drawn) ? <><circle cx="50" cy="50" r="13" /><circle className="learn-tapped" cx="50" cy="50" r="25" /></> : <><path d={`M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")}`} markerEnd={`url(#learn-own-${side})`} /><circle cx={first[0]} cy={first[1]} r="8" /></>}
    </svg>
  );
}
export function Him({ talk = false }: { readonly talk?: boolean }) {
  const doing = useRef<Doing>({ point: null, wave: false, talk: false, lively: 0, look: 0.3 });
  useEffect(() => { doing.current = { ...doing.current, talk }; }, [talk]);
  return <div className="learn-him" aria-hidden="true"><Ryan doing={doing} /></div>;
}
