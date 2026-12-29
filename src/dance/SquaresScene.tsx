/**
 * 🧪 `#squares` (2026-12-28): made-up dancers arrive, chat round the edge of the floor, square up when they're told to, and then
 * the heads walk in and Star Thru with the dancer opposite, go home, and the sides do the same. The Star Thrus are worked
 * out while all that goes on, and the first call waits for the last of the heads' if it has to. Or it's a Square Thru
 * (`square-thru.ts`) or a Right and Left Grand (`grand.ts`), or those two with an Allemande Left between them (`run.ts`), which need nothing worked out ahead. Who's there, and what a new
 * number of squares does to them, is `party.ts`.
 */
import { createRef, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type * as THREE from "three";
import { Object3D } from "three";
import { eveningAt } from "./arrival";
import { FOV, look, LOOK_AT, stageView } from "./floor-camera";
import { DOOR } from "./floor-plan";
import { changing, gathered, joined, newParty, readyFor, squared, whereIs, type Clock, type Party, type Who } from "./party";
import { hugAt, hugDials, shakeAt, shakeDials } from "./greeting";
import { chat, fade, fidget, idleDials, STILL, stride, wave, type Idle } from "./idle";
import { applyBaked, blendPoses, sampleBaked, type BakedTrack } from "./baked-tracks";
import type { CharacterBodyShape } from "../services/body-shapes";
import { Dancer } from "./Dancer";
import { applyToRigs } from "./pose-dials";
import { coupleKey, theQuickFloor } from "./quick-floor";
import { GRAND, grandPulls, pullsOf } from "./grand";
import { turnArm } from "./arm-turn";
import { pullArm, type PullBy } from "./pull-by";
import { ALLEMANDE, cornerFor, GRAND_FROM, JOIN, RELEASE, RUN, RUN_HOME } from "./run";
import { SQUARE_THRU, squareThruPulls, turnOfDancer } from "./square-thru";
import { callAt, FIGURE, LENGTHS, pairOf, sayingOf, turnOf, type Call, type Pair, type SquareSet } from "./square-set";
import { EDGE, halfFloor } from "./squaring-up";
import { DEFAULT_BPM } from "./useDancePerformance";
import { bodyOf, restArm, toDials, type Vec } from "./whole-move";
import "./review2-phone.css";

const SIZES = [1, 2, 3, 4, 5] as const;
/** Past `#live`'s made-up dancers. */
const FIRST_SAMPLE = 9000;
/** Each couple's beau and belle, one shade a couple. */
const COLORS = ["#e2725b", "#5b8ce2", "#c98a2b", "#3f9a8a", "#b4513c", "#3f68b4", "#8d6bb0", "#5f8f3e"] as const;
/** Room between two squares, back to back (m): Ryan's number to start with, and the least and most the dial goes to. */
const AISLE = { start: 3.8, min: 0.8, max: 6 } as const;
const CALLS: readonly { readonly call: Call; readonly name: string }[] = [{ call: "star-thru", name: "Star Thru" }, { call: "square-thru", name: "Square Thru" }, { call: "grand", name: "Right and Left Grand" }, { call: "run", name: "Square Thru, Allemande Left, Grand" }];
const nameOf = (call: Call) => CALLS.find((c) => c.call === call)?.name ?? call;
const PAIRS = [0, 1, 2, 3] as const;
/** Beats to raise the arms out of a hang, or drop them back. */
const ARMS = 1;
const CALL_BEATS = 4;
/** A breath between the last dancer home, or the last wave, and the call (s), and how long everyone takes to stand still for it. */
const BREATH = 0.6;
const CALM = 0.6;
/** The watchers' colours, none of them a dancer's. */
const WATCHERS_WEAR = ["#d4a5c9", "#e6c84f", "#7fc4d9", "#9ccb6b", "#e08fa0", "#b79ae0", "#f0a868", "#6fb7a4"] as const;

/** The clock, and what's called for the next round. */
interface Night extends Clock { next: Call }
type NightRef = { readonly current: Night };
const startOf = (): Night => ({ clock: 0, arriving: 0, since: null, beat: 0, call: "star-thru", next: "star-thru", ease: 1, joined: new Set() });

/** Somebody in the hall: where they are and what they're doing with themselves, or undefined if they aren't here. */
function bodyAt(party: Party, night: Night, who: Who): { x: number; z: number; yaw: number; idle: Idle; hand: Record<string, number>; dancing: boolean } | undefined {
  const here = whereIs(party, night, who);
  if (here === undefined) return undefined;
  const { p, gone, speed, doing } = here;
  const n = "dancer" in who ? who.dancer : 1000 + who.watcher;
  const talk = chat(night.clock, n);
  const just = (idle: Idle, yaw = p.yaw) => ({ ...p, yaw, idle, hand: {}, dancing: false });
  if (doing === "dancing") return { ...just(STILL), dancing: true };
  // Fast, their arms would only blur.
  if (doing === "coming") return just(blend(talk, fade(stride(gone, speed), 1 / Math.sqrt(here.rate ?? 1)), Math.min(1, speed / 0.6)));
  const since = night.since ?? 0;
  if ("watcher" in who) {
    if (night.since === null || doing !== "chatting") return just(blend(talk, stride(gone, speed), Math.min(1, speed / 0.6)));
    // Once people leave to square up, they turn most of the way to the floor, and still partly to each other, and talk a little less.
    const floor = Math.atan2(-party.corner.x - p.x, -party.corner.z - p.z);
    const u = Math.min(1, Math.max(0, (since - 2) / 2));
    const turn = Math.atan2(Math.sin(floor - p.yaw), Math.cos(floor - p.yaw));
    return just(fade(talk, 1 - 0.35 * Math.min(1, since / 2)), p.yaw + 0.75 * turn * u * u * (3 - 2 * u));
  }
  if (doing === "chatting" || party.up === undefined) return just(talk);
  if (doing === "late") {
    // In their place, they stand ready.
    const ready = readyFor(party, Math.floor(n / 8), night.clock);
    return just(blend(fade(fidget(night.clock, n), 1 - Math.min(1, Math.max(0, ready / CALM))), stride(gone, speed), Math.min(1, speed / 0.6)));
  }
  const { walks, waves } = party.up;
  const home = walks.walks[n]?.home ?? 0;
  const hello = walks.greetings.find((g) => (g.a === n || g.b === n) && since > g.from && since < g.from + g.lasts);
  const words = walks.talks.find((g) => g.who.includes(n) && since > g.from && since < g.from + g.lasts);
  const own = squaringIdle(night, { gone, speed, home, since, wave: waves[n] }, n);
  const out = hello === undefined ? 0 : (hello.kind === "shake" ? shakeAt : hugAt)(since - hello.from);
  const talking = words === undefined ? 0 : Math.min(1, (since - words.from) / 0.4, (words.from + words.lasts - since) / 0.4);
  const idle = talking > 0 ? blend(own, chat(night.clock * 1.4, n), talking) : fade(own, 1 - out);
  const hand = hello === undefined ? {} : hello.kind === "shake"
    ? shakeDials(hello.a === n ? hello.pose.a : hello.pose.b, since - hello.from, 0)
    : hugDials(hello.a === n ? hello.pose.a : hello.pose.b, since - hello.from, 0);
  return { ...p, idle, hand, dancing: false };
}
function squaringIdle(night: Night, { gone, speed, home, since, wave: waves }: { gone: number; speed: number; home: number; since: number; wave: number | undefined }, who: number): Idle {
  if (since < home) return blend(chat(night.clock, who), stride(gone, speed), Math.min(1, gone / 0.4));
  // Off to say hello, they walk like anyone; standing, they fidget.
  const going = Math.min(1, speed / 0.6);
  const idle = { ...fade(blend(STILL, fidget(night.clock, who), Math.min(1, since - home)), 1 - going), arms: stride(gone, speed).arms };
  return fade(waves === undefined ? idle : wave(since - waves, idle), night.ease);
}
/** From one to the other. Arms go by way of hanging, so nobody's elbow swings through them. */
const blend = (a: Idle, b: Idle, u: number): Idle => (u < 0.5 ? fade(a, 1 - 2 * u) : fade(b, 2 * u - 1));

interface Dance { readonly pair: Pair; readonly key: string; readonly rest: Record<string, number>; readonly sides: readonly [number, number] }

const dances = (set: SquareSet): Dance[] => PAIRS.map((k) => {
  const [a, b] = pairOf(k).map((i) => set.shapes[i]);
  if (a === undefined || b === undefined) throw new RangeError("SquaresScene: a square without its eight");
  const rest: Record<string, number> = {};
  [a, b].forEach((shape, d) => {
    const arm = restArm(bodyOf(shape));
    for (const [key, v] of Object.entries(toDials({ x: 0, z: 0, yaw: 0, arms: [arm, arm] }, d))) if (!key.includes(".torso.")) rest[key] = v;
    for (const side of ["left", "right"]) rest[`${String(d)}.forearm-${side}.turn`] = 0;
    rest[`${String(d)}.offset.x`] = 0;
    rest[`${String(d)}.offset.z`] = 0;
  });
  return { pair: [a, b], key: coupleKey([a, b]), rest, sides: [a.forearm.radialSegments, b.forearm.radialSegments] };
});

const bakeOf = (key: string): BakedTrack | undefined => {
  const a = theQuickFloor.answer(key);
  return typeof a === "object" ? a.bake : undefined;
};

/** The pair's arms, `t` through their call: out of a hang before it, back to one after. */
function armsAt({ rest, sides }: Dance, bake: BakedTrack | undefined, t: number): Record<string, number> {
  if (bake === undefined) return rest;
  const away = (t < 0 ? -t : Math.max(0, t - 1)) * CALL_BEATS / ARMS;
  if (away >= 1) return rest;
  const pose = sampleBaked(bake, t, sides);
  return away === 0 ? pose : blendPoses(pose, rest, away * away * (3 - 2 * away));
}

/** One use of an arm: which, from when to when, and its dials, in beats of the round. */
interface Use { readonly side: 0 | 1; readonly from: number; readonly to: number; readonly dials: (beat: number, d: number) => Record<string, number> }
const later = (u: Use, by: number): Use => ({ side: u.side, from: u.from + by, to: u.to + by, dials: (beat, d) => u.dials(beat - by, d) });

/** Everything dancer `d`'s arms do in a call that isn't solved, and when they're on their feet. */
function usesOf(set: SquareSet, call: Exclude<Call, "star-thru">): (d: number) => { uses: readonly Use[]; walks: readonly (readonly [number, number])[] } {
  const use = (shape: CharacterBodyShape) => ({ pull, who }: { pull: PullBy; who: 0 | 1 }): Use => ({ side: pull.side, from: pull.join - 1, to: pull.release + 1.1, dials: pullArm(pull, who, shape) });
  const pulls = call === "square-thru" ? [] : grandPulls(set.grand, set, set.shapes);
  return (d) => {
    const shape = set.shapes[d];
    if (shape === undefined) throw new RangeError("SquaresScene: a square without its eight");
    const lead = turnOfDancer(d);
    const thru = call === "grand" ? [] : squareThruPulls(set.squareThru, set, set.shapes, d).map(use(shape));
    if (call === "square-thru") return { uses: thru.map((u) => later(u, lead * FIGURE)), walks: [[lead * FIGURE, lead * FIGURE + SQUARE_THRU]] };
    const grand = pullsOf(pulls, d).map(use(shape));
    if (call === "grand") return { uses: grand, walks: [[0, GRAND]] };
    const half = set.run.turns[(d % 2 === 0 ? d : cornerFor(d)) / 2]?.halves[d % 2 === 0 ? 0 : 1];
    if (half === undefined) throw new RangeError("SquaresScene: nobody to turn with");
    const turn: Use = { side: 0, from: JOIN - 1.2, to: RELEASE + 1, dials: turnArm(half, JOIN, RELEASE) };
    const each = [0, 1].flatMap((k) => [...(k === lead ? thru : []), turn, ...grand.map((u) => later(u, GRAND_FROM))].map((u) => later(u, k * RUN)));
    return { uses: each, walks: [0, 1].map((k) => [k * RUN + (k === lead ? 0 : ALLEMANDE), k * RUN + RUN_HOME] as const) };
  };
}

/** Everyone's arms in a call that isn't solved: a hand to each in turn, and a step to the beat, the arms swinging a little when they aren't giving one. */
function handArms(set: SquareSet, call: Exclude<Call, "star-thru">): (dancer: number, beat: number) => { idle: Idle; hand: Record<string, number> } {
  const of = usesOf(set, call);
  const all = set.shapes.map((_, d) => of(d));
  return (dancer, beat) => {
    const { uses, walks } = all[dancer] ?? { uses: [], walks: [] };
    const free = (side: 0 | 1) => Math.min(1, ...uses.filter((a) => a.side === side).map((a) => Math.max(0, a.from - beat, beat - a.to) / 0.4));
    const step = stride(0.62 * beat, 0.6 * Math.max(0, ...walks.map(([from, to]) => Math.min(1, beat - from, to - beat))));
    const [l, r] = [fade(step, free(0)).arms[0], fade(step, free(1)).arms[1]];
    return { idle: { ...step, arms: [l, r] }, hand: Object.assign({}, ...uses.filter((a) => beat > a.from && beat < a.to).map((a) => a.dials(beat, 0))) as Record<string, number> };
  };
}

function Square({ set, square, party, nightRef }: { set: SquareSet; square: number; party: Party; nightRef: NightRef }) {
  const rigs = useMemo(() => set.shapes.map(() => createRef<THREE.Group>()), [set]);
  const four = useMemo(() => dances(set), [set]);
  const hands = useMemo(() => ({ grand: handArms(set, "grand"), "square-thru": handArms(set, "square-thru"), run: handArms(set, "run") }), [set]);
  useFrame(() => {
    const night = nightRef.current;
    const bodies = set.shapes.map((_, i) => {
      const body = bodyAt(party, night, { dancer: 8 * square + i });
      return body?.dancing === true && night.call !== "star-thru" ? { ...body, ...hands[night.call](i, night.beat), dancing: false } : body;
    });
    const dancing = bodies[0]?.dancing === true;
    // Hanging arms at their own length first, whatever a call left them at.
    if (!dancing) four.forEach((d, k) => {
      const [a, b] = pairOf(k).map((i) => rigs[i]?.current);
      if (a && b) applyBaked([a, b], d.pair, d.rest);
    });
    rigs.forEach(({ current }, i) => {
      const shape = set.shapes[i];
      if (current !== null && shape !== undefined) put(current, shape, bodies[i]);
    });
    if (dancing) four.forEach((d, k) => {
      const [a, b] = pairOf(k).map((i) => rigs[i]?.current);
      if (a && b) applyBaked([a, b], d.pair, armsAt(d, bakeOf(d.key), callAt(k, night.beat)));
    });
  });
  return set.shapes.map((shape, i) => {
    const rig = rigs[i];
    return rig === undefined ? null : <Dancer key={i} rig={rig} shape={shape} color={COLORS[i % COLORS.length]} />;
  });
}
function put(g: THREE.Group, shape: CharacterBodyShape, body: ReturnType<typeof bodyAt>) {
  g.visible = body !== undefined;
  if (body === undefined) return;
  g.position.set(body.x, 0, body.z);
  g.rotation.y = body.yaw + body.idle.sway;
  applyToRigs([g], [shape], { ...idleDials(body.idle, 0), ...body.hand });
}

/** Someone by themselves: a watcher, or anyone on their way out. */
function Person({ shape, color, at }: { shape: CharacterBodyShape; color: string | undefined; at: () => ReturnType<typeof bodyAt> }) {
  const rig = useRef<THREE.Group>(null);
  useFrame(() => { if (rig.current !== null) put(rig.current, shape, at()); });
  return <Dancer rig={rig} shape={shape} color={color} />;
}
/** On their way out, by where they come in a change's list of bodies. */
function leaverAt(party: Party, night: Night, body: number, who: number): ReturnType<typeof bodyAt> {
  if (party.change === undefined || night.arriving === null) return undefined;
  const here = changing(party.change, body, night.arriving);
  return here && { ...here.p, idle: blend(chat(night.clock, who), fade(stride(here.gone, here.speed), 1 / Math.sqrt(here.rate)), Math.min(1, here.speed / 0.6)), hand: {}, dancing: false };
}

const WALL_COLOR = "#e8e8e4";
/** The wall people gather along, and the back wall, the colour of the sky, with the door they come in by. They're behind it until they step through. The two walls meet at 0. */
function Walls() {
  return (
    <>
      <mesh position={[0, 30, FLOOR / 2]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[FLOOR, 60]} /><meshBasicMaterial toneMapped={false} color="#deded9" /></mesh>
      <mesh position={[-FLOOR / 2, 30, -0.02]}><planeGeometry args={[FLOOR, 60]} /><meshBasicMaterial toneMapped={false} color={WALL_COLOR} /></mesh>
      <mesh position={[-DOOR.along, DOOR.high / 2 + 0.08, -0.01]}><planeGeometry args={[DOOR.wide + 0.3, DOOR.high + 0.16]} /><meshBasicMaterial toneMapped={false} color="#c4c2ba" /></mesh>
      <mesh position={[-DOOR.along, DOOR.high / 2, 0]}><planeGeometry args={[DOOR.wide, DOOR.high]} /><meshBasicMaterial toneMapped={false} color="#8c8a82" /></mesh>
    </>
  );
}

/** Light from over the stage's left shoulder, with shadows as far as `reach` round `at`. */
function Sun({ at, reach }: { at: { x: number; z: number }; reach: number }) {
  const [target] = useState(() => new Object3D());
  return (
    <>
      <primitive object={target} position={[at.x, 0, at.z]} />
      <directionalLight key={reach} target={target} position={[at.x + 4, 8, at.z + 4]} intensity={1.4} castShadow shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach} shadow-camera-near={-reach} shadow-camera-far={reach * 2} />
    </>
  );
}

