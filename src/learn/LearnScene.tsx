/**
 * 🧪 **`#learn`: dance it yourself** (Ryan, 2026-12-30, exploratory): a try-out of thumbs for hands, before any of it goes into townage. NPC Ryan calls, three others dance with
 * the player, and what's asked of the thumbs comes from `lesson.ts`. The floor's seen from behind the player's own dancer, so their left is always on the left.
 */
import { createRef, useEffect, useEffectEvent, useMemo, useRef, useState, type PointerEvent } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { DANCERS, type Danced, type SquareCallId, type SquareSet } from "square-one";
import { samplePair } from "../dance/body-sample";
import { applyBaked, bakedGrow } from "../dance/baked-tracks";
import { called, callName, saying, STAR } from "../dance/called";
import { Dancer } from "../dance/Dancer";
import { armsAt, armsIn, bakeOf, LET_GO, lowered, pairIn, starsOf } from "../dance/dancing";
import { chat, fidget, idleDials, stride } from "../dance/idle";
import { standingHands } from "../dance/joined";
import { MusicSheet, Notes } from "../dance/MusicSheet";
import { applyToRigs } from "../dance/pose-dials";
import { theQuickFloor } from "../dance/quick-floor";
import { allStanding, squareOf, type Spot } from "../dance/square-set";
import { useBand } from "../dance/use-band";
import { useMedia } from "../dance/use-media";
import { wear } from "../dance/wear";
import { AskRyan } from "../guide/AskRyan";
import { howMany, leftForHim, mayAsk } from "../guide/ask";
import { Ryan, type Doing } from "../guide/Ryan";
import { getBodyShape, getLook, RYAN_LOOK } from "../services/body-shapes";
import { aimOf, danceBeat, BEGIN_WITH, hintNow, ME, newLesson, onBeat, otherOf, saidOf, staying, stepsShown, switched, type Lesson, type Role } from "./lesson";
import { loadCard, saveCard, withMusic, type Card } from "../townage-dance/card";
import { DanceCard } from "../townage-dance/DanceCard";
import { canSpeak, hush, loadAloud, say, saveAloud, useAloud, wake } from "./aloud";
import { acrossOf, backToPicking, blocksOf, build, building, choose, drawOwn, looksTheSame, marksIn, pathFor, piecesOf, putAt, saysBuilding, type Build, type Finger } from "./build";
import { before, backupDue, isBuilt, loadMine, loadSafe, saveMine, saveSafe, withMove, type Mine, type Safe } from "./mine";
import { blockOf, doDrawn, isTap, type Drawn } from "./cue";
import { KeepSafe, SafeLine } from "./KeepSafe";
import { again, asksWhatNext, beatIn, doIt, drawnNow, heldStill, nameOf, practiceList, practicing, saysIn, tick, wantNow, type Thumb } from "./practice";
import type { Point, Side, Stroke } from "./thumbs";
import { US } from "./start";
import { inShort, sideFor, type Want } from "./wants";
import "../dance/review2-phone.css";
import "../dance/squares.css";
import "./learn.css";

/** Who's in the other three places, by where they stand. The four who come in later are made up, as they are on the squares page, and take up their room from the start. */
const OTHERS = ["myco", "ember", "sprout"] as const;
const ours = US.map((k) => DANCERS.indexOf(k));
const more = DANCERS.map((_, n) => n).filter((n) => !ours.includes(n));
/** Which of the made-up dancers they are. */
const FIRST = 9000;
function castFor(role: Role) {
  const me = DANCERS.indexOf(ME[role]);
  const rest = ours.filter((n) => n !== me);
  const later = [samplePair(FIRST), samplePair(FIRST + 1)].flatMap(({ shapes }) => shapes);
  const shapes = DANCERS.map((_, n) => (n === me ? getLook("player") : ours.includes(n) ? getBodyShape(OTHERS[Math.max(0, rest.indexOf(n))] ?? "myco") : later[more.indexOf(n)] ?? getBodyShape("myco")));
  return { me, set: squareOf(shapes) };
}
type Cast = ReturnType<typeof castFor>;

/** Where the thumbs are and have been, and the band's beat. Read every frame, so it isn't state. */
interface Glass { strokes: Map<number, { side: Side; points: Point[]; up: number | null }>; done: Stroke[]; beat: number | null }
const HALL = { light: { wall: "#dfe7ea", floor: "#d9c3a0", lines: "#c9b18b", door: "#8c8a82" }, dark: { wall: "#29323b", floor: "#6b5a45", lines: "#5d4d3a", door: "#12161b" } } as const;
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