/** As much of the orbit controls as the camera needs. */
interface Hands {
  readonly target: THREE.Vector3;
  addEventListener(type: "start", f: () => void): void;
  removeEventListener(type: "start", f: () => void): void;
}

/** How wide the floor is, and the lowest the camera goes (m). */
const FLOOR = 120;
const LOW = 0.3;

/** How long the camera takes to step back for more squares, or in for fewer (s). */
const STEP_BACK = 2.5;

/**
 * Puts the camera at the stage, and leaves it alone once somebody has moved it, until `cue` changes. `at` is the middle of
 * the squares: with more of them, or fewer, it steps back or in. One finger, or the
 * mouse, looks round from where it stands; two fingers, or the wheel, are the orbit controls' own zoom and slide.
 */
function CameraCrew({ half, at, cue }: { half: { x: number; z: number }; at: { x: number; z: number }; cue: number }) {
  const heldRef = useRef(false);
  /** The floor it's looking at now, and the step it's taking to see another. */
  const seenRef = useRef<{ half: unknown; cue: number; width: number; height: number } | null>(null);
  const stepRef = useRef<{ t: number; from: readonly [Vec, Vec]; to: readonly [Vec, Vec] } | null>(null);
  const controls = useThree((s) => s.controls) as unknown as Hands | null;
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    if (controls === null) return;
    const down = new Map<number, { x: number; y: number }>();
    const press = (e: PointerEvent) => { if (e.pointerType !== "mouse" || e.button === 0) down.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
    const move = (e: PointerEvent) => {
      const was = down.get(e.pointerId);
      if (was === undefined) return;
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (down.size > 1) return;
      heldRef.current = true;
      const p = camera.position;
      const t = controls.target;
      t.set(...look([p.x, p.y, p.z], [t.x, t.y, t.z], e.clientX - was.x, e.clientY - was.y, canvas.clientHeight));
      camera.lookAt(t);
    };
    const lift = (e: PointerEvent) => { down.delete(e.pointerId); };
    canvas.addEventListener("pointerdown", press);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", lift);
    window.addEventListener("pointercancel", lift);
    return () => {
      canvas.removeEventListener("pointerdown", press);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
    };
  }, [controls, camera, canvas]);
  useFrame((now, frame) => {
    const hands = now.controls as unknown as Hands | null;
    if (hands === null) return;
    const p = now.camera.position;
    const t = hands.target;
    const going = stepRef.current;
    if (heldRef.current) stepRef.current = null;
    else if (going !== null) {
      going.t = Math.min(1, going.t + Math.min(frame, 0.1) / STEP_BACK);
      const u = going.t * going.t * (3 - 2 * going.t);
      const mix = (a: Vec, b: Vec): Vec => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
      p.set(...mix(going.from[0], going.to[0]));
      t.set(...mix(going.from[1], going.to[1]));
      now.camera.lookAt(t);
      if (going.t >= 1) stepRef.current = null;
    }
    // Zooming out while looking up would go down through the floor, or off the end of it to where there's nothing to see. Nor through a wall.
    const most = FLOOR - 2;
    const [x, y, z] = [Math.min(-1, Math.max(-most, p.x)), Math.max(LOW, p.y), Math.min(most, Math.max(1, p.z))];
    t.set(t.x + x - p.x, t.y + y - p.y, t.z + z - p.z);
    p.set(x, y, z);
  });
  useEffect(() => {
    const hold = () => { heldRef.current = true; };
    controls?.addEventListener("start", hold);
    return () => { controls?.removeEventListener("start", hold); };
  }, [controls]);
  useEffect(() => { heldRef.current = false; }, [cue]);
  useEffect(() => {
    if (controls === null) return;
    const seen = seenRef.current;
    seenRef.current = { half, cue, width, height };
    if (heldRef.current) return;
    const [x, y, z] = stageView(half, width / Math.max(1, height));
    const to = [[x + at.x, y, z + at.z], [LOOK_AT[0] + at.x, LOOK_AT[1], LOOK_AT[2] + at.z]] as const;
    const p = camera.position;
    const t = controls.target;
    if (seen !== null && seen.half !== half && seen.cue === cue) {
      stepRef.current = { t: 0, from: [[p.x, p.y, p.z], [t.x, t.y, t.z]], to };
      return;
    }
    stepRef.current = null;
    t.set(...to[1]);
    p.set(...to[0]);
    camera.lookAt(t);
  }, [half, at, width, height, camera, controls, cue]);
  return null;
}