/** What there is to see this frame. */
interface Showing {
  readonly at: SquareSet;
  /** The call that's on, and how far through it they are. */
  readonly going: { readonly danced: Danced; readonly beat: number } | null;
  /** The others are on their way in. */
  readonly coming: boolean;
  /** Seen from where it was, however they move. */
  readonly still: boolean;
  /** What the player's done that isn't in the call: degrees to the right, and metres ahead. */
  readonly stray: { readonly turn: number; readonly ahead: number };
  /** Where the player's put them, and the hand they're giving, while they're building. */
  readonly put?: { readonly spot: Spot; readonly hand: Side | null } | null;
  /** Seen so that all of this is in it, from behind where it starts. */
  readonly across?: readonly Spot[];
  /** On the floor, in gold: where to go, which way to face, and the way there. */
  readonly marks?: { readonly to: Spot | null; readonly face: Spot | null; readonly path: readonly Spot[] };
}
/** What a finger on the glass is worth on the floor: metres across and ahead for a pixel, and where the player's dancer is in the picture (px). */
interface Lens { readonly across: number; readonly ahead: number; readonly x: number; readonly y: number }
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
/** An arm held out to whoever's to take it, and one that isn't. */
const GIVES = { raise: 38, toward: 8, pitch: 4, heading: 0 } as const;
const HANGS = { raise: 0, toward: 0, pitch: -90, heading: 0 } as const;
const NO_STRAY = { turn: 0, ahead: 0 } as const;