const waiting = (key: string) => { const a = theQuickFloor.answer(key); return a === undefined || a === "asked"; };

/**
 * One clock for the whole floor. It holds at the top of a figure until every pair in it has been worked out. A square that
 * came in late starts at the top of a figure too, once it's standing and its own four pairs are ready.
 */
function Caller({ nightRef, party, four, onHere, onDancing, onJoined, onCall, onSaying }: { nightRef: { current: Night }; party: Party; four: readonly (readonly Dance[])[]; onHere: () => void; onDancing: () => void; onJoined: () => void; onCall: (call: Call) => void; onSaying: (saying: string) => void }) {
  useFrame((_, frame) => {
    const night = nightRef.current;
    const delta = Math.min(frame, 0.1);
    if (night.arriving !== null) {
      const { long, lapse } = party.change?.moves ?? { long: 0, lapse: 0 };
      // Talk goes faster too, but not so fast it's a blur.
      night.clock += delta * (lapse > 0 ? Math.min(2.5, eveningAt(night.arriving, long, lapse).rate) : 1);
      night.arriving += delta;
      if (night.arriving >= lapse) { night.arriving = null; onHere(); }
      return;
    }
    night.clock += delta;
    if (night.since === null || party.up === undefined) return;
    night.since += delta;
    const { squares, settled } = party.up;
    // Nothing but a Star Thru has to be worked out ahead.
    const held = (turn: 0 | 1, call: Call) => call === "star-thru" && four.some((ds, q) => (q < squares || night.joined.has(q)) && ds.some((d, k) => turnOf(k) === turn && waiting(d.key)));
    if (night.ease > 0) {
      if (night.since < settled + BREATH || (night.ease === 1 && held(0, night.next))) return;
      night.ease = Math.max(0, night.ease - delta / CALM);
      if (night.ease === 0) { night.call = night.next; onCall(night.call); onDancing(); }
      return;
    }
    const next = night.beat + (delta * DEFAULT_BPM) / 60;
    const { round, home } = LENGTHS[night.call];
    const top = Math.ceil(night.beat / home) * home;
    let past = 0;
    if (next >= top) {
      const again = top % round === 0;
      // A new call waits for the heads and the sides to have had theirs, but not for a whole run each.
      const change = night.call !== night.next && (again || night.call === "run");
      if (held(again || change ? 0 : 1, change ? night.next : night.call)) { night.beat = top; return; }
      if (change) { night.call = night.next; past = top; onCall(night.call); }
      for (const late of party.late) for (const q of late.squares) {
        if (night.joined.has(q) || readyFor(party, q, night.clock) < CALM || four[q]?.some((d) => waiting(d.key)) !== false) continue;
        night.joined.add(q);
        onJoined();
      }
    }
    night.beat = (next - past) % round;
    onSaying(sayingOf(night.call, night.beat));
  });
  return null;
}