function Dancers({ cast: { set, me }, eight, slow = false, showing, onLens }: { /** Told every frame what a finger's worth. */ readonly onLens?: (l: Lens) => void; readonly cast: Cast; readonly slow?: boolean; /** Whether all eight are here. */ readonly eight: boolean; /** Run every frame, with how long it's been (s) and whether everybody's where they should be, and it's seen from behind the player. */ readonly showing: (frame: number, settled: boolean) => Showing }) {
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
    const { at, going, coming, still, stray, put = null, across = [], marks } = showing(Math.min(frame, 0.1), settledRef.current);
    const beat = going?.beat ?? 0;
    const plan = going === null ? null : called(set, at, going.danced);
    const spots = allStanding(set, at);
    const step = Math.min(frame, 0.1);
    /** Where they are, and how fast they're walking. If a call's started and somebody's still on their way, they catch up in its first beat. */
    const placed = new Map(here.map((i) => {
      if (put !== null && i === me) { feet.current.set(i, { ...put.spot, gone: 0 }); return [i, { ...put.spot, gone: 0, walking: false }] as const; }
      const to = plan?.spot(i, beat) ?? spots[i] ?? { x: 0, z: 0, yaw: 0 };
      const was = feet.current.get(i) ?? (ours.includes(i) ? { ...to, gone: 0 } : { ...DOOR, x: DOOR.x + (more.indexOf(i) - 1.5) * 0.9, yaw: 0, gone: 0 });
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
    const held = going !== null ? Math.max(0, 1 - beat / (LET_GO * 2)) : 1;
    const hands = held > 0 ? standingHands(set, at) : [];
    for (const c of [0, 2, 4, 6]) {
      const [a, b] = [rigs[c]?.current, rigs[c + 1]?.current];
      const own = pairIn(set, c, c + 1);
      if (a && b) applyBaked([a, b], own.pair, own.rest);
    }
    const settled = [...placed.values()].every((p) => !p.walking);
    for (const i of here) {
      const [rig, shape, spot] = [rigs[i]?.current, set.shapes[i], placed.get(i)];
      if (!rig || shape === undefined || spot === undefined) continue;
      const arms = put !== null && i === me ? { idle: { arms: [put.hand === "left" ? GIVES : HANGS, put.hand === "right" ? GIVES : HANGS] as const, turn: 0, nod: 0, sway: 0 }, hand: {} } : plan === null ? { idle: spot.walking ? stride(spot.gone, 0.8) : fidget(clock.elapsedTime, i), hand: {} } : armsIn(plan, i, beat);
      const idle = plan === null && Object.keys(hands[i] ?? {}).length > 0 ? { ...arms.idle, sway: 0 } : arms.idle;
      const own = i === me ? stray : NO_STRAY;
      rig.position.set(spot.x + Math.sin(spot.yaw) * own.ahead, 0, spot.z + Math.cos(spot.yaw) * own.ahead);
      rig.rotation.y = spot.yaw + idle.sway - (own.turn * Math.PI) / 180;
      wear(rig, shape, plan?.grow(i, beat) ?? 0);
      applyToRigs([rig], [shape], { ...idleDials(idle, 0), ...(held > 0 && settled ? lowered(set, i, hands[i] ?? {}, held) : {}), ...arms.hand });
    }
    for (const { pair, from } of plan?.stars ?? []) {
      const [a, b] = [rigs[pair[0]]?.current, rigs[pair[1]]?.current];
      const two = pairIn(set, ...pair);
      const pose = armsAt(two, bakeOf(two.key), (beat - from) / STAR);
      if (a && b && here.includes(pair[0]) && !(put !== null && pair.includes(me))) { applyBaked([a, b], two.pair, pose); [a, b].forEach((rig, d) => { const shape = two.pair[d]; if (shape) wear(rig, shape, bakedGrow(pose, d)); }); }
    }
    const mine = placed.get(me);
    if (mine === undefined) return;
    ring.current?.position.set(mine.x + Math.sin(mine.yaw) * stray.ahead, 0.012, mine.z + Math.cos(mine.yaw) * stray.ahead);
    goal.current?.position.set(marks?.to?.x ?? 0, marks?.to ? 0.014 : -1, marks?.to?.z ?? 0);
    const faces = marks?.face ?? null;
    if (arrow.current !== null) { arrow.current.visible = faces !== null; arrow.current.position.set(mine.x, 0.016, mine.z); arrow.current.rotation.y = faces?.yaw ?? 0; }
    dots.current?.children.forEach((dot, k) => { const p = marks?.path[Math.round((k * ((marks.path.length || 1) - 1)) / (DOTS - 1))]; dot.position.set(p?.x ?? 0, p === undefined ? -1 : 0.013, p?.z ?? 0); });
    if (onLens !== undefined) {
      const far = Math.max(1, Math.hypot(camera.position.x - mine.x, camera.position.y, camera.position.z - mine.z));
      const each = camera instanceof THREE.PerspectiveCamera ? (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / size.height : 0.01;
      const on = new THREE.Vector3(mine.x, 0.4, mine.z).project(camera);
      onLens({ across: each, ahead: (each * far) / Math.max(1, camera.position.y), x: ((on.x + 1) / 2) * size.width, y: ((1 - on.y) / 2) * size.height });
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
      <group ref={dots}>{Array.from({ length: DOTS }, (_, k) => <mesh key={k} position={[0, -1, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.05, 16]} /><meshBasicMaterial color="#ffc247" toneMapped={false} /></mesh>)}</group>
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

function Hall({ hall, ...dancers }: { readonly hall: (typeof HALL)[keyof typeof HALL] } & Parameters<typeof Dancers>[0]) {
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
function Shape({ want, side, show = false }: { readonly want: Want; readonly side: Side; /** A dot goes along it, the way a thumb would. */ readonly show?: boolean }) {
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
function Own({ drawn, side }: { readonly drawn: Drawn; readonly side: Side }) {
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
function Aloud({ on, onChange }: { readonly on: boolean; readonly onChange: (on: boolean) => void }) {
  if (!canSpeak()) return null;
  return <button className="music-button" aria-label="Ryan’s voice" aria-pressed={on} onClick={() => { onChange(!on); }}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />{on ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}</svg></button>;
}

export function LearnScene({ onLeave }: { /** Back to town, if that's where they came from. */ readonly onLeave?: () => void }) {
  const band = useBand(false);
  const [card, setCard] = useState(loadCard);
  const [role, setRole] = useState<Role | null>(null);
  const [picking, setPicking] = useState(false);
  const [music, setMusic] = useState(false);
  /** What they've been through without it. */
  const [walked, setWalked] = useState<readonly SquareCallId[]>([]);
  const keep = (c: Card) => { setCard(c); saveCard(c); };
  const [mine, setMine] = useState(loadMine);
  const [safe, setSafe] = useState(loadSafe);
  const [keeping, setKeeping] = useState(false);
  const [aloud, setAloud] = useState(loadAloud);
  const built = { mine, onMine: (m: Mine) => { setMine(m); saveMine(m); }, safe, onSafe: (s: Safe) => { setSafe(s); saveSafe(s); }, aloud, onAloud: (on: boolean) => { setAloud(on); saveAloud(on); if (on) wake(); } };
  const leave = onLeave === undefined ? {} : { onLeave };
  if (role !== null && music) return <Dancing mine={mine} aloud={aloud} onAloud={built.onAloud} band={band} first={role} card={card} walked={walked} onCard={keep} onSlow={(r) => { band.stop(); setRole(r); setMusic(false); }} {...leave} />;
  if (role !== null) return <Practicing key={role} {...built} role={role} card={card} onCard={keep} onWalked={(id) => { setWalked((w) => (w.includes(id) ? w : [...w, id])); }} onSwitch={() => { setRole(otherOf(role)); }} onMusic={() => { band.play(band.tune); setMusic(true); }} {...leave} />;
  const go = (r: Role) => { if (aloud) wake(); setRole(r); };
  const names = card.wants.map((id) => callName({ call: id, who: "all" }));
  return (
    <main className="r2p squares learn-hello">
      <Him />
      <h1>What would you like to learn?</h1>
      <p>{names.length === 0 ? "Your dance card’s empty, so we’ll do Pass Thru and U Turn Back." : names.length > 5 ? `${names.slice(0, 4).join(", ")} and ${String(names.length - 4)} more.` : `${names.join(", ")}.`}</p>
      <button onClick={() => { setPicking(true); }}>Change my dance card</button>
      <p>We’ll build each move first. You put your dancer where they go, then choose what your thumbs do for it. There’s no music, and nobody hurries you.</p>
      <div className="learn-parts"><button onClick={() => { go("boy"); }}>Dance the boy’s part</button><button onClick={() => { go("girl"); }}>Dance the girl’s part</button></div>
      <button onClick={() => { setKeeping(true); }}>Save or load a backup</button>
      {onLeave !== undefined && <button onClick={onLeave}>Back to town</button>}
      {picking && <CardSheet card={card} onCard={keep} onClose={() => { setPicking(false); }} />}
      {keeping && <KeepSafe mine={mine} safe={safe} onSafe={built.onSafe} onClose={() => { setKeeping(false); }} />}
    </main>
  );
}
function CardSheet({ card, role, onCard, onClose }: { readonly card: Card; readonly role?: Role; readonly onCard: (c: Card) => void; readonly onClose: () => void }) {
  return (
    <div className="learn-card" role="dialog" aria-modal="true" aria-label="Your dance card">
      <header><h2>Your dance card</h2><button onClick={onClose}>Done</button></header>
      <div><DanceCard card={card} {...(role === undefined ? {} : { role })} onChange={onCard} /></div>
    </div>
  );
}
function Him({ talk = false }: { readonly talk?: boolean }) {
  const doing = useRef<Doing>({ point: null, wave: false, talk: false, lively: 0, look: 0.3 });
  useEffect(() => { doing.current = { ...doing.current, talk }; }, [talk]);
  return <div className="learn-him" aria-hidden="true"><Ryan doing={doing} /></div>;
}

function Dancing({ mine, aloud, onAloud, band, first, card, walked, onCard, onSlow, onLeave }: { readonly mine: Mine; readonly aloud: boolean; readonly onAloud: (on: boolean) => void; readonly band: ReturnType<typeof useBand>; readonly first: Role; readonly card: Card; readonly walked: readonly SquareCallId[]; /** Without the music, in the part they're dancing. */ readonly onSlow: (role: Role) => void; readonly onCard: (c: Card) => void; readonly onLeave?: () => void }) {
  const [lesson, setLesson] = useState(() => newLesson(first, withMusic(card, first, walked), card.known, mine));
  const lessonRef = useRef(lesson);
  const spoke = useRef<number | null>(null);
  useEffect(() => hush, []);
  const glassRef = useRef<Glass>({ strokes: new Map(), done: [], beat: null });
  const [shown, setShown] = useState<{ half: number; want: Want | null }>({ half: 0, want: null });
  const [asking, setAsking] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [sure, setSure] = useState(false);
  /** He can answer the question they left for him another day. */
  const [ready, setReady] = useState(false);
  const [down, setDown] = useState<readonly Side[]>([]);
  const cast = useMemo(() => castFor(lesson.role), [lesson.role]);
  const trail = useRef<SVGPolylineElement>(null);
  const dark = useMedia("(prefers-color-scheme: dark)");
  const hall = dark ? HALL.dark : HALL.light;
  const hold = asking || choosing || sure || lesson.offer === "now";
  // Any boy of the four can have a Star Thru with any girl of them.
  useEffect(() => { for (const b of ours) for (const g of ours) if (b % 2 === 0 && g % 2 === 1) theQuickFloor.ask(pairIn(cast.set, b, g).pair); }, [cast]);
  useEffect(() => {
    if (leftForHim() === null || !mayAsk()) return;
    let gone = false;
    void howMany().then((r) => { if (!gone && r.why === null && (r.left ?? 0) > 0) setReady(true); });
    return () => { gone = true; };
  }, []);

  const change = (next: Lesson) => {
    const was = lessonRef.current;
    if (next === was) return;
    lessonRef.current = next;
    setLesson(next);
    const { round } = next;
    // A Star Thru's arms take a moment to work out, so it's asked for as soon as it's to be called.
    if (round !== null && round !== was.round) for (const two of starsOf(cast.set, round.danced)) theQuickFloor.ask(two.pair);
    if (next.known !== was.known && next.role === was.role) onCard({ ...card, known: { ...card.known, [next.role]: next.known }, stars: card.stars + next.stars - was.stars });
  };
  const each = useEffectEvent(() => {
    const now = band.beat();
    const glass = glassRef.current;
    glass.beat = now;
    if (now === null) return;
    glass.done = glass.done.filter((s) => (s.up ?? now) > now - 6);
    change(onBeat(lessonRef.current, now, [...glass.done, ...glass.strokes.values()], hold));
    const want = hintNow(lessonRef.current, now);
    const called = lessonRef.current.round;
    // He takes a moment to start.
    if (called !== null && spoke.current !== called.start && now >= called.start - called.words.length - 0.4) { spoke.current = called.start; if (aloud) say(saying(called.danced.call), 1.15); }
    const half = Math.floor(now * 2);
    setShown((was) => (was.half === half && was.want === want ? was : { half, want }));
  });
  const eachRef = useRef(() => { /* Until it's there. */ });
  useEffect(() => { eachRef.current = () => { each(); }; }, []);
  /** Where the call's got to. It can be behind where it should be for a moment, when they've just been waited for. */
  const reached = useRef({ start: -1, beat: 0 });
  const [showing] = useState(() => (frame: number): Showing => {
    eachRef.current();
    const { at, round, coming } = lessonRef.current;
    const now = glassRef.current.beat;
    const rest = { at, coming: coming !== null, still: false, stray: NO_STRAY };
    if (round === null || now === null || now <= round.start) { reached.current.start = -1; return { ...rest, going: null }; }
    if (reached.current.start !== round.start) reached.current = { start: round.start, beat: 0 };
    reached.current.beat = Math.min(danceBeat(round, now), reached.current.beat + frame * 6);
    return { ...rest, going: { danced: round.danced, beat: reached.current.beat } };
  });

  const press = (e: PointerEvent<HTMLDivElement>) => {
    const beat = band.beat();
    if (beat === null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const side: Side = e.clientX < box.left + box.width / 2 ? "left" : "right";
    glassRef.current.strokes.set(e.pointerId, { side, points: [{ x: e.clientX, y: e.clientY, beat }], up: null });
    setDown([...glassRef.current.strokes.values()].map((s) => s.side));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const stroke = glassRef.current.strokes.get(e.pointerId);
    const beat = band.beat();
    if (stroke === undefined || beat === null) return;
    stroke.points.push({ x: e.clientX, y: e.clientY, beat });
    const box = e.currentTarget.getBoundingClientRect();
    trail.current?.setAttribute("points", stroke.points.slice(-40).map((p) => `${String(p.x - box.left)},${String(p.y - box.top)}`).join(" "));
  };
  const lift = (e: PointerEvent<HTMLDivElement>) => {
    const { strokes, done } = glassRef.current;
    const stroke = strokes.get(e.pointerId);
    if (stroke === undefined) return;
    strokes.delete(e.pointerId);
    done.push({ ...stroke, up: band.beat() ?? stroke.points.at(-1)?.beat ?? 0 });
    trail.current?.setAttribute("points", "");
    setDown([...strokes.values()].map((s) => s.side));
  };

  const { round, last, offer } = lesson;
  const now = shown.half / 2;
  const other = lesson.role === "boy" ? "girl" : "boy";
  const swap = () => { setSure(false); glassRef.current.strokes.clear(); setDown([]); change(switched(lessonRef.current)); };
  const soon = round !== null && now >= round.start - round.words.length - 4;
  const saidBy = round === null ? 0 : Math.floor(now - (round.start - round.words.length)) + 1;
  const on = round === null ? -1 : round.steps.findIndex(({ to }) => now < round.start + to);
  const says = sure ? `Want to dance the ${other}’s part? Everybody goes back to the start.` : offer === "now" ? `You’re getting good at this! Would you like to try the ${other}’s part?`
    : !band.playing ? "The music’s stopped. Tap below when you’re ready." : saidOf(lesson, now) ?? "Watch for the call, and go when I’ve finished saying it.";
  const drawn = round?.steps.find((p) => p.want === shown.want)?.drawn;
  const side = drawn?.side ?? (shown.want === null ? null : sideFor(shown.want));
  return (
    <div className="r2p squares learn">
      <header>
        <Him talk={saidBy > 0 && round !== null && now < round.start} />
        <div className="learn-says"><p role="status">{last?.how === "star" && says === last.says ? "★ " : ""}{says}</p>
          {(sure || offer === "now") && <div><button className="is-main" onClick={swap}>Yes, switch</button><button onClick={() => { setSure(false); change(staying(lessonRef.current)); }}>Stay as I am</button></div>}
        </div>
      </header>
      <nav aria-label="NPC Ryan">
        <button onClick={() => { setAsking(true); setReady(false); }}>{ready ? "He can answer yours" : "Ask Ryan"}</button>
        <button disabled={sure || offer === "now"} onClick={() => { setSure(true); }}>Switch part</button>
        <button onClick={() => { onSlow(lesson.role); }}>No music</button>
        <Aloud on={aloud} onChange={onAloud} />
        <button className="music-button" aria-label="Music" aria-haspopup="dialog" onClick={() => { setChoosing(true); }}><Notes /></button>
        <b aria-label={`${String(lesson.stars)} stars`}>★{lesson.stars}</b>
        {onLeave !== undefined && <button aria-label="Back to town" onClick={() => { band.stop(); onLeave(); }}>✕</button>}
      </nav>
      <div className="learn-floor" style={{ background: hall.wall }}>
        <Hall hall={hall} cast={cast} eight={lesson.eight} showing={showing} />
        <div className="learn-call" aria-live="polite">
          {round !== null && soon && <strong>{round.words.map((w, k) => <span key={k} className={k < saidBy ? "is-said" : undefined}>{w} </span>)}</strong>}
          {round !== null && soon && stepsShown(lesson) && <ol aria-label={`How to dance ${saying(round.danced.call)}`}>{round.steps.map((p, k) => k < Math.min(Math.max(0, on), round.steps.length - 2) || k > Math.max(0, on) + 1 ? null : <li key={k} className={p.judged.done !== null ? "is-done" : k === on && now >= round.start - 1 ? "is-on" : undefined}>{inShort(p.want)}</li>)}</ol>}
        </div>
      </div>
      <div className="learn-glass" role="application" aria-label="Your hands: the left half of this is your left hand, and the right half your right" onPointerDown={press} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} onContextMenu={(e) => { e.preventDefault(); }}>
        {(["left", "right"] as const).map((s) => <div key={s} className={`learn-hand${down.includes(s) ? " is-down" : ""}${side === s && shown.want?.act !== "wait" ? " is-asked" : ""}${shown.want?.act === "wait" ? " is-still" : ""}`}>
          {side === s && shown.want !== null && (drawn === undefined ? <Shape want={shown.want} side={s} /> : <Own drawn={drawn} side={s} />)}<span>{s === "left" ? "Left hand" : "Right hand"}</span></div>)}
        {shown.want?.act === "wait" && <p className="learn-wait">Wait</p>}
        <svg className="learn-trail" aria-hidden="true"><polyline ref={trail} points="" /></svg>
        {!band.playing && <button className="learn-again" onClick={() => { band.play(band.tune); change({ ...lessonRef.current, round: null }); }}>Start the music</button>}
      </div>
      {choosing && <MusicSheet band={band} onClose={() => { setChoosing(false); }} onFindKey={() => { window.open("#key", "_blank", "noreferrer"); }} />}
      {asking && <AskRyan here={{ page: "learn", calls: round === null ? [] : [saying(round.danced.call)], set: [`the ${lesson.role}'s part`, `learning ${callName({ call: aimOf(lesson), who: "all" })}`] }} onClose={() => { setAsking(false); }} />}
    </div>
  );
}

/** No music. A move they haven't built is built first, and then it's one piece of it at a time, and it's the player's thumb that moves them. */
function Practicing({ role, card, mine, onMine, safe, onSafe, aloud, onAloud, onCard, onWalked, onSwitch, onMusic, onLeave }: { readonly role: Role; readonly card: Card; readonly mine: Mine; readonly onMine: (m: Mine) => void; readonly safe: Safe; readonly onSafe: (s: Safe) => void; readonly aloud: boolean; readonly onAloud: (on: boolean) => void; readonly onCard: (c: Card) => void; readonly onWalked: (id: SquareCallId) => void; readonly onSwitch: () => void; readonly onMusic: () => void; readonly onLeave?: () => void }) {
  const list = practiceList(card.wants);
  const cast = useMemo(() => castFor(role), [role]);
  const begin = (id: SquareCallId): Build => building(id, role, (at, danced) => { const plan = called(cast.set, at, danced); return (beat) => plan.spot(cast.me, beat); });
  /** What's on the page. How far they've got is only in the refs, or it'd all be drawn again every frame. */
  const [p, setP] = useState(() => practicing(BEGIN_WITH[0], role, mine[role][BEGIN_WITH[0]]));
  const nowRef = useRef(p);
  /** Null once it's built, and then they dance it. */
  const [b, setB] = useState<Build | null>(() => (isBuilt(mine, role, BEGIN_WITH[0]) ? null : begin(BEGIN_WITH[0])));
  const buildRef = useRef(b);
  const lens = useRef<Lens>({ across: 0.01, ahead: 0.01, x: 0, y: 0 });
  const [onLens] = useState(() => (l: Lens): void => { lens.current = l; });
  const thumbRef = useRef<(Omit<Thumb, "points"> & { readonly points: Point[] }) | null>(null);
  /** What it's come to on the floor, for putting them somewhere. */
  const onFloor = useRef({ right: 0, ahead: 0, round: 0, centre: { x: 0, y: 0 } });
  const presses = useRef(0);
  const [down, setDown] = useState<Side | null>(null);
  const [sheet, setSheet] = useState<"card" | "safe" | null>(null);
  const [due, setDue] = useState(false);
  const trail = useRef<SVGPolylineElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const hall = useMedia("(prefers-color-scheme: dark)") ? HALL.dark : HALL.light;
  const danced = b?.danced ?? p.danced;
  useEffect(() => { for (const two of starsOf(cast.set, danced)) theQuickFloor.ask(two.pair); }, [cast, danced]);
  /** For showing the way, if they've chosen to draw it. */
  const blocks = useMemo(() => { const plan = called(cast.set, p.at, p.danced); return blocksOf(p.steps, (beat) => plan.spot(cast.me, beat)); }, [cast, p.at, p.danced, p.steps]);
  const blocksRef = useRef(blocks);
  useEffect(() => { blocksRef.current = blocks; }, [blocks]);
  const change = (next: typeof p) => {
    const was = nowRef.current;
    nowRef.current = next;
    if (next.tries > was.tries) { onWalked(next.id); setDue(backupDue(safe, mine, Date.now())); }
    if (next.id !== was.id || next.steps !== was.steps || next.phase !== was.phase || next.k !== was.k || next.sure !== was.sure || next.fix !== was.fix || next.tries !== was.tries || asksWhatNext(next) !== asksWhatNext(was)) setP(next);
  };
  const changeBuild = (next: Build | null) => {
    const was = buildRef.current;
    buildRef.current = next;
    if (next?.phase === "built") {
      const made = withMove(mine, role, next.id, piecesOf(next));
      onMine(made);
      buildRef.current = null;
      setB(null);
      change(practicing(next.id, role, made[role][next.id]));
    } else if (was === null || next === null || !looksTheSame(was, next)) setB(next);
  };
  const each = useEffectEvent((frame: number, settled: boolean) => {
    const thumb = thumbRef.current;
    if (buildRef.current === null) { change(tick(nowRef.current, thumb, settled, frame)); return; }
    const finger: Finger | null = thumb === null ? null : { ...thumb, right: onFloor.current.right, ahead: onFloor.current.ahead, round: onFloor.current.round };
    changeBuild(build(buildRef.current, finger, settled, frame));
  });
  const eachRef = useRef((_frame: number, _settled: boolean) => { /* Until it's there. */ });
  useEffect(() => { eachRef.current = (frame, settled) => { each(frame, settled); }; }, []);
  const [showing] = useState(() => (frame: number, settled: boolean): Showing => {
    eachRef.current(frame, settled);
    const made = buildRef.current;
    if (made !== null) {
      const spot = putAt(made);
      return { at: made.at, going: made.phase === "places" ? null : { danced: made.danced, beat: made.beat }, coming: false, still: false, stray: NO_STRAY, put: spot === null ? null : { spot, hand: made.hand }, across: acrossOf(made), marks: marksIn(made) };
    }
    const s = nowRef.current;
    const beat = beatIn(s);
    const path = s.phase === "go" && s.steps[s.k]?.drawn?.kind === "path" ? blocksRef.current[s.k]?.path ?? [] : [];
    return { at: s.phase === "done" ? s.danced.after : s.at, going: beat === null ? null : { danced: s.danced, beat }, coming: false, still: heldStill(s), stray: s.stray, marks: { to: null, face: null, path } };
  });
  const point = (e: PointerEvent<HTMLDivElement>): Point => ({ x: e.clientX, y: e.clientY, beat: e.timeStamp / 1000 });
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest("button, select") !== null) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const side: Side = e.clientX < box.left + box.width / 2 ? "left" : "right";
    // Going round is round the hand's own middle, or round the dancer if it's on the floor.
    const pad = [...(e.currentTarget.querySelectorAll(".learn-hand"))].map((x) => x.getBoundingClientRect()).find((r) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top);
    const room = floor.current?.getBoundingClientRect();
    const centre = pad === undefined ? { x: (room?.left ?? 0) + lens.current.x, y: (room?.top ?? 0) + lens.current.y } : { x: pad.left + pad.width / 2, y: pad.top + pad.height / 2 };
    onFloor.current = { right: 0, ahead: 0, round: 0, centre };
    pointer.current = e.pointerId;
    thumbRef.current = { id: ++presses.current, side, points: [point(e)], up: null };
    setDown(side);
  };
  /** The last one down is the one that counts. */
  const pointer = useRef<number | null>(null);
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const thumb = thumbRef.current;
    const was = thumb?.points.at(-1);
    if (thumb === null || was === undefined || pointer.current !== e.pointerId) return;
    const f = onFloor.current;
    const [a, z] = [{ x: was.x - f.centre.x, y: was.y - f.centre.y }, { x: e.clientX - f.centre.x, y: e.clientY - f.centre.y }];
    // Right on the middle, there's no telling which way round it's going.
    const by = Math.min(Math.hypot(a.x, a.y), Math.hypot(z.x, z.y)) < 12 ? 0 : Math.atan2(a.x * z.y - a.y * z.x, a.x * z.x + a.y * z.y);
    onFloor.current = { ...f, right: f.right + (e.clientX - was.x) * lens.current.across, ahead: f.ahead - (e.clientY - was.y) * lens.current.ahead, round: f.round + (by * 180) / Math.PI };
    thumb.points.push(point(e));
    // Dragging them, it's them that shows where the finger's been.
    const doing = buildRef.current?.phase;
    if (doing === undefined || doing === "draw") trail.current?.setAttribute("points", thumb.points.slice(-120).map((q) => `${String(q.x)},${String(q.y)}`).join(" "));
  };
  const lift = (e: PointerEvent<HTMLDivElement>) => {
    if (thumbRef.current === null || pointer.current !== e.pointerId) return;
    pointer.current = null;
    thumbRef.current = { ...thumbRef.current, up: e.timeStamp / 1000 };
    trail.current?.setAttribute("points", "");
    setDown(null);
  };
  const touch = { onPointerDown: press, onPointerMove: move, onPointerUp: lift, onPointerCancel: lift };
  const to = (id: SquareCallId, again = false) => {
    if (again || !isBuilt(mine, role, id)) changeBuild(begin(id));
    else { changeBuild(null); change(practicing(id, role, mine[role][id])); }
  };
  const on = b?.id ?? p.id;
  const want = b === null ? wantNow(p) : null;
  const drawn = b === null ? drawnNow(p) : undefined;
  const side = want === null ? null : drawn?.side ?? sideFor(want);
  const next = list[list.indexOf(on) + 1];
  const asks = b === null && asksWhatNext(p);
  const once = p.tries < 2;
  const says = b === null ? saysIn(p) : saysBuilding(b);
  useAloud(want === null || p.fix !== null ? says : `${says} ${doIt(want, drawn)}.`, aloud);
  const block = b === null ? undefined : b.blocks[b.k];
  const [drags, turns] = [b?.phase === "place", b?.phase === "turn"];
  const old = block === undefined ? null : before(mine, blockOf(block.want));
  const path = block === undefined ? null : pathFor(block);
  const pick = (what: Parameters<typeof choose>[1]) => { if (buildRef.current !== null) changeBuild(choose(buildRef.current, what)); };
  return (
    <div className="r2p squares learn">
      <header><Him /><div className="learn-says"><p role="status">{says}</p></div></header>
      <nav aria-label="Practice">
        <button onClick={() => { setSheet("card"); }}>My card</button>
        <button onClick={onSwitch}>Switch part</button>
        <button onClick={onMusic}>Music</button>
        {b === null ? <button onClick={() => { to(p.id, true); }}>Rebuild</button> : <button onClick={() => { changeBuild(null); change(practicing(b.id, role, mine[role][b.id])); }}>Skip</button>}
        <Aloud on={aloud} onChange={onAloud} />
        {onLeave !== undefined && <button aria-label="Back to town" onClick={onLeave}>✕</button>}
      </nav>
      <div className="learn-floor is-touched" ref={floor} style={{ background: hall.wall }} {...touch}>
        <Hall hall={hall} cast={cast} eight={b?.eight ?? p.eight} slow showing={showing} onLens={onLens} />
        <div className="learn-call" aria-live="polite">
          <select aria-label="Which move" value={on} onChange={(e) => { const id = list.find((m) => m === e.target.value); if (id !== undefined) to(id); }}>{list.map((id) => <option key={id} value={id}>{nameOf(id)}</option>)}</select>
          {want !== null && <p className="learn-do">{doIt(want, drawn)}</p>}
          {b !== null && b.blocks.length > 1 && b.phase !== "places" && b.phase !== "rewind" && b.phase !== "watch" && <ol aria-label="The pieces of it">{b.blocks.map((x, k) => (k < b.k - 1 || k > b.k + 2 ? null : <li key={k} className={k < b.k ? "is-done" : k === b.k ? "is-on" : undefined}>{inShort(x.want)}</li>))}</ol>}
          {b === null && p.steps.length > 1 && <ol aria-label="The pieces of it">{p.steps.map((q, k) => <li key={k} className={p.phase === "done" || k < p.k ? "is-done" : k === p.k && p.phase === "go" ? "is-on" : undefined}>{inShort(q.want)}</li>)}</ol>}
        </div>
      </div>
      <div className={`learn-glass${b !== null && !drags && !turns && b.phase !== "hand" && b.phase !== "draw" ? " is-quiet" : ""}`} role="application" aria-label="Your hands: the left half of this is your left hand, and the right half your right" {...touch} onContextMenu={(e) => { e.preventDefault(); }}>
        {(["left", "right"] as const).map((s) => <div key={s} className={`learn-hand${down === s ? " is-down" : ""}${side === s && want?.act !== "wait" ? " is-asked" : ""}${want?.act === "wait" ? " is-still" : ""}`}>
          {side === s && want !== null && (drawn === undefined ? <Shape want={want} side={s} show={down === null} /> : <Own drawn={drawn} side={s} />)}
          {turns && s === "right" && block !== undefined && <Shape want={{ hands: [], act: "turn", way: block.turn > 0 ? "right" : "left", half: true }} side={s} show={down === null} />}
          <span>{drags ? "Drag here or on the floor" : turns ? "Go round here" : s === "left" ? "Left hand" : "Right hand"}</span></div>)}
        {want?.act === "wait" && <p className="learn-wait">Wait</p>}
      </div>
      <svg className="learn-trail is-all" aria-hidden="true"><polyline ref={trail} points="" /></svg>
      {b?.phase === "pick" && block !== undefined && <div className="learn-picks" role="group" aria-label="What your thumb does">
        <button onClick={() => { pick("his"); }}><Shape want={block.want} side="left" /><span>{doIt(block.want)}</span></button>
        {path !== null && <button onClick={() => { pick("path"); }}><Own drawn={path} side="left" /><span>Trace the path you take</span></button>}
        {old !== null && <button onClick={() => { pick(old); }}><Own drawn={old} side="right" /><span>{doDrawn(old)}, as before</span></button>}
        <button onClick={() => { changeBuild(drawOwn(b)); }}><svg className="learn-shape is-blank" viewBox="0 0 100 100" aria-hidden="true"><path d="M18 66 C26 18 44 18 50 50 S74 82 82 34" /></svg><span>Make up my own</span></button>
      </div>}
      {b?.phase === "draw" && <button className="learn-back" onClick={() => { changeBuild(backToPicking(b)); }}>Back</button>}
      {b?.phase === "like" && b.drew !== null && <div className="learn-picks is-like">
        <div><Own drawn={b.drew} side={b.drew.side ?? "right"} /></div>
        <button className="is-main" onClick={() => { if (b.drew !== null) pick(b.drew); }}>Use this</button>
        <button onClick={() => { changeBuild(drawOwn(b)); }}>Draw it again</button>
      </div>}
      {asks && <div className="learn-next">
        {due && <SafeLine mine={mine} safe={safe} onSafe={(s) => { onSafe(s); setDue(false); }} onOpen={() => { setDue(false); setSheet("safe"); }} />}
        <button className={once ? "is-main" : undefined} onClick={() => { change(again(nowRef.current)); }}>Try it again</button>
        {next !== undefined ? <button className={once ? undefined : "is-main"} onClick={() => { to(next); }}>Next: {nameOf(next)}</button> : <button className={once ? undefined : "is-main"} onClick={onMusic}>Try them with music</button>}
      </div>}
      {sheet === "card" && <CardSheet card={card} role={role} onCard={onCard} onClose={() => { setSheet(null); }} />}
      {sheet === "safe" && <KeepSafe mine={mine} safe={safe} onSafe={onSafe} onClose={() => { setSheet(null); }} />}
    </div>
  );
}