type Stage = "arriving" | "chatting" | "squaring" | "dancing";

export function SquaresScene() {
  const [party, setParty] = useState(() => newParty(1, FIRST_SAMPLE, AISLE.start));
  const [stage, setStage] = useState<Stage>("arriving");
  const [settings, setSettings] = useState(false);
  const [dial, setDial] = useState<number>(AISLE.start);
  const [cue, setCue] = useState(0);
  const [dancingLate, setDancingLate] = useState(0);
  /** What they're dancing, and what's called next. */
  const [call, setCall] = useState<Call>("star-thru");
  const [next, setNext] = useState<Call>("star-thru");
  const [saying, setSaying] = useState("");
  const nightRef = useRef<Night>(startOf());
  const count = party.sets.length;
  const calling = stage === "squaring" || stage === "dancing";
  const four = useMemo(() => party.sets.map(dances), [party.sets]);

  /** Off the floor and chatting, with this many squares and this much room between them; anyone who has to move does. */
  const gather = (n: number, aisle: number) => {
    const next = gathered(party, nightRef.current, n, aisle);
    nightRef.current = { ...startOf(), clock: nightRef.current.clock, next: nightRef.current.next, arriving: next.change === undefined ? null : 0 };
    setParty(next);
    setStage(next.change === undefined ? "chatting" : "arriving");
    setDancingLate(0);
  };
  const arrive = (n: number, first: number) => {
    nightRef.current = { ...startOf(), next: nightRef.current.next };
    setParty(newParty(n, first, dial));
    setStage("arriving");
    setDancingLate(0);
  };
  const setNumber = (n: number) => {
    if (n === count) return;
    if (calling) setParty(joined(party, nightRef.current, n));
    else gather(n, party.aisle);
  };
  const squareUp = () => {
    nightRef.current.since = 0;
    setParty(squared(party));
    setStage("squaring");
  };
  const skip = () => {
    const next = party.up === undefined ? squared(party) : party;
    nightRef.current.since = (next.up?.settled ?? 0) + BREATH;
    setParty(next);
    setStage("squaring");
  };
  // The dial's number follows the thumb; people move over once it rests. It's for when they're chatting.
  const respace = useEffectEvent(() => { if (stage === "chatting" && dial !== party.aisle) gather(count, dial); });
  useEffect(() => {
    const id = setTimeout(() => { respace(); }, 250);
    return () => { clearTimeout(id); };
  }, [dial]);
  useEffect(() => {
    // The heads dance first, so theirs are worked out first.
    for (const turn of [0, 1]) for (const ds of four) ds.forEach((d, k) => { if (turnOf(k) === turn) theQuickFloor.ask(d.pair); });
  }, [four]);
  const left = useSyncExternalStore(theQuickFloor.subscribe, () => four.flat().filter((d) => waiting(d.key)).length);

  // The middle of the squares, from the corner of the hall, which is where the hall is drawn from.
  const { half, middle } = useMemo(() => ({ half: halfFloor(party.floor), middle: { x: -party.corner.x, z: -party.corner.z } }), [party.floor, party.corner]);
  const reach = Math.ceil(Math.hypot(half.x, half.z) + EDGE + 3);
  const onTheWay = party.late.reduce((n, l) => n + l.squares.length, 0) - dancingLate;
  const why = party.change?.why;
  const doing = stage === "arriving" ? (why === "fewer" ? "Some are heading home" : why === "over" ? "Taking a break" : "People are arriving")
    : stage === "chatting" ? `${String(count * 8)} dancers and ${String(party.watchers.length)} watching`
    : `${stage === "squaring" ? `Squaring up for ${nameOf(next)}` : `${saying === "" ? nameOf(call) : saying}${next === call ? "" : `, then ${nameOf(next)}`}`}${onTheWay > 0 ? `, and ${onTheWay === 1 ? "a square" : `${String(onTheWay)} squares`} joining` : ""}`;

  return (
    <div style={{ position: "fixed", inset: 0, height: "100dvh", display: "flex", flexDirection: "column", fontFamily: "system-ui, sans-serif", background: "#e8e8e4" }}>
      <div style={{ flex: "1 1 0", minHeight: 0 }}>
        <Canvas shadows camera={{ position: [-7, 20, 30], fov: FOV }}>
          <OrbitControls makeDefault enableRotate={false} minDistance={1.5} maxDistance={FLOOR} />
          <ambientLight intensity={0.75} />
          <Sun at={middle} reach={reach} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-FLOOR / 2, -0.01, FLOOR / 2]} receiveShadow>
            <planeGeometry args={[FLOOR, FLOOR, 30, 30]} />
            <meshStandardMaterial color="#e8e8e4" />
          </mesh>
          <gridHelper args={[FLOOR, 80, "#d6d6d0", "#d6d6d0"]} position={[-FLOOR / 2, 0, FLOOR / 2]} />
          <Walls />
          <CameraCrew half={half} at={middle} cue={cue} />
          <Caller nightRef={nightRef} party={party} four={four} onHere={() => { setStage("chatting"); }} onDancing={() => { setStage("dancing"); }} onJoined={() => { setDancingLate((n) => n + 1); }} onCall={setCall} onSaying={setSaying} />
          {party.sets.map((set, i) => <Square key={`${String(party.first)}-${String(i)}`} set={set} square={i} party={party} nightRef={nightRef} />)}
          {party.watchers.map((shape, i) => <Person key={`${String(party.first)}-w${String(i)}`} shape={shape} color={WATCHERS_WEAR[i % WATCHERS_WEAR.length]} at={() => bodyAt(party, nightRef.current, { watcher: i })} />)}
          {stage === "arriving" && party.change?.leaving.map(({ shape, who }, k) => {
            const n = "dancer" in who ? who.dancer : 1000 + who.watcher;
            return <Person key={`${String(party.first)}-l${String(n)}`} shape={shape} color={"dancer" in who ? COLORS[n % COLORS.length] : WATCHERS_WEAR[who.watcher % WATCHERS_WEAR.length]} at={() => leaverAt(party, nightRef.current, 8 * count + party.watchers.length + k, n)} />;
          })}
        </Canvas>
      </div>
      <div className="r2p">
        <p role="status" style={{ margin: 0 }}>
          {doing}
          {left > 0 ? `. Working out ${String(left)} of ${String(count * 4)} pairs…` : ". Every pair is ready."}
        </p>
        {settings && (
          <div role="group" aria-label="Settings" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, opacity: calling ? 0.5 : 1 }}>
              <span>Between squares</span>
              <input type="range" disabled={calling || stage === "arriving"} min={AISLE.min} max={AISLE.max} step={0.1} value={dial} aria-valuetext={`${dial.toFixed(1)} meters`} style={{ flex: 1, minWidth: 0, minHeight: 44 }} onChange={(e) => { setDial(Number(e.target.value)); }} />
              <span style={{ fontVariantNumeric: "tabular-nums" }}>{dial.toFixed(1)} m</span>
            </label>
            <button style={{ minHeight: 44 }} onClick={() => { setCue((k) => k + 1); }}>View from the stage</button>
          </div>
        )}
        {calling && (
          <div role="group" aria-label="Call" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {CALLS.map((c) => <button key={c.call} aria-pressed={next === c.call} style={{ flex: c.name.length, minHeight: 44, ...(next === c.call ? { background: "#1c2530", color: "#fff" } : {}) }} onClick={() => { nightRef.current.next = c.call; setNext(c.call); }}>{c.name}</button>)}
          </div>
        )}
        <div role="group" aria-label="Squares" style={{ display: "flex", gap: 6 }}>
          {SIZES.map((n) => <button key={n} aria-label={`${String(n)} ${n === 1 ? "square" : "squares"}`} aria-pressed={count === n} disabled={calling && n < count} style={{ flex: 1, ...(count === n ? { background: "#1c2530", color: "#fff" } : {}) }} onClick={() => { setNumber(n); }}>{n}</button>)}
          <button aria-expanded={settings} style={{ flex: 1.7 }} onClick={() => { setSettings((on) => !on); }}>Settings</button>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {stage === "arriving"
            ? <button style={{ flex: 2, minHeight: 50 }} onClick={() => { nightRef.current.arriving = null; setStage("chatting"); }}>Skip to chatting</button>
            : stage === "chatting"
            ? <button style={{ flex: 2, minHeight: 50 }} onClick={squareUp}>Square up</button>
            : <button style={{ flex: 2, minHeight: 50 }} onClick={() => { gather(count, dial); }}>Back to chatting</button>}
          {(stage === "chatting" || stage === "squaring") && <button style={{ flex: 1, minHeight: 50 }} onClick={skip}>Skip</button>}
          <button style={{ flex: 1, minHeight: 50 }} onClick={() => { arrive(count, party.first + 20); }}>New dancers</button>
        </div>
      </div>
    </div>
  );
}
