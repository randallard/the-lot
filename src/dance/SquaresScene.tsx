/**
 * 🧪 `#squares` (2026-12-28): made-up dancers arrive, chat round the edge of the floor, square up when they're told to, and then
 * dance whatever's called. square-one keeps where all eight are after each call, so the page only offers what can be called from
 * there, and any call can follow any other (`called.ts`). A Star Thru's arms are worked out ahead, and it waits for them if it
 * has to; nothing else needs that. Who's there, and what a new number of squares does to them, is `party.ts`.
 */
import { createRef, Suspense, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type * as THREE from "three";
import { dance, fasr, isAllemande, isGrand, isHome, SQUARED_SET, type Danced, type SquareCall, type SquareCallId, type SquareSet as Placements, type Gone } from "square-one";
import { Object3D } from "three";
import { eveningAt } from "./arrival";
import { FOV, look, LOOK_AT, stageView } from "./floor-camera";
import { DOOR } from "./floor-plan";
import { changing, gathered, hurried, joined, newParty, readyFor, squared, whereIs, type Clock, type Party, type Who } from "./party";
import { hugAt, hugDials, shakeAt, shakeDials } from "./greeting";
import { chat, fade, fidget, idleDials, STILL, stride, wave, type Idle } from "./idle";
import { applyBaked, bakedGrow } from "./baked-tracks";
import type { CharacterBodyShape } from "../services/body-shapes";
import { Dancer } from "./Dancer";
import { wear } from "./wear";
import { applyToRigs } from "./pose-dials";
import { theQuickFloor } from "./quick-floor";
import { beatsOf, called, callName, saying, STAR } from "./called";
import { armsAt, armsIn, bakeOf, LET_GO, lowered, pairIn, starsOf } from "./dancing";
import { standingHands } from "./joined";
import { quartersTo, starOn, waitsFor } from "./star-on";
import { wayOf } from "./in-star";
import { arriving, asPicked, asTheyCame, fromHere, isSameStar, NO_TURN, settled as starSettled, starGone, starsLeft, startsAt as starFor, turnsOn } from "./star-turns";
import type { SquareSet } from "./square-set";
import { EDGE, halfFloor } from "./squaring-up";
import { DEFAULT_BPM } from "./useDancePerformance";
import { TEMPO } from "../music/beat-clock";
import { danceChain, savedChains, storeChains, withDanced, type Chain } from "../chains/saved-chains";
import { ChainsSheet } from "../chains/ChainsSheet";
import type { Vec } from "./whole-move";
import { finishing, formationName, inWords } from "./fasr-words";
import { Hints } from "./Hints";
import { sinceHome } from "./towards";
import { useFound } from "./use-found";
import { findAway, findHome, findLesson, findTargets } from "./ways";
import { castOf, wornIn } from "../dancers/cast";
import { DancersPage } from "../dancers/DancersPage";
import { keepDancers, keptDancers } from "../dancers/kept-dancers";
import type { Mine } from "../dancers/recipe";
import { SetTable } from "./SetTable";
import { ToolsSheet } from "./ToolsSheet";
import { keyName } from "../music/song";
import { Guide, type Place, type Say } from "../guide/Guide";
import { BEATING, howWas, nextRound, STARS } from "../guide/beat";
import { Aloud } from "../guide/Aloud";
import { ENOUGH_CALLS, forTheirs, LOOKS, lookOver, marked, verdict } from "../guide/look";
import { AskRyan } from "../guide/AskRyan";
import { Hearing } from "../guide/Hearing";
import { LookBack } from "../guide/LookBack";
import { MISSES, missedSince } from "../guide/misses";
import { asHeSaid, CHAPTERS, FIRST, HOMES, homewardFor, inMove, isLike, isSetUp, lessonWith, MOVES, PLUCKERS, whatsNext } from "../guide/moves";
import { answered, nextLook, reads, roundOf, SPOTTED, SPOTTING, WORDS_FOR } from "../guide/picture";
import { gotHome, HELLO, inPlucker, isNew, keepReached, knowsHim, metHim, nudge, onlyStep, PLUCKER, reached, startLearning, whyWrong, type Lesson, type Part } from "../guide/plucker";
import { SetWords } from "../guide/SetWords";
import { SetExplained } from "./SetExplained";
import { useMedia } from "./use-media";
import { CallingPanel, Mic } from "../voice/CallingPanel";
import { CallsList } from "../voice/CallsList";
import { CallStrip } from "../voice/CallStrip";
import { everything } from "../voice/calling-session";
import { tallySays } from "../voice/calling-words";
import { momentOf } from "../timing/call-moment";
import { TimingPractice } from "../timing/TimingScene";
import { drowns, round, STRAYS, timeOf, type CallTime } from "../chains/call-times";
import { leadOf, onTheBeat, tappedOnTheBeat, timeFor, type Floor, type Lead } from "../voice/lead";
import { lastSaid } from "../voice/syllables";
import { callOn, LAG_MS } from "../voice/when-to-call";
import { troubleSays } from "../voice/calling-words";
import { TeachPanel } from "../voice/TeachPanel";
import { useCalling } from "../voice/use-calling";
import { forget, inUse, keep, loadVoices, saveVoices, type Voice, type Voices } from "../voice/voice-profile";
import { MusicSheet, Notes } from "./MusicSheet";
import { Warm } from "./Warm";
import { startsAt, stepOn } from "./floor-music";
import { between, fallsBack, neededFor, waitedOn } from "./fall-back";
import { rollingInto, rollsOn } from "./rolling";
import { drawnFrom, drawnNow, goesOn, lengthsIn, OUT, sayingAfter } from "./get-in";
import { CallButtons } from "./CallButtons";
import { allowed, dayOf, inClass, knows, loadLessons, moveName, saveLessons, type Lessons, type Taught } from "../lessons/classes";
import { LessonsSheet } from "../lessons/LessonsSheet";
import { hasAny, knownTo, levelOf, whyNot } from "../levels/levels";
import { isPart, offersFrom, remember, turnOf } from "./offers";
import { useBand } from "./use-band";
import { CLASS_LIST } from "../learn/class-list";
import { MovesSheet } from "../learn/MovesSheet";
import { LearnScene } from "../learn/when-asked";
import { cover, howManyCovered, loadCard, nextToCover, saveCard, type Side } from "../townage-dance/card";
import { KeyFinder } from "../key/KeyFinder";
import "./review2-phone.css";
import "./squares.css";

const SIZES = [1, 2, 3, 4, 5] as const;
/** Past `#live`'s made-up dancers. */
const FIRST_SAMPLE = 9000;
/** Room between two squares, back to back (m): Ryan's number to start with, and the least and most the dial goes to. */
const AISLE = { start: 3.8, min: 0.8, max: 6 } as const;
/** Who a call is to, as the buttons say it. */
const WHO = { all: "Everyone", couples: "Couples", heads: "Heads", sides: "Sides", centers: "Centers", outsides: "Outsides", boys: "Boys", girls: "Girls" } as const;
type Whose = keyof typeof WHO;
/** What there is to call from here, as the buttons have it. */
const offers = (at: Placements): readonly Danced[] => {
  // Square Thrus first: the three of them fill a row on a phone. A U-Turn Back fits nearly everywhere, so it's last.
  const square = (d: Danced) => (d.call.call === "square-thru" ? 0 : d.call.call === "u-turn-back" ? 2 : 1);
  return [...offersFrom(at)].sort((a, b) => square(a) - square(b));
};
/** Where they'll be once everything in the line's been danced. */
const after = (stand: Placements, line: readonly Danced[]): Placements => line.at(-1)?.after ?? stand;
/** How much the dancers still have to do. */
function floorNow({ rest, stand, call, beat, line, bpm, in: now = null, apart = 0, turned = 0, turning = 0 }: Night, voice: Voice | null): Floor {
  const all = lengthsIn(stand, now, call === null ? line : [call, ...line]);
  const left = all.reduce((a, b) => a + b, call === null ? between(stand, apart, line) + starsLeft({ turned, turning }, stand, line[0]?.call) + 2 * quartersTo(stand, waitsFor(line[0]) ?? stand) : between(call.after, neededFor(stand, call), line) - beat);
  const idle = call === null && line.length === 0;
  return { left: Math.max(0, left), waiting: line.length, idle, home: idle && isHome(stand), beat: 60 / bpm, ...(idle ? { stood: rest } : {}), ...(call === null ? {} : { cue: (all[0] ?? 0) - callOn(all[0] ?? 0, voice, 60 / bpm) }) };
}
/** The sound of a call and the phone's writing of it are about the same one if they put its start this close (beats). */
const AGREED = 1.25;
/** How long everyone takes to stand still for a call (s). */
const CALM = 0.3;
/** Skipping to the end: how long a step is (s), and the most of them in a frame. */
const [SKIP_STEP, SKIPS] = [0.1, 400];
/** The watchers' colours, none of them a dancer's. */
const WATCHERS_WEAR = ["#d4a5c9", "#e6c84f", "#7fc4d9", "#9ccb6b", "#e08fa0", "#b79ae0", "#f0a868", "#6fb7a4"] as const;

/** The clock, and the calls still to come. */
interface Night extends Clock { line: readonly Danced[]; /** Straight to the end of everything that's been called. */ skip?: boolean; /** The call before, once it's been danced. */ last: Danced | null; /** How fast they dance (beats a minute), and the band's beat a frame ago, if it's playing. */ bpm: number; heard: number | null; /** The calls danced since everyone was last home, and which of them were given right on the beat. */ chain: readonly SquareCall[]; onBeat: readonly number[]; /** Every call that was. */ starred: ReadonlySet<Danced>; /** When each call in the line was given, with what was said in the band's beats, and the same for the chain, with it in beats before they stepped off. */ given: ReadonlyMap<Danced, CallTime>; timing: readonly (CallTime | null)[]; /** Beats since anybody danced. */ rest: number; /** How many quarters a thar's star has gone round since, not counting whole turns. */ on: number }
/** How long heads or sides who could be home wait in the middle for another call, before they back out (beats). */
const PATIENCE = 4;
type NightRef = { readonly current: Night };
const startOf = (): Night => ({ clock: 0, arriving: 0, since: null, stand: SQUARED_SET, call: null, beat: 0, line: [], last: null, bpm: DEFAULT_BPM, heard: null, chain: [], onBeat: [], starred: new Set(), given: new Map(), timing: [], rest: 0, on: 0, in: null, out: false, apart: 0, ease: 1, joined: new Set() });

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
  // Called away in the middle of it, they let go from where their hands had got to.
  const { cut } = party.up;
  const held = hello === undefined || cut === undefined || since < cut ? 1 : Math.max(0, 1 - (since - cut) / LET_GO);
  const into = hello === undefined ? 0 : (held < 1 && cut !== undefined ? cut : since) - hello.from;
  const out = hello === undefined ? 0 : held * (hello.kind === "shake" ? shakeAt : hugAt)(into);
  const talking = words === undefined ? 0 : Math.min(1, (since - words.from) / 0.4, (words.from + words.lasts - since) / 0.4);
  const idle = talking > 0 ? blend(own, chat(night.clock * 1.4, n), talking) : fade(own, 1 - out);
  const hand = hello === undefined || held <= 0 ? {} : hello.kind === "shake"
    ? shakeDials(hello.a === n ? hello.pose.a : hello.pose.b, into, 0)
    : hugDials(hello.a === n ? hello.pose.a : hello.pose.b, into, 0);
  const set = party.sets[Math.floor(n / 8)];
  return { ...p, idle, hand: held < 1 && set !== undefined ? lowered(set, n % 8, hand, held) : hand, dancing: false };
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

function Square({ set, square, party, nightRef }: { set: SquareSet; square: number; party: Party; nightRef: NightRef }) {
  const rigs = useMemo(() => set.shapes.map(() => createRef<THREE.Group>()), [set]);
  /** The hands they were waiting with, if they've been sent off from a wave, and how much they've still got them up. */
  const heldRef = useRef<{ at: Placements; left: number } | null>(null);
  useFrame((_, frame) => {
    const night = nightRef.current;
    const bodies = set.shapes.map((_, i) => bodyAt(party, night, { dancer: 8 * square + i }));
    const { from: stood, danced } = drawnNow(night);
    const plan = bodies[0]?.dancing === true && danced !== null ? called(set, stood, danced) : undefined;
    const waits = bodies[0]?.dancing === true && danced === null;
    if (bodies[0]?.dancing === true) heldRef.current = { at: waits ? stood : (danced?.after ?? stood), left: waits ? 1 : 0 };
    else if (heldRef.current !== null) { heldRef.current.left -= Math.min(frame, 0.1) / LET_GO; if (heldRef.current.left <= 0) heldRef.current = null; }
    const held = heldRef.current !== null && heldRef.current.left > 0 ? { hands: standingHands(set, heldRef.current.at), u: heldRef.current.left } : undefined;
    // Hanging arms at their own length first, whatever a call left them at.
    for (const c of [0, 2, 4, 6]) {
      const [a, b] = [rigs[c]?.current, rigs[c + 1]?.current];
      const own = pairIn(set, c, c + 1);
      if (a && b) applyBaked([a, b], own.pair, own.rest);
    }
    rigs.forEach(({ current }, i) => {
      const shape = set.shapes[i];
      const body = bodies[i];
      if (current !== null && shape !== undefined) put(current, shape, body && plan ? { ...body, ...armsIn(plan, i, night.beat) } : body && held ? { ...body, hand: { ...body.hand, ...lowered(set, i, held.hands[i] ?? {}, held.u) } } : body, plan?.grow(i, night.beat) ?? 0);
    });
    for (const { pair, from } of plan?.stars ?? []) {
      const [a, b] = [rigs[pair[0]]?.current, rigs[pair[1]]?.current];
      const dance = pairIn(set, ...pair);
      const pose = armsAt(dance, bakeOf(dance.key), (night.beat - from) / STAR);
      if (a && b) { applyBaked([a, b], dance.pair, pose); [a, b].forEach((rig, d) => { const shape = dance.pair[d]; if (shape) wear(rig, shape, bakedGrow(pose, d)); }); }
    }
  });
  return set.shapes.map((shape, i) => {
    const rig = rigs[i];
    return rig === undefined ? null : <Dancer key={i} rig={rig} shape={shape} color={wornIn(party.cast, square)[i]} eyes own={party.cast[8 * square + i] !== undefined} />;
  });
}
function put(g: THREE.Group, shape: CharacterBodyShape, body: ReturnType<typeof bodyAt>, grow = 0) {
  g.visible = body !== undefined;
  if (body === undefined) return;
  g.position.set(body.x, 0, body.z);
  g.rotation.y = body.yaw + body.idle.sway;
  wear(g, shape, grow);
  applyToRigs([g], [shape], { ...idleDials(body.idle, 0), ...body.hand });
}

/** Someone by themselves: a watcher, or anyone on their way out. */
function Person({ shape, color, own = false, at }: { shape: CharacterBodyShape; color: string | undefined; own?: boolean; at: () => ReturnType<typeof bodyAt> }) {
  const rig = useRef<THREE.Group>(null);
  useFrame(() => { if (rig.current !== null) put(rig.current, shape, at()); });
  return <Dancer rig={rig} shape={shape} color={color} eyes own={own} />;
}
/** On their way out, by where they come in a change's list of bodies. */
function leaverAt(party: Party, night: Night, body: number, who: number): ReturnType<typeof bodyAt> {
  if (party.change === undefined || night.arriving === null) return undefined;
  const here = changing(party.change, body, night.arriving);
  return here && { ...here.p, idle: blend(chat(night.clock, who), fade(stride(here.gone, here.speed), 1 / Math.sqrt(here.rate)), Math.min(1, here.speed / 0.6)), hand: {}, dancing: false };
}

/** The hall by day and by night: the back wall is the colour of the sky, and the floor stays light enough for shadows to show. */
const HALL = {
  light: { sky: "#e8e8e4", side: "#deded9", floor: "#e8e8e4", lines: "#d6d6d0", frame: "#c4c2ba", door: "#8c8a82" },
  dark: { sky: "#2a3038", side: "#313842", floor: "#59626e", lines: "#4d5560", frame: "#58606b", door: "#12161b" },
} as const;
type Hall = (typeof HALL)[keyof typeof HALL];
/** The wall people gather along, and the back wall, the colour of the sky, with the door they come in by. They're behind it until they step through. The two walls meet at 0. */
function Walls({ hall }: { hall: Hall }) {
  return (
    <>
      <mesh position={[0, 30, FLOOR / 2]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[FLOOR, 60]} /><meshBasicMaterial toneMapped={false} color={hall.side} /></mesh>
      <mesh position={[-FLOOR / 2, 30, -0.02]}><planeGeometry args={[FLOOR, 60]} /><meshBasicMaterial toneMapped={false} color={hall.sky} /></mesh>
      <mesh position={[-DOOR.along, DOOR.high / 2 + 0.08, -0.01]}><planeGeometry args={[DOOR.wide + 0.3, DOOR.high + 0.16]} /><meshBasicMaterial toneMapped={false} color={hall.frame} /></mesh>
      <mesh position={[-DOOR.along, DOOR.high / 2, 0]}><planeGeometry args={[DOOR.wide, DOOR.high]} /><meshBasicMaterial toneMapped={false} color={hall.door} /></mesh>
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
  const controls = useThree((s) => s.controls) as unknown as Hands | null /* cast: the controls are `OrbitControls`, and fiber types them as events only (ADR-0071) */;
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
    const hands = now.controls as unknown as Hands | null /* cast: the controls are `OrbitControls`, and fiber types them as events only (ADR-0071) */;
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
 * One clock for the whole floor. It dances the calls in the line, one straight after another, and waits where they are when
 * there's nothing to dance, or when a Star Thru's still being worked out. A square that came in late starts once it's standing
 * and everybody else is home.
 */
function Caller({ nightRef, party, music, onHere, onDancing, onJoined, onLine, onChain }: { nightRef: { current: Night }; party: Party; /** The band's beat, or null if there's none playing. */ music: () => number | null; onHere: () => void; onDancing: () => void; onJoined: () => void; onLine: () => void; /** Everybody's home again, by these calls. */ onChain: (chain: readonly SquareCall[], onBeat: readonly number[], timing: readonly (CallTime | null)[]) => void }) {
  /** Whether there's any more of what's been called to dance, up to backing out of the middle when that's home. */
  const more = ({ call, line, out, in: inside, stand }: Night): boolean => call !== null || line.length > 0 || out === true || ((inside === "heads" || inside === "sides") && isHome(stand));
  function step(delta: number, heard: number | null, skipping: boolean): void {
    const night = nightRef.current;
    const { by, past } = stepOn(heard, skipping ? null : night.heard, delta, night.bpm);
    night.heard = heard;
    if (night.arriving !== null) {
      const { long, lapse } = party.change?.moves ?? { long: 0, lapse: 0 };
      // Talk goes faster too, but not so fast it's a blur.
      night.clock += delta * (lapse > 0 ? Math.min(2.5, eveningAt(night.arriving, long, lapse).rate) : 1);
      night.arriving += delta;
      if (night.arriving >= lapse) { night.arriving = null; onHere(); }
      return;
    }
    // Nobody else in the hall is in a hurry.
    if (!skipping) night.clock += delta;
    if (night.since === null || party.up === undefined) return;
    night.since += delta;
    const { squares, settled, cut } = party.up;
    const ready = (d: Danced) => party.sets.every((set, q) => (q >= squares && !night.joined.has(q)) || starsOf(set, d).every(({ key }) => !waiting(key)));
    /** The next call, if there's one and they're ready for it. */
    const start = (beat: number) => {
      const [next, ...rest] = night.line;
      if (next === undefined || !ready(next)) return;
      // Somebody else's turn: those in the middle get out of the way first.
      if (night.in != null && !goesOn(night.in, next)) { Object.assign(night, { out: true, beat }); return; }
      // Lines come up, or fall back, before it.
      if ((night.apart ?? 0) !== neededFor(night.stand, next)) return;
      // A Star Promenade with somebody they haven't come to yet waits till they have.
      if ((waitsFor(next) ?? night.stand) !== night.stand) return;
      // A call danced again waits for a thar's star to get as far round as it did the last time.
      const star = { turned: night.turned ?? 0, turning: night.turning ?? 0 };
      if (starsLeft(star, night.stand, next.call) > 0.05) return;
      const { stand, turn } = starFor(night.stand, next.call, star);
      const given = night.given.get(next);
      if (given?.said !== undefined) { const { said, ...rest } = given; const off = heard === null ? null : Math.round(heard - beat); night.given = new Map(night.given).set(next, off === null ? rest : { ...rest, said: said.map((b) => round(b - off)) }); }
      Object.assign(night, { stand, call: next, line: rest, beat, rolling: rollingInto(night.rolling ?? null, next), ...turn });
      onLine();
    };
    if (night.ease > 0) {
      const [first] = night.line;
      // Hurrying home for a call, they're standing still by the time the last one's there.
      if (night.since < settled - (cut === undefined ? 0 : CALM) || (night.ease === 1 && (first === undefined || !ready(first)))) return;
      night.ease = Math.max(0, night.ease - delta / CALM);
      if (night.ease === 0) onDancing();
      return;
    }
    /** Everybody's home: that's a chain. */
    const homeAgain = () => { const { chain, onBeat, timing } = night; night.chain = []; night.onBeat = []; night.timing = []; night.given = new Map([...night.given].filter(([d]) => night.line.includes(d))); if (chain.length > 0) onChain(chain, onBeat, timing); };
    if (night.out === true) {
      night.beat += by;
      if (night.beat < OUT) return;
      const over = night.beat - OUT;
      Object.assign(night, { in: null, out: false, beat: 0, ...NO_TURN });
      if (isHome(night.stand)) homeAgain();
      join();
      const from = startsAt(heard, over, past);
      if (from !== null) start(from);
      onLine();
      return;
    }
    if (night.call !== null) {
      const { call } = night;
      const drawn = drawnFrom(night.stand, call, night.in ?? null);
      const beats = beatsOf(drawn.from, drawn.danced);
      night.beat += by;
      if (call.call.call === "and-roll") { if (night.beat >= beats) night.rolling = null; }
      else night.rolling = rollsOn(night.rolling ?? null, by, beats - night.beat, night.line[0]);
      if (night.beat < beats) return;
      const over = night.beat - beats;
      if (night.starred.has(call)) night.onBeat = [...night.onBeat, night.chain.length];
      night.timing = [...night.timing, night.given.get(call) ?? null];
      Object.assign(night, { stand: call.after, last: call, call: null, beat: 0, rest: 0, ...arriving(call.call, call.after), on: 0, apart: neededFor(night.stand, call), in: drawn.left, chain: [...night.chain, night.on > 0 && call.call.on === undefined ? { ...call.call, on: night.on as Gone /* cast: it counts by quarters, or halves of them, to less than 4 (ADR-0071) */ } : call.call] });
      if (isHome(call.after) && drawn.left === null) homeAgain();
      join();
      // Out of a Right and Left Grand, or one with no hands, they promenade home without being told.
      if ((call.call.call === "right-and-left-grand" || call.call.call === "weave-the-ring") && night.line.length === 0) {
        const promenade = dance(call.after, { call: "promenade", who: "all" });
        if (promenade !== null && isHome(promenade.after)) night.line = [promenade];
      }
      // A Star Thru ends between two beats, and so may the call they were in when the band struck up. Then it's the next one.
      const from = startsAt(heard, over, past);
      if (from !== null) start(from);
      onLine();
      return;
    }
    join();
    night.rest += by;
    night.rolling = rollsOn(night.rolling ?? null, by, 0, night.line[0]);
    const star = turnsOn({ turned: night.turned ?? 0, turning: night.turning ?? 0 }, by, night.stand, night.in ?? null);
    const inStar = night.in === "boys" || night.in === "girls" ? night.in : null;
    const goes = inStar !== null && night.last !== null && (night.line.length === 0 || waitsFor(night.line[0]) !== null) ? starGone(star, inStar) : null;
    // With a call coming they stay where it was picked from.
    const next = night.line.length === 0 && inStar === null ? starSettled(night.stand, star) : null;
    Object.assign(night, next === null ? star : { stand: next.stand, ...next.turn, on: (night.on + next.on) % 4 });
    if (goes !== null && night.last !== null) {
      // It's the same star, a quarter longer, and by the next one they could pick up.
      const last = starOn(night.last);
      remember([last]);
      Object.assign(night, { stand: last.after, last, chain: [...night.chain.slice(0, -1), last.call], ...goes });
    }
    if (next !== null || goes !== null) onLine();
    if (night.in != null && night.line.length === 0 && isHome(night.stand) && night.rest >= PATIENCE && (inStar === null || (night.turned ?? 0) * wayOf(inStar) >= 0)) { Object.assign(night, { out: true, beat: 0 }); return; }
    const [coming] = night.line;
    const { apart, over } = waitedOn(night.apart ?? 0, by, { coming: coming !== undefined && ready(coming) ? neededFor(night.stand, coming) : null, lines: night.in == null && fallsBack(night.stand), rest: night.rest });
    night.apart = apart;
    // They've just got to where it starts from.
    if (over !== null) { const from = startsAt(heard, over, past); if (from !== null) start(from); return; }
    if (past !== null) start(past);
    function join() {
      if (isHome(night.stand) && night.in == null) for (const late of party.late) for (const q of late.squares) {
        if (night.joined.has(q) || readyFor(party, q, night.clock) < CALM) continue;
        night.joined.add(q);
        onJoined();
      }
    }
  }
  useFrame((_, frame) => {
    const night = nightRef.current;
    if (night.skip === true) {
      // All of it, a step at a time, in this one frame. If a Star Thru's still being worked out, it goes on from there in the next.
      for (let n = 0; n < SKIPS && more(night); n++) step(SKIP_STEP, null, true);
      if (!more(night)) night.skip = false;
      return;
    }
    step(Math.min(frame, 0.1), music(), false);
  });
  return null;
}

type Stage = "arriving" | "chatting" | "squaring" | "dancing";

export function SquaresScene() {
  const hall = HALL[useMedia("(prefers-color-scheme: dark)") ? "dark" : "light"];
  const [made, setMade] = useState<readonly Mine[]>(keptDancers);
  const [party, setParty] = useState(() => newParty(1, FIRST_SAMPLE, AISLE.start, castOf(made)));
  const worn = wornIn(party.cast, 0);
  /** Somebody's been made, changed or sent home since these squares came in. */
  const [recast, setRecast] = useState(false);
  const [making, setMaking] = useState(false);
  const [stage, setStage] = useState<Stage>("arriving");
  const [settings, setSettings] = useState(false);
  const [dial, setDial] = useState<number>(AISLE.start);
  const [cue, setCue] = useState(0);
  const [dancingLate, setDancingLate] = useState(0);
  /** Where they stand, what they're dancing, and what's still to come: the night's own, copied here whenever it changes. */
  const [{ stand, call, line, last, chain, in: inside = null, starred }, setLine] = useState<Pick<Night, "stand" | "call" | "line" | "last" | "chain" | "in" | "starred">>(startOf);
  const [who, setWho] = useState<Whose>("heads");
  const nightRef = useRef<Night>(startOf());
  const count = party.sets.length;
  const calling = stage === "squaring" || stage === "dancing";
  const showLine = () => { const { stand, call, line, last, chain, in: inside = null, starred } = nightRef.current; setLine({ stand, call, line, last, chain, in: inside, starred }); };
  const all = call === null ? line : [call, ...line];
  /** The classes, and the only moves there are while one's being taught. */
  const [lessons, setLessons] = useState(loadLessons);
  const [lessonsKept, setLessonsKept] = useState(true);
  const [teachingSheet, setTeachingSheet] = useState(false);
  const changeLessons = (next: Lessons) => { setLessons(next); setLessonsKept(saveLessons(next)); };
  /** NPC Ryan leading somebody new in, a part of the page at a time, or null once they know their way about. */
  const [guide, setGuide] = useState<Lesson | null>(() => (isNew(loadLessons().classes.length > 0 || savedChains().length > 0 || loadVoices().all.length > 0) ? HELLO : null));
  const part = guide?.part ?? null;
  const lesson = guide === null ? inClass(lessons) : null;
  /** What the dancers know: a class what it's been taught, or a level. Everything, while he's leading. */
  const taught = useMemo(() => (guide === null ? knownTo(lessons) : null), [guide, lessons]);
  const guided = guide !== null;
  const bettering = part === "better";
  const learn = guide?.learn ?? FIRST;
  const move = part === "tell" || part === "way" || part === "own" || part === "next" || part === "mine" || part === "free" || part === "moved" ? MOVES[learn.move] ?? null : null;
  const offersNow = useMemo(() => { const may = allowed(taught); return (at: Placements) => (move !== null ? inMove(move, offers(at), isHome(at), isGrand(at)) : bettering ? forTheirs({ home: isHome(at), grand: isGrand(at) }, offers(at)) : guided ? inPlucker(at, offers(at)) : offers(at).filter(may)); }, [taught, guided, move, bettering]);
  /** In a move's lesson, and wherever they're calling by themselves, a voice can call anything that fits. The buttons stay the lesson's own. */
  const freely = move !== null || bettering || part === "alone" || part === "nudged" || part === "beat";
  /** Where they'll be when they've danced everything that's been called, and what fits there. */
  const then = after(stand, all);
  const fits = useMemo(() => offersNow(then), [offersNow, then]);
  /** Where that leaves the set, in words, and whether an Allemande Left's next. */
  const { facts, ready } = useMemo(() => {
    const now = fasr(then);
    return { facts: now === null ? [] : [formationName(now.formation), ...inWords(now)], ready: isAllemande(then) };
  }, [then]);
  const coming = all.at(-1) ?? last;
  const came = asTheyCame(then);
  /** How far it is from one, once that's been worked out. The way home is worked out along with it, so it's there when it's asked for. */
  const found = useFound(useMemo(() => (ready ? null : () => findAway(came, taught).then((calls) => { void findHome(came, taught); return calls; })), [ready, came, taught]));
  const hasAllemande = knows(taught, "allemande-left");
  // While they wait and only go round, the last count stays up until the next is ready, so it doesn't blink at every quarter.
  const [known, setKnown] = useState<{ readonly count: number | null } | null>(null);
  const waitingOn = call === null && line.length === 0;
  if (found !== undefined && waitingOn && (known === null || known.count !== found)) setKnown({ count: found });
  if (known !== null && !waitingOn) setKnown(null);
  const away = !hasAllemande ? null : ready ? 0 : found === undefined && waitingOn && known !== null ? known.count : found;
  const far = lesson === null ? "A long way to go" : "No Allemande Left yet";
  /** As much of it as they've been taught. */
  const finish = useMemo(() => {
    const all = finishing(then, coming, ready && hasAllemande ? 0 : null);
    const missing = all?.calls.findIndex((d) => !knows(taught, d.call.call)) ?? 0;
    return all === null || missing === 0 ? null : { say: all.say, calls: missing < 0 ? all.calls : all.calls.slice(0, missing) };
  }, [then, coming, ready, hasAllemande, taught]);
  /** The way to a Right and Left Grand, while it's asked for. The finish has a button of its own. */
  const [hinting, setHinting] = useState(false);
  const lost = hinting && calling && finish === null;
  const targets = useFound(useMemo(() => (lost ? () => findTargets(came, taught) : null), [lost, came, taught]));
  const danced = useMemo(() => (lost ? sinceHome([...(danceChain(SQUARED_SET, chain) ?? []), ...(call === null ? line : [call, ...line])]) : []), [lost, chain, call, line]);
  const whos = [...new Set(fits.map(({ call }) => call.who))];
  // The last people picked, if there's anything for them here.
  const to = whos.includes(who) ? who : whos.includes("all") ? "all" : whos[0];
  /** Each syllable said since the microphone opened, and the band's beat it landed on. */
  const syllablesRef = useRef<readonly { readonly at: number; readonly beat: number }[]>([]);
  const sounded = (at: number) => { const beat = band.beat(); if (beat !== null) syllablesRef.current = [...syllablesRef.current.slice(-60), { at, beat: beat - ((performance.now() - at) / 60000) * nightRef.current.bpm }]; };
  /** What the microphone heard while nobody was calling, lately, in the band's beats. */
  const strayRef = useRef<readonly number[]>([]);
  /** What was said for these calls, in the band's beats. It's gone once it's been asked for. */
  const saidFor = (calls: readonly Danced[]): Pick<CallTime, "said" | "drowned"> => {
    const words = calls.reduce((n, d) => n + momentOf(d.call).words, 0);
    const all = syllablesRef.current;
    const at = lastSaid(all.map((s) => s.at), performance.now() - (inUse(voices)?.lag ?? LAG_MS) / 2, ((words + 2) * 60000) / nightRef.current.bpm);
    syllablesRef.current = [];
    strayRef.current = [...strayRef.current, ...all.filter((s) => s.at < (at[0] ?? 0)).map((s) => s.beat)].slice(-STRAYS);
    const said = all.filter((s) => at.includes(s.at)).map((s) => s.beat);
    return drowns(strayRef.current) ? { drowned: true } : said.length === 0 ? {} : { said };
  };
  const add = (picked: readonly Danced[], onBeat: readonly Danced[] = [], timing: readonly (CallTime | null)[] = []) => { const { stand, call, line } = nightRef.current; const more = fromHere(after(stand, call === null ? line : [call, ...line]), picked, call === null && line.length === 0 ? nightRef.current.in : null); remember(more); if (timing.length > 0) { const given = new Map(nightRef.current.given); more.forEach((d, i) => { const t = timing[i] ?? null; if (t !== null) given.set(d, t); }); nightRef.current.given = given; } if (onBeat.length > 0) nightRef.current.starred = new Set([...nightRef.current.starred, ...more.filter((d) => onBeat.includes(asPicked(d)))]); nightRef.current.line = [...nightRef.current.line, ...more]; setParty(hurried(party, nightRef.current)); showLine(); };
  /** By a button, which is pressed when they'd start to say it, and can be right on the beat too. */
  const press = (more: readonly Danced[]) => {
    const [first] = more;
    if (first === undefined) return;
    const [floor, moment] = [floorNow(nightRef.current, null), momentOf(first.call)];
    add(more, tappedOnTheBeat(floor, moment) ? [first] : [], [timeOf("button", floor.home ? null : { ahead: floor.idle ? -(floor.stood ?? 0) : floor.left, waiting: floor.waiting + (floor.idle ? 0 : 1), least: moment.least, most: moment.most })]);
  };
  const spoken = (calls: readonly Danced[], onBeat: readonly Danced[], leads: readonly (Lead | null)[]) => {
    // Calling straight on past the move he asked for, they're taking them home already.
    const asked = part === "way" ? move?.ways[learn.way]?.call : undefined;
    const since = [...chain, ...all.map((d) => d.call), ...calls.map((d) => d.call)];
    if (asked !== undefined && since.slice(0, -1).some((c) => isLike(c, asked))) setGuide((g) => (g === null ? null : { ...g, part: "own", hint: false }));
    const said = saidFor(calls);
    // Said in one breath, only the first of them is known to be where the sound starts. That's a better clock than the phone's writing, as long as the two are nearly agreed.
    const [now, first, lead] = [band.beat(), said.said?.[0], leads[0] ?? null];
    const { bpm } = nightRef.current;
    const heard = now === null || first === undefined || lead === null || calls[0] === undefined ? null : leadOf(floorNow(nightRef.current, inUse(voices)), { calls: 0, beats: 0 }, ((now - first) * 60) / bpm, momentOf(calls[0].call));
    const better = heard !== null && lead !== null && Math.abs(heard.ahead - lead.ahead) <= AGREED ? heard : lead;
    const starred = better === lead ? onBeat : [...calls.slice(0, 1).filter(() => better !== null && onTheBeat(better)), ...onBeat.filter((d) => d !== calls[0])];
    add(calls, starred, leads.map((l, i) => { const t = timeOf("voice", i === 0 ? better : l); return t === null || i > 0 ? t : { ...t, ...said }; }));
  };
  /** Where they'll be has to be the same when the way's been found, or it's the way from somewhere else. */
  const [noWay, setNoWay] = useState<{ readonly from: Placements; readonly taught: Taught } | null>(null);
  const stuck = noWay !== null && (noWay.from === then || isSameStar(noWay.from, then)) && noWay.taught === taught;
  const homeFrom = (at: Placements, taught: Taught): void => { void findHome(at, taught).then((calls) => {
    const { stand, call, line } = nightRef.current;
    const now = after(stand, call === null ? line : [call, ...line]);
    // A thar's star has gone on round while it was being worked out, so it's from there.
    if (now !== at && isSameStar(at, now)) { homeFrom(now, taught); return; }
    if (calls.length === 0) { setNoWay({ from: at, taught }); return; }
    if (now === at) add(calls);
  }); };
  const takeHome = () => { homeFrom(then, taught); };
  /** Calling by voice, in place of the buttons. It hears the calls as said, and adds them to the same line. */
  const [voices, setVoices] = useState(loadVoices);
  const mine = inUse(voices);
  const changeVoices = (next: Voices) => { setVoices(next); saveVoices(next); };
  const [teaching, setTeaching] = useState(false);
  const [showCalls, setShowCalls] = useState(false);
  /** Every chain of calls that got everybody home is kept, and can be looked over or danced again. */
  const [chains, setChains] = useState(savedChains);
  const [kept, setKept] = useState(true);
  const [looking, setLooking] = useState<"list" | "last" | null>(null);
  const [toReview, setToReview] = useState(false);
  const changeChains = (next: readonly Chain[]) => { setChains(next); setKept(storeChains(next)); };
  const keepChain = (calls: readonly SquareCall[], onBeat: readonly number[], timing: readonly (CallTime | null)[]) => { changeChains(withDanced(chains, calls, nightRef.current.bpm, undefined, onBeat, timing)); setToReview(true); };
  const voice = useCalling({ offers: freely ? offers : offersNow, turn: turnOf, voice: mine, length: beatsOf, moment: momentOf, floor: () => floorNow(nightRef.current, mine), standing: () => { const { stand, call, line } = nightRef.current; return after(stand, call === null ? line : [call, ...line]); }, onCalls: spoken, onSyllable: sounded });
  const learning = calling && teaching;
  // The melody drops while something's being said.
  const band = useBand(voice.session.now !== null);
  const [choosing, setChoosing] = useState(false);
  const [finding, setFinding] = useState(false);
  const bpm = band.playing ? band.choice.bpm : DEFAULT_BPM;
  useEffect(() => { nightRef.current.bpm = bpm; });
  const said = everything(voice.session);
  const listening = calling && !teaching && voice.session.on;
  const { mic } = band;
  const miked = listening || learning;
  useEffect(() => {
    if (!miked) return;
    return () => { mic(false); };
  }, [miked, mic]);
  // Refused, or left while the phone was still asking, it never opened, so there's nothing to close.
  const { note } = voice.session;
  useEffect(() => { if (note?.kind === "trouble" || !calling) mic(false); }, [note, calling, mic]);
  const startTeaching = () => { mic(true); voice.stop(); setSettings(false); setTeaching(true); };
  const { stop: hush } = voice;
  useEffect(() => { if (!calling) hush(); }, [calling, hush]);
  const deaf = troubleSays(voice.session.note);
  const nameWho = (w: Whose) => (w === "outsides" && fits.some((d) => d.call.call === "circulate") ? "Ends" : WHO[w]);
  const beats = useMemo(() => (call === null ? 0 : lengthsIn(stand, inside, [call])[0] ?? 0), [stand, call, inside]);
  /** This call, and every one after it: they were chosen to follow it. */
  const takeBack = (from: Danced) => {
    const { line } = nightRef.current;
    const at = line.indexOf(from);
    // They may have started it since.
    if (at < 0) return;
    nightRef.current.line = line.slice(0, at);
    voice.back(line.slice(at).map(asPicked));
    showLine();
  };
  // While he's leading they do one at a time, and he says what's next once they're there.
  const still = all.length === 0;
  const theirs = part === "own" || part === "free" || bettering;
  /** The call that goes the shortest way home, which they're always offered: they may not know a way out of everything yet. */
  const seeking = theirs && !isHome(then);
  const leading = homewardFor(bettering ? 0 : learn.move);
  const ways = useFound(useMemo(() => (seeking ? () => findLesson(came, leading) : null), [seeking, came, leading]));
  // After an Allemande Left it's the Grand, though a Promenade would be home as soon.
  const grand = seeking && isGrand(then);
  const way = move?.ways[learn.way];
  const told = part === "own" && way !== undefined ? asHeSaid(way, [...chain, ...all.map((d) => d.call)]) : null;
  const homeward = grand ? null : (told === null ? undefined : fits.find((d) => isLike(d.call, told))) ?? ways?.[0] ?? null;
  const landed = part === "way" && still && way !== undefined && !isHome(stand) && chain.some((c) => isLike(c, way.call));
  const setUp = part === "way" && still && way !== undefined && !landed && isSetUp(way, chain) && (way.setup.length === 0 || !isHome(stand));
  /** By voice, they've called something that isn't what he set up. */
  const strayed = part === "way" && still && way !== undefined && !landed && !setUp;
  const steps = part === "led" ? (still ? onlyStep(chain.length, fits) : []) : part === "alone" || part === "nudged" || part === "beat" ? fits
    : setUp ? fits.filter(({ call }) => isLike(call, way.call)) : theirs ? [...fits, ...(homeward === null || fits.some((d) => saying(d.call) === saying(homeward.call)) ? [] : [homeward])] : [];
  const aloud = part === "aloud" || part === "byvoice";
  const wrong = (part === "alone" || part === "beat" || aloud || theirs) && still ? whyWrong(last) : null;
  const beating = guide?.beat ?? BEATING;
  /** The next call the long way round, which turns gold when it's time for it. */
  const round = part === "beat" && beating.gold ? nextRound([...chain, ...all.map((d) => d.call)]) : null;
  const [due, setDue] = useState(false);
  const watching = round !== null;
  const isTime = useEffectEvent((now: Floor) => round !== null && timeFor(now, momentOf(round)));
  useEffect(() => {
    if (!watching) return;
    let id = requestAnimationFrame(function look() {
      const now = floorNow(nightRef.current, null);
      // From home there's nobody to be ahead of.
      setDue(isTime(now) || (now.idle && now.waiting === 0));
      id = requestAnimationFrame(look);
    });
    return () => { cancelAnimationFrame(id); };
  }, [watching]);
  // Out loud, there's no button for it: it's on a card to read, or when they ask.
  useEffect(() => { if (!aloud) return; return () => { hush(); }; }, [aloud, hush]);
  // Nor is there anywhere to see what's heard, in a lesson that hasn't the microphone.
  const unheard = guided && !freely && !aloud;
  useEffect(() => { if (unheard) hush(); }, [unheard, hush]);
  const called = chain.length + all.length;
  const [remindedAt, setRemindedAt] = useState<number | null>(null);
  const saidNext = !aloud || (part === "byvoice" && remindedAt !== called) || (called > 0 && (isHome(then) || coming?.call.call === "right-and-left-grand")) ? null : nextRound([...chain, ...all.map((d) => d.call)]) ?? nudge(then, offers)?.call ?? null;
  /** Where in the log they said to keep trying. */
  const [triedAt, setTriedAt] = useState(0);
  const misses = aloud ? missedSince(said, triedAt) : [];
  const speakUp = () => { band.stop(); mic(true); voice.start(); };
  /** The dance he's looking back at, what of it he's talking about, and what he makes of one of theirs. */
  const judged = useMemo(() => (part === "looked" ? verdict(guide?.theirs ?? []) : null), [part, guide?.theirs]);
  const lookingAt = part === "back" || part === "rough" ? LOOKS.back : part === "again" || part === "yours" ? LOOKS.again : part === "looked" ? guide?.theirs ?? null : null;
  const lit = useMemo(() => judged?.at ?? (part === "rough" ? marked(lookOver(LOOKS.back)?.all ?? [], (x) => x.join === "rough") : part === "again" ? marked(lookOver(LOOKS.again)?.all ?? [], (x) => x.tone === "change") : []), [judged, part]);
  const spotting = guide?.spot ?? SPOTTING;
  const pictureRef = useRef<HTMLElement>(null);
  const [explaining, setExplaining] = useState(false);
  /** Asking NPC Ryan something, from his menu or the settings. */
  const [asking, setAsking] = useState(false);
  /** Choosing a move from his menu: which group of them, or one of those once they have. */
  const [picking, setPicking] = useState<"chapters" | number | null>(null);
  const [tools, setTools] = useState(false);
  /** The list of moves, and the lesson on one of them, which the floor waits for. `last` is the one they've come back from. */
  const [moves, setMoves] = useState<{ readonly last: SquareCallId | null } | null>(null);
  /** Which part they're going through the moves in, or whether they're calling them, and the one they picked from the list to be taught to call. */
  const [side, setSide] = useState<Side>("boy");
  const [listed, setListed] = useState<SquareCallId | null>(null);
  const [lessonOn, setLessonOn] = useState<{ readonly id: SquareCallId; readonly music: boolean } | null>(null);
  /** Practicing when to start a call, over the floor, which waits: the dance that's there first, and whether to go on with the music after. */
  const [practicing, setPracticing] = useState<{ readonly dance?: string; readonly music: boolean } | null>(null);
  const practice = (dance?: string) => { voice.stop(); setSettings(false); setPracticing({ music: band.playing, ...(dance === undefined ? {} : { dance }) }); band.stop(); };
  /** Whose sequence he's showing on the picture, and what follows it. */
  const [tracing, setTracing] = useState<"boys" | "girls" | null>(null);
  const spotRef = useRef<HTMLElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const turnTo = (next: Part) => { setGuide((g) => (g === null ? null : { ...g, part: next })); };
  const knowIt = () => { setTracing(null); metHim(); setGuide(null); };
  const tour = (next: Partial<Lesson>) => { setGuide((g) => (g === null ? null : { ...g, ...next })); };
  const at = part === "picture" ? "picture" : part === "tell" ? learn.move : part === "tune" ? "music" : part === "mic" ? "voice" : part === "back" ? "review" : null;
  // One from the list isn't where they've got to in his lessons.
  const keeps = listed === null;
  useEffect(() => { if (at !== null && keeps) keepReached(at); }, [at, keeps]);
  const peeking = part === "peek";
  useEffect(() => {
    if (!peeking) return;
    const id = setTimeout(() => { setGuide((g) => (g?.part === "peek" ? { ...g, part: knowsHim() ? "menu" : "hello" } : g)); }, 2300);
    return () => { clearTimeout(id); };
  }, [peeking]);
  const beatNow = useCallback(() => nightRef.current.beat, []);

  /** Off the floor and chatting, with this many squares and this much room between them; anyone who has to move does. */
  const gather = (n: number, aisle: number) => {
    if (recast) { arrive(n, party.first, aisle); return; }
    const next = gathered(party, nightRef.current, n, aisle);
    nightRef.current = { ...startOf(), clock: nightRef.current.clock, arriving: next.change === undefined ? null : 0 };
    showLine();
    setParty(next);
    setStage(next.change === undefined ? "chatting" : "arriving");
    setDancingLate(0);
    setTeaching(false);
  };
  const arrive = (n: number, first: number, aisle = dial) => {
    nightRef.current = startOf();
    showLine();
    setParty(newParty(n, first, aisle, castOf(made)));
    setRecast(false);
    setStage("arriving");
    setDancingLate(0);
    setTeaching(false);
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
  /** From hello to the first call, whoever's still on their way in. */
  const beginAt = (first: Partial<Lesson>) => { setTracing(null); startLearning(); nightRef.current.arriving = null; squareUp(); tour({ homes: 0, hint: false, helped: false, ...first }); };
  const begin = () => { beginAt({ part: "led" }); };
  /** Met again, from the settings. */
  const meetAgain = () => { setSettings(false); setHinting(false); gather(1, dial); setGuide(HELLO); };
  const skip = () => {
    const next = party.up === undefined ? squared(party) : party;
    nightRef.current.since = next.up?.settled ?? 0;
    setParty(next);
    setStage("squaring");
  };
  // The dial's number follows the thumb; people move over once it rests. It's for when they're chatting.
  const respace = useEffectEvent(() => { if (stage === "chatting" && dial !== party.aisle) gather(count, dial); });
  useEffect(() => {
    const id = setTimeout(() => { respace(); }, 250);
    return () => { clearTimeout(id); };
  }, [dial]);
  // Every Star Thru there's a chance of next, the ones that have been called first.
  const pairs = useMemo(() => {
    const coming = [...(call === null ? [] : [call]), ...line];
    const maybe = fits.filter((d) => d.call.call === "star-thru");
    return [...new Map([...coming, ...maybe].flatMap((d) => (d.call.call === "star-thru" ? party.sets.flatMap((set) => starsOf(set, d)) : [])).map((d) => [d.key, d])).values()];
  }, [party.sets, call, line, fits]);
  useEffect(() => { for (const d of pairs) theQuickFloor.ask(d.pair); }, [pairs]);
  const left = useSyncExternalStore(theQuickFloor.subscribe, () => pairs.filter((d) => waiting(d.key)).length);

  // The middle of the squares, from the corner of the hall, which is where the hall is drawn from.
  const { half, middle } = useMemo(() => ({ half: halfFloor(party.floor), middle: { x: -party.corner.x, z: -party.corner.z } }), [party.floor, party.corner]);
  const reach = Math.ceil(Math.hypot(half.x, half.z) + EDGE + 3);
  const onTheWay = party.late.reduce((n, l) => n + l.squares.length, 0) - dancingLate;
  const why = party.change?.why;
  const working = left > 0 ? `. Working out ${String(left)} of ${String(pairs.length)} Star Thrus…` : "";
  const idling = stage === "squaring" ? "Squaring up" : line.length > 0 ? "Getting ready" : isHome(stand) ? "Home, waiting for a call" : "Waiting for a call";
  const doing = stage === "arriving" ? (why === "fewer" ? "Some are heading home" : why === "over" ? "Taking a break" : "People are arriving")
    : stage === "chatting" ? `${String(count * 8)} dancers and ${String(party.watchers.length)} watching`
    : `${stage !== "squaring" && call !== null ? saying(call.call) : idling}${line.length > 0 ? `, then ${line.map((d) => saying(d.call)).join(", ")}` : ""}${onTheWay > 0 ? `, and ${onTheWay === 1 ? "a square" : `${String(onTheWay)} squares`} joining` : ""}`;

  const hints = !lost ? null : targets === undefined ? <p className="hints" role="status">Looking for the way…</p> : <Hints at={came} targets={targets} danced={danced} taught={taught} colors={worn} onCall={press} />;
  const know = { name: "I know my way around", go: knowIt };
  const help = part === "nudged" ? nudge(then, offers) : null;
  const bye = { name: "Show it all", go: knowIt };
  const bringHome = () => { tour({ helped: true, hint: false }); takeHome(); };
  const callOut = (calls: readonly SquareCall[]) => { const danced = danceChain(then, calls); if (danced !== null && danced.length > 0) add(danced); };
  const look = () => { setTracing(null); tour({ part: "spot", spot: { ...spotting, called: true, said: null } }); add(nextLook(then, spotting.asked, offers)); };
  const answer = (yes: boolean) => { tour({ spot: answered(spotting, then, yes) }); if (isAllemande(then)) callOut([{ call: "allemande-left", who: "all" }, { call: "right-and-left-grand", who: "all" }]); };
  const teach = (n: number) => { if (!isHome(then)) takeHome(); tour({ part: "tell", learn: { ...FIRST, move: n }, hint: false, helped: !still || !isHome(stand) }); };
  /** From the list of moves: the lesson it's in, at the way that calls it, wherever the evening's got to. He teaches with every call there is, whatever a class knows. */
  const callMove = (id: SquareCallId) => {
    const lesson = lessonWith(id);
    if (lesson === null) return;
    setSettings(false);
    setHinting(false);
    setTeaching(false);
    setTracing(null);
    setMoves(null);
    setListed(id);
    if (!calling) { nightRef.current.arriving = null; squareUp(); } else if (!isHome(then)) homeFrom(then, null);
    setGuide({ part: "tell", homes: 0, helped: !still || !isHome(stand), learn: { ...FIRST, ...lesson } });
  };
  const toList = () => { setTracing(null); setGuide(null); setMoves({ last: listed }); setListed(null); };
  /** They've called what he asked for and everybody's home, so it's one they've covered. */
  const tickCalled = (calls: readonly SquareCall[]) => {
    if (guide === null || !(part === "way" || part === "own" || ((part === "tell" || part === "next") && guide.helped !== true))) return;
    const now = move?.ways[learn.way];
    if (now !== undefined && calls.some((k) => isLike(k, now.call))) saveCard(cover(loadCard(), now.call.call, dayOf(new Date()), "called"));
  };
  const callWay = () => { turnTo("way"); if (way !== undefined) callOut(way.setup); };
  /** There's no way home, so it's back to where they started, and his way from there. */
  const squareAgain = () => {
    Object.assign(nightRef.current, { stand: SQUARED_SET, call: null, beat: 0, line: [], last: null, chain: [], onBeat: [], timing: [], given: new Map(), rest: 0, on: 0, in: null, out: false, apart: 0, rolling: null, ...NO_TURN });
    setNoWay(null);
    tour({ helped: false, hint: false, ...(part === "own" ? { part: "way" } : {}) });
    showLine();
  };
  const from = reached();
  /** The way they came in at, if it isn't the lesson's first: what he says there would be about the ones before it. */
  const joinedAt = listed === null || listed === move?.id ? null : lessonWith(listed)?.way ?? null;
  const nextListed = listed === null ? null : nextToCover(loadCard(), listed, "called");
  const onward = listed !== null ? [...(nextListed === null ? [] : [{ name: `On to ${moveName(nextListed)}`, go: () => { callMove(nextListed); } }]), { name: "Back to the moves", go: toList }] : learn.move + 1 < MOVES.length ? [{ name: `On to ${MOVES[learn.move + 1]?.name ?? "the next"}`, go: () => { teach(learn.move + 1); } }] : [];
  /** Where a way that went all the way home left them, which he couldn't say before they were there. */
  const endedAt = guide?.ended === true ? move?.ways[learn.way - 1]?.after ?? null : null;
  const picked = typeof picking === "number" ? CHAPTERS[picking] : undefined;
  const pickMove = (n: number) => { setPicking(null); beginAt({ part: "tell", learn: { ...FIRST, move: n } }); };
  const back = (to: "chapters" | null) => ({ name: "Back", go: () => { setPicking(to); } });
  const lessonSays: Say | null = learning ? null
    : part === "menu" && picked !== undefined ? { text: `${picked.name}:`, picks: [...picked.moves.map((m) => ({ name: m.name, go: () => { pickMove(MOVES.indexOf(m)); } })), back("chapters")] }
    : part === "menu" && picking !== null ? { text: "What kind of move?", picks: [...CHAPTERS.map(({ name }, i) => ({ name, go: () => { setPicking(i); } })), back(null)] }
    : part === "menu" ? { text: "Hi again! Where shall we start?", picks: [
      // Where they'd got to comes first.
      ...[
        { name: "Chicken Plucker", here: from === null, go: begin },
        { name: "The set’s picture", here: from === "picture", go: () => { beginAt({ part: "picture", spot: SPOTTING }); } },
        { name: typeof from === "number" && from > 0 ? `Moves, from ${MOVES[from]?.name ?? ""}` : "One move at a time", here: typeof from === "number", go: () => { beginAt({ part: "tell", learn: { ...FIRST, move: typeof from === "number" ? from : 0 } }); } },
        { name: "Pick a move", here: false, go: () => { setPicking("chapters"); } },
        { name: "Calling to music", here: from === "music", go: () => { beginAt({ part: "tune", beat: BEATING }); } },
        { name: "Calling out loud", here: from === "voice", go: () => { beginAt({ part: "mic" }); } },
        { name: "Looking back at a dance", here: from === "review", go: () => { beginAt({ part: "back" }); } },
      ].sort((a, b) => Number(b.here) - Number(a.here)), { name: "Ask me a question", go: () => { setAsking(true); } }, know] }
    : part === "picture" ? { text: "That’s your set from above. Squares are boys, circles are girls, and the point’s the way they face. Couples share a number.", picks: [{ name: "Got it", go: () => { turnTo("words"); } }] }
    : tracing !== null ? { text: reads(then, tracing), picks: [{ name: tracing === "boys" ? "And the girls?" : "I see it", go: () => { setTracing(tracing === "boys" ? "girls" : null); if (tracing === "girls" && part === "words") turnTo("corners"); } }] }
    : part === "words" ? { text: "An Allemande Left needs two things. The first is everyone in sequence.", picks: [{ name: "Show me", go: () => { setTracing("boys"); } }] }
    : part === "corners" ? { text: "The second is everyone with their corner: boy 1 and girl 4, boy 2 and girl 1. I’ll call a few. You tell me when it’s time.", picks: [{ name: "Go ahead", go: look }, { name: "What do they mean?", go: () => { setExplaining(true); } }] }
    : part === "spot" && spotting.said !== null ? { text: spotting.said.text + (spotting.right === WORDS_FOR && spotting.said.right ? " From here, no words. Just the picture." : ""), picks: !still ? [] : spotting.right >= SPOTTED ? [{ name: "What’s next?", go: () => { turnTo("seen"); } }] : [{ name: "Another", go: look }, ...(isHome(then) ? [] : [{ name: "Show me why", go: () => { setTracing("boys"); } }])] }
    : part === "spot" && still && spotting.called ? { text: "Is it time for an Allemande Left?", picks: [{ name: "Yes, call it", go: () => { answer(true); } }, { name: "Not yet", go: () => { answer(false); } }] }
    : part === "seen" ? { text: "You can read a set! Now let’s take the moves one at a time: what each one does, and how to get home with it.", picks: [{ name: "Let’s go", go: () => { teach(0); } }, bye] }
    : part === "tell" && still && move !== null ? { text: listed === null || listed === move.id || way?.call.call !== listed ? move.tell : `${moveName(listed)} goes along with ${move.name}, so that’s the lesson it’s in. We’ll start with yours.`, picks: [{ name: "Let’s call it", go: callWay }] }
    : landed ? { text: way.after, picks: [{ name: "I’ll take them home", go: () => { turnTo("own"); } }] }
    : setUp ? { text: joinedAt === learn.way ? "This is a good place for it. Go ahead and call it." : way.before, picks: [] }
    : strayed && move !== null ? (isHome(stand) ? { text: `Everybody’s home. Ready for ${move.name}?`, picks: [{ name: "Set it up", go: callWay }] }
      : { text: `They danced it! Keep calling, or I’ll take them home and we’ll get back to ${move.name}.`, picks: [{ name: "Take them home", go: bringHome }] })
    : part === "next" && move !== null ? { text: `${endedAt ?? "Home!"} That’s ${String(learn.way)} of ${String(move.ways.length)} ways to use it.`, picks: [{ name: "Next one", go: callWay }] }
    : part === "mine" && move !== null ? { text: endedAt === null ? `Now you choose. Get them home with ${move.name} in it, two different ways.` : `${endedAt} Now you choose: home with ${move.name}, two different ways.`, picks: [{ name: "My turn", go: () => { turnTo("free"); } }, ...(listed === null && learn.move < PLUCKERS ? [] : onward)] }
    : theirs && guide?.hint === true && still ? (isHome(then) ? { text: "Start with any of these. Only the heads for now, to keep it simple.", picks: [{ name: "Got it", go: () => { tour({ hint: false }); } }] }
      : ready ? { text: "Look at the picture: in sequence, with their corners. Allemande Left!", picks: [{ name: "Got it", go: () => { tour({ hint: false }); } }] }
      : grand ? { text: "There’s everybody’s partner. Right and Left Grand!", picks: [{ name: "Got it", go: () => { tour({ hint: false }); } }] }
      : ways === undefined && homeward === null ? { text: "Let me think…", picks: [] }
      : homeward === null ? { text: "I can’t see a short way from here.", picks: [{ name: "Get them home", go: bringHome }] }
      : { text: `From here I’d call ${saying(homeward.call)}.`, picks: [{ name: "Got it", go: () => { tour({ hint: false }); } }] })
    : part === "free" && learn.again && still && isHome(then) ? { text: "That’s the way you went before. Try a different one.", picks: [{ name: "OK", go: () => { tour({ learn: { ...learn, again: false } }); } }] }
    : part === "moved" && move !== null ? { text: `Home two different ways with ${move.name}!${listed === null ? ` ${whatsNext(learn.move)}` : ""}`, picks: listed !== null ? onward : [...onward, ...(learn.move + 1 >= PLUCKERS ? [{ name: "Music", go: () => { tour({ part: "tune", beat: BEATING }); } }] : []), bye] }
    : part === "tune" ? { text: `Time for some music! Turn your sound on, and I’ll start the ${band.tune.id === "house" ? "house tune" : `tune you picked, ${band.tune.name}`}.`, picks: [{ name: "Play it", go: () => { band.play(band.tune); turnTo("tempo"); } }, bye] }
    : part === "tempo" ? { text: `They take a step on every beat. This is ${String(band.choice.bpm)} beats a minute. How’s that for you?`, picks: [{ name: "Just right", go: () => { turnTo("ahead"); } }, ...(band.choice.bpm > TEMPO.least ? [{ name: "Slower", go: () => { band.set({ bpm: Math.max(TEMPO.least, band.choice.bpm - 4) }); } }] : []), ...(band.choice.bpm < TEMPO.most ? [{ name: "Faster", go: () => { band.set({ bpm: Math.min(TEMPO.most, band.choice.bpm + 4) }); } }] : [])] }
    : part === "ahead" ? { text: "Start the next call just before they finish: a beat for each word. It turns gold when it’s time, and that earns a star.", picks: [{ name: "Let’s dance", go: () => { turnTo("beat"); } }, { name: "Practice the timing", go: () => { practice("plucker"); } }] }
    : part === "beaten" ? { text: howWas(beating), picks: beating.stars < STARS ? [{ name: "Again", go: () => { turnTo("beat"); } }, { name: "Practice the timing", go: () => { practice("plucker"); } }, { name: "Move on", go: () => { turnTo("mic"); } }] : beating.gold ? [{ name: "By ear, then", go: () => { tour({ part: "beat", beat: { gold: false, stars: 0 } }); } }] : [{ name: "What’s next?", go: () => { turnTo("mic"); } }] }
    : part === "mic" ? { text: "Now let’s hear you! Your browser may send what it hears to Apple or Google, to turn it into words.", picks: [{ name: "Use the microphone", go: () => { speakUp(); tour({ part: "aloud", helped: false }); } }, { name: "Not now", go: () => { turnTo("back"); } }] }
    : aloud && deaf !== null ? { text: note?.kind === "trouble" && note.trouble === "blocked" ? "The microphone’s blocked. Allow it for this browser in your phone’s settings, or reload the page and choose Allow." : deaf, picks: [{ name: "Try the microphone", go: speakUp }, { name: "Not now", go: () => { turnTo("back"); } }] }
    : aloud && !voice.session.on ? { text: "If your browser asks, choose Allow, so it can hear you.", picks: [{ name: "Try the microphone", go: speakUp }, { name: "Not now", go: () => { turnTo("back"); } }] }
    : misses.length >= MISSES && still ? { text: `I heard “${misses.at(-1)?.words ?? ""}”. Phones write every voice differently. Say ten calls and it learns yours.`, picks: [{ name: "Teach it", go: startTeaching }, { name: "Keep trying", go: () => { setTriedAt((said.at(-1)?.n ?? -1) + 1); } }] }
    : part === "aloud" && called === 0 ? { text: "Read them the call on the card, the way you’d say it at a dance.", picks: [] }
    : part === "heard" ? { text: "They danced to your voice! Now once more, with nothing to read. If you’re stuck, tap What’s next.", picks: [{ name: "My turn", go: () => { speakUp(); setRemindedAt(null); tour({ part: "byvoice", helped: false }); } }, { name: "Move on", go: () => { turnTo("back"); } }] }
    : part === "voiced" ? { text: "Home, by voice alone! That’s what callers do. You can call out loud any time: tap the microphone.", picks: [{ name: "What’s next?", go: () => { turnTo("back"); } }] }
    : part === "back" ? { text: "Every dance you call is kept, home to home. Here’s the first way I showed you.", picks: [{ name: "What’s rough?", go: () => { turnTo("rough"); } }] }
    : part === "rough" ? { text: "Square Thru 4 ends on a left hand, and the Allemande wants it again. A rough spot or two is fun.", picks: [{ name: "And the long way?", go: () => { turnTo("again"); } }] }
    : part === "again" ? { text: "5 to 7 are 2 to 4 over again. And by 7 the side girls have gone twice around to the left.", picks: [{ name: "I can do better", go: () => { turnTo("yours"); } }] }
    : part === "yours" ? { text: `Then call me one with nothing to change, ${String(ENOUGH_CALLS)} calls or more. You’ve got a few new ones.`, picks: [{ name: "My turn", go: () => { tour({ part: "better", hint: false, helped: false }); } }] }
    : judged !== null ? { text: judged.text, picks: judged.good ? [{ name: "What’s next?", go: () => { turnTo("finished"); } }] : [{ name: "Again", go: () => { tour({ part: "better", hint: false, helped: false }); } }, { name: "Move on", go: () => { turnTo("finished"); } }] }
    : part === "finished" ? { text: "That’s all I teach for now. The rest of the page is yours: every call, hints, more tunes, and your dances to look back at.", picks: [bye] }
    : null;
  const say: Say | null = guided && calling && still && stuck ? { text: "I can’t find a way home from here. Let’s start again from a squared set.", picks: [{ name: "Square them up", go: squareAgain }] } : wrong !== null ? { text: wrong, picks: [{ name: "Get them home", go: bringHome }] }
    : part === "hello" ? { text: "Oh, hi there! I’m NPC Ryan. Want to call a square dance?", picks: [{ name: "Let’s go", go: begin }, { name: "What’s an NPC?", go: () => { turnTo("npc"); } }, know] }
    : part === "npc" ? { text: "A non-player character: I live in here, and I’m made of code. The real Ryan built me.", picks: [{ name: "Let’s go", go: begin }, know] }
    : part === "led" && all.length === 0 ? { text: PLUCKER[chain.length]?.say ?? "", picks: [] }
    : part === "turn" ? { text: "You just called a Chicken Plucker! Now get them home twice by yourself, and Allemande when it’s right.", picks: [{ name: "My turn", go: () => { turnTo("alone"); } }] }
    : part === "nudged" && all.length === 0 ? { text: help === null ? "I’m stuck too. Let’s get them home." : isHome(then) ? "Start with a Square Thru 4, for the heads or the sides." : `From here I’d call ${help.call.call === "allemande-left" ? "the Allemande Left. They’ve got their corners, in order" : saying(help.call)}.`, picks: [{ name: "Got it", go: () => { turnTo("alone"); } }] }
    : part === "ready" ? { text: "Home twice, by yourself! Next I’ll show you how to see when it’s time to Allemande.", picks: [{ name: "Show me", go: () => { tour({ part: "picture", spot: SPOTTING }); } }, { name: "More practice", go: () => { setGuide({ part: "alone", homes: 0 }); } }, bye] }
    : lessonSays;
  const speaks = wrong !== null || (theirs && still && (guide?.hint === true || (part === "free" && learn.again && isHome(then))));
  const place: Place = part === "peek" ? "peek" : part === "hello" || part === "npc" || part === "menu" ? "front" : part === null || learning || (aloud && say === null) || ((part === "alone" || part === "beat" || theirs) && !speaks) ? "away" : "beside";
  const pictured = part === "picture" || part === "words" || part === "corners" || part === "spot" || part === "seen" || bettering || move !== null;
  const covers = tools ? (["boy", "girl", "called"] as const).map((k) => howManyCovered(loadCard(), k)) : [];
  /** With calling to do, how many squares and the rest of the evening go in here too. */
  const more = <button aria-expanded={settings} style={{ flex: "1 0 auto", minHeight: 44, paddingInline: 8 }} onClick={() => { setSettings((on) => !on); }}>Settings</button>;

  return (
    <div className="squares-page" style={{ position: "fixed", inset: 0, height: "100dvh", display: "flex", fontFamily: "system-ui, sans-serif", background: hall.sky }}>
      <div style={{ flex: "1 1 0", minHeight: 0 }}>
        <Canvas shadows frameloop={practicing === null && !making && lessonOn === null ? "always" : "never"} camera={{ position: [-7, 20, 30], fov: FOV }}>
          <OrbitControls makeDefault enableRotate={false} minDistance={1.5} maxDistance={FLOOR} />
          <ambientLight intensity={0.75} />
          <Sun at={middle} reach={reach} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-FLOOR / 2, -0.01, FLOOR / 2]} receiveShadow>
            <planeGeometry args={[FLOOR, FLOOR, 30, 30]} />
            <meshStandardMaterial color={hall.floor} />
          </mesh>
          <gridHelper args={[FLOOR, 80, hall.lines, hall.lines]} position={[-FLOOR / 2, 0, FLOOR / 2]} />
          <Walls hall={hall} />
          {party.watchers[0] !== undefined && <Warm shape={party.watchers[0]} at={[-DOOR.along, 0, -1.2]} />}
          <CameraCrew half={half} at={middle} cue={cue} />
          <Caller nightRef={nightRef} party={party} music={band.beat} onHere={() => { setStage("chatting"); }} onDancing={() => { setStage("dancing"); }} onJoined={() => { setDancingLate((n) => n + 1); }} onLine={showLine} onChain={(calls, onBeat, timing) => { keepChain(calls, onBeat, timing); tickCalled(calls); setGuide((g) => (g === null ? null : gotHome(g, calls, onBeat.length))); }} />
          {party.sets.map((set, i) => <Square key={`${String(party.first)}-${String(i)}`} set={set} square={i} party={party} nightRef={nightRef} />)}
          {party.watchers.map((shape, i) => <Person key={`${String(party.first)}-w${String(i)}`} shape={shape} color={WATCHERS_WEAR[i % WATCHERS_WEAR.length]} at={() => bodyAt(party, nightRef.current, { watcher: i })} />)}
          {stage === "arriving" && party.change?.leaving.map(({ shape, who }, k) => {
            const n = "dancer" in who ? who.dancer : 1000 + who.watcher;
            return <Person key={`${String(party.first)}-l${String(n)}`} shape={shape} own={"dancer" in who && party.cast[n] !== undefined} color={"dancer" in who ? wornIn(party.cast, Math.floor(n / 8))[n % 8] : WATCHERS_WEAR[who.watcher % WATCHERS_WEAR.length]} at={() => leaverAt(party, nightRef.current, 8 * count + party.watchers.length + k, n)} />;
          })}
        </Canvas>
      </div>
      {finding && <KeyFinder band={band} onClose={() => { setFinding(false); }} />}
      {practicing !== null && <TimingPractice band={band} {...(practicing.dance === undefined ? {} : { first: practicing.dance })} onClose={() => { band.mic(false); if (practicing.music) band.play(band.tune); else band.stop(); setPracticing(null); }} />}
      {tools && <ToolsSheet onClose={() => { setTools(false); }} tools={[
        { group: "Practice", of: [
          { name: "Timing", what: "When to start each call, by button or by voice", go: () => { practice(); } },
          { name: "Go through a move", what: covers.every((n) => n === 0) ? "Dance any move or call it, and tick off what you’ve covered" : `Boy’s part ${String(covers[0])}, girl’s part ${String(covers[1])}, calling ${String(covers[2])}, of ${String(CLASS_LIST.length)}`, go: () => { setSettings(false); setMoves({ last: null }); } },
          { name: "Lessons with NPC Ryan", what: "One thing at a time, from the start", go: meetAgain },
          { name: "Ask NPC Ryan", what: "Anything about calling, or about this page", go: () => { voice.stop(); setAsking(true); } },
        ] },
        { group: "Music", of: [
          { name: "Make a tune", what: "Opens in a new tab", href: "#music", go: () => { band.stop(); } },
          { name: "Find your key", what: band.yours === null ? "Where your voice sits, so the band can play there" : `Yours is ${keyName({ key: band.yours, minor: false })}`, go: () => { voice.stop(); band.stop(); setFinding(true); } },
        ] },
        { group: "Your dancers", of: [{ name: "Dancers", what: made.length === 0 ? "Make your own, and they’ll come to your dance" : `${String(made.length)} made. Change them, or make another`, go: () => { setMaking(true); } }] },
        { group: "Your voice", of: [
          { name: "Teach it a voice", what: calling ? "Say ten calls, and it learns how your phone writes them" : "Square up first", ...(calling ? { go: startTeaching } : {}) },
          { name: "Your calls by voice", what: said.length === 0 ? "None yet" : tallySays(said).slice(0, -1), go: () => { setShowCalls(true); } },
        ] },
        { group: "Your dances", of: [{ name: "Your chains", what: chains.length === 0 ? "None yet. Every dance from home to home is kept" : `${String(chains.length)} kept, to look over or dance again`, go: () => { setLooking("list"); } }] },
      ]} />}
      {moves !== null && lessonOn === null && <MovesSheet side={side} onSide={setSide} from={moves.last} onOpen={(id) => { if (side === "called") { callMove(id); return; } voice.stop(); setLessonOn({ id, music: band.playing }); band.stop(); }} onClose={() => { setMoves(null); }} />}
      {lessonOn !== null && <Suspense><LearnScene from={lessonOn.id} {...(side === "called" ? {} : { part: side })} leaveTo="Back to the moves" onLeave={(id, role) => { if (role !== undefined) setSide(role); if (lessonOn.music) band.play(band.tune); setMoves({ last: id }); setLessonOn(null); }} /></Suspense>}
      {making && <DancersPage mine={made} later={calling} onChange={(all) => { setMade(all); keepDancers(all); setRecast(true); }} onClose={() => { setMaking(false); if (recast && !calling) arrive(count, party.first); }} />}
      {asking && <AskRyan here={{ page: "squares", calls: [...chain, ...all.map((d) => d.call)].map(saying), set: calling ? facts : [] }} onClose={() => { setAsking(false); }} />}
      {guide !== null && !asking && practicing === null && moves === null && !choosing && !finding && <Guide place={place} say={say} side={lookingAt !== null || (pictured && (speaks || steps.length === 0))} spotRef={spotRef} nextRef={part === "picture" || part === "words" || part === "corners" || tracing !== null ? pictureRef : nextRef} />}
      {guide !== null && calling && (
        <div className="r2p squares squares-side">
          {choosing && <MusicSheet band={band} onClose={() => { setChoosing(false); }} onFindKey={() => { voice.stop(); band.stop(); setFinding(true); }} />}
          <div style={{ display: "flex", gap: 6, height: 44 }}>
            <p role="status" className="strip-said">{doing}{working}.</p>
            <CallStrip session={voice.session} dancing={call} beats={beats} gone={beatNow} line={line} saying={sayingAfter} starred={starred} onBack={takeBack} doing={`${idling}${working}`} />
            {all.length > 0 && part !== "beat" && <button aria-label="Skip to the end of the dancing" onClick={() => { nightRef.current.skip = true; }}>Skip</button>}
            {(freely || aloud) && part !== "beat" && <button className="music-button" aria-label="Music" aria-pressed={band.playing} onClick={() => { setChoosing(true); }}><Notes /></button>}
          </div>
          {pictured && <SetWords set={then} colors={worn} round={tracing === null || !still ? [] : roundOf(then, tracing)} pictureRef={pictureRef} words={part === "picture" ? ["Your set, from above"] : part === "spot" && spotting.right >= WORDS_FOR && spotting.said === null ? ["What do you see?"] : facts} />}
          {explaining && <SetExplained set={then} away={away ?? null} onClose={() => { setExplaining(false); }} />}
          {freely && listening && <Hearing session={voice.session} beats={beats} gone={beatNow} covered={line.length > 0} on={callOn(beats, mine, 60 / bpm)} saying={saying} />}
          {learning ? <div className="guide-calls is-teaching"><TeachPanel name={mine?.name ?? "Me"} onStop={(trouble) => { setTeaching(false); setTriedAt((said.at(-1)?.n ?? -1) + 1); if (trouble !== undefined) voice.fail(trouble); }}
            onDone={(taught) => { changeVoices(keep(voices, taught)); setTeaching(false); setTriedAt((said.at(-1)?.n ?? -1) + 1); mic(true); voice.start(); }} /></div>
          : <div className={`guide-calls${lookingAt !== null ? " is-looking" : (bettering || (theirs && steps.length > 4)) && !speaks ? " is-many" : ""}`} data-picture={pictured}>
            {lookingAt !== null ? <LookBack calls={lookingAt} lit={lit} /> : aloud ? <Aloud session={voice.session} quiet={deaf !== null || misses.length >= MISSES} cue={saidNext === null ? null : saying(saidNext)} saying={saying} /> : <div role="group" aria-label="Call">
              {(pictured && speaks ? [] : steps).map((d) => <button key={saying(d.call)} ref={part === "led" || setUp ? nextRef : undefined} className={part === "led" || setUp || (due && round !== null && isLike(d.call, { ...round, who: round.who === "heads" ? d.call.who : round.who })) ? "is-next" : undefined} onClick={() => { press([d]); }}>{saying(d.call)}</button>)}
            </div>}
            <i ref={spotRef} />
          </div>}
          <div className="calling-row" style={{ display: "flex", gap: 6, minHeight: 44 }}>
            {freely && deaf !== null && <p className="calling-deaf" role="alert">{deaf}</p>}
            {freely && !learning && <button className="calling-mic" aria-label="Call by voice" aria-pressed={listening} onClick={() => { if (listening) voice.stop(); else { mic(true); voice.start(); } }}><Mic /></button>}
            {(part === "alone" || part === "nudged") && <button disabled={part === "nudged" || all.length > 0 || wrong !== null} style={{ flex: 1, minHeight: 44 }} onClick={() => { turnTo("nudged"); }}>What’s next?</button>}
            {(part === "alone" || part === "nudged") && <span style={{ flex: 1, alignSelf: "center", textAlign: "center" }}>Home {guide.homes} of 2</span>}
            {theirs && <button disabled={!still || wrong !== null || guide.hint === true} style={{ flex: 1, minHeight: 44 }} onClick={() => { tour({ hint: true }); }}>What’s next?</button>}
            {part === "free" && <span style={{ flex: 1, alignSelf: "center", textAlign: "center" }}>{learn.homes.length} of {HOMES} ways</span>}
            {(part === "beat" || part === "beaten" || part === "ahead" || part === "tempo") && <button aria-pressed={band.playing} style={{ flex: 1, minHeight: 44 }} onClick={() => { if (band.playing) band.stop(); else band.play(band.tune); }}>{band.playing ? "Stop the music" : "Play the music"}</button>}
            {part === "byvoice" && !learning && <button disabled={!still || wrong !== null || saidNext !== null || !voice.session.on} style={{ flex: 1, minHeight: 44 }} onClick={() => { setRemindedAt(called); }}>What’s next?</button>}
            {part === "spot" && <span style={{ flex: 1, alignSelf: "center", textAlign: "center" }}>{spotting.right} of {SPOTTED} right</span>}
            {part !== "ready" && part !== "finished" && <button style={{ flex: 1, minHeight: 44 }} onClick={listed === null ? knowIt : toList}>{listed === null ? "Skip the tour" : "Back to the moves"}</button>}
          </div>
        </div>
      )}
      {guide === null && <div className="r2p squares squares-side">
        {choosing && <MusicSheet band={band} onClose={() => { setChoosing(false); }} onFindKey={() => { voice.stop(); band.stop(); setFinding(true); }} />}
        {showCalls && <CallsList said={said} voice={mine} saying={saying} onClear={voice.clearLog} onClose={() => { setShowCalls(false); }} />}
        {looking !== null && <ChainsSheet chains={chains} open={looking === "last" ? chains[0]?.id ?? null : null} kept={kept} taught={taught} untaught={(chain) => chain.calls.some((c) => !knows(taught, c.call))} onChange={changeChains} onClose={() => { setLooking(null); }}
          onDance={calling && isHome(then) ? (chain) => { const again = danceChain(then, chain.calls); if (again === null) return; add(again); setLooking(null); setSettings(false); } : null} />}
        {teachingSheet && <LessonsSheet lessons={lessons} kept={lessonsKept} onChange={changeLessons} onClose={() => { setTeachingSheet(false); }} />}
        <div style={{ display: "flex", gap: 6, ...(calling ? { height: 44 } : {}) }}>
        <p role="status" className={calling ? "strip-said" : undefined} style={calling ? undefined : { margin: 0, flex: 1, overflowY: "auto" }}>{doing}{working}.</p>
        {calling && <CallStrip session={voice.session} dancing={call} beats={beats} gone={beatNow} line={line} saying={sayingAfter} starred={starred} onBack={takeBack} doing={`${idling}${working}`} />}
        {stage === "squaring" && <button onClick={skip}>Skip</button>}
        <button className="music-button" aria-label="Music" aria-pressed={band.playing} onClick={() => { setChoosing(true); }}><Notes /></button>
        </div>
        {calling && (
          <SetTable set={then} colors={worn} coming={all.length > 0} facts={facts} away={away} far={far} hinting={hinting} onHint={() => { setHinting((on) => !on); setSettings(false); }}
            finish={finish === null ? null : { say: finish.say, call: () => { press(finish.calls); } }} />
        )}
        {settings && (
          <div role="group" aria-label="Settings" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 44, opacity: calling ? 0.5 : 1 }}>
              <span>Between squares</span>
              <input type="range" disabled={calling || stage === "arriving"} min={AISLE.min} max={AISLE.max} step={0.1} value={dial} aria-valuetext={`${dial.toFixed(1)} meters`} style={{ flex: 1, minWidth: 0, minHeight: 44 }} onChange={(e) => { setDial(Number(e.target.value)); }} />
              <span style={{ fontVariantNumeric: "tabular-nums" }}>{dial.toFixed(1)} m</span>
            </label>
            <div className="crowd-row">
              <label htmlFor="crowd">Who’s dancing?</label>
              <select id="crowd" value={inClass(lessons) !== null ? String(lessons.using) : lessons.crowd ?? "anyone"} onChange={(e) => {
                const { crowd: _, ...was } = lessons;
                const to = e.target.value;
                if (to === "anyone") changeLessons({ ...was, on: false });
                else if (to === "mainstream" || to === "plus") changeLessons({ ...was, on: false, crowd: to });
                else changeLessons({ ...lessons, on: true, using: Number(to) });
              }}>
                <option value="anyone">Anyone</option>
                <option value="mainstream">Mainstream</option>
                {hasAny("plus") && <option value="plus">Plus</option>}
                {lessons.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <button onClick={() => { setTeachingSheet(true); }}>Classes</button>
            </div>
            {voices.all.length > 0 && <div className="voice-row">
              <select aria-label="Whose voice" value={voices.using ?? ""} onChange={(e) => { changeVoices({ ...voices, using: e.target.value === "" ? null : e.target.value }); }}>
                <option value="">Anyone's voice</option>
                {voices.all.map((v) => <option key={v.name}>{v.name}</option>)}
              </select>
              {mine !== null && <button onClick={() => { changeVoices(forget(voices, mine.name)); }}>Forget</button>}
            </div>}
            <div style={{ display: "flex", gap: 6 }}>
              <button aria-haspopup="dialog" style={{ flex: 1, minHeight: 44, padding: "0 6px" }} onClick={() => { setTools(true); }}>Tools</button>
              <button style={{ flex: 1, minHeight: 44, padding: "0 6px" }} onClick={() => { setCue((k) => k + 1); }}>View from the stage</button>
            </div>
          </div>
        )}
        {calling && (
          <>
            {/* Room for three rows of calls and the top of a fourth, which says there are more, so that the picture stays the size it is. Settings go in their place. */}
            {!settings && learning && <TeachPanel name={mine?.name ?? "Me"} onStop={(trouble) => { setTeaching(false); if (trouble !== undefined) voice.fail(trouble); }}
              onDone={(taught) => { changeVoices(keep(voices, taught)); setTeaching(false); mic(true); voice.start(); }} />}
            {!settings && listening && <CallingPanel voice={mine} onTeach={startTeaching} whyNot={(id) => whyNot(taught, lesson !== null, id, offers(then))} session={voice.session} beats={beats} gone={beatNow} beat={60 / bpm} waiting={line.length} saying={saying} hints={hints}
              next={[
                ...whos.map((w) => ({ who: nameWho(w), calls: fits.filter((d) => d.call.who === w && !isPart(d) && levelOf(d.call.call) === "mainstream").map((d) => callName(d.call)) })),
                ...(["plus", "older"] as const).map((level) => ({ who: level === "plus" ? "Plus" : "Older", level: true as const, calls: fits.filter((d) => !isPart(d) && levelOf(d.call.call) === level).map((d) => saying(d.call)) })),
              ].filter(({ calls }) => calls.length > 0)} />}
            {!settings && !listening && !learning && hints === null && whos.length > 0 && (
              <div role="group" aria-label="Who" style={{ display: "flex", gap: 6 }}>
                {whos.map((w) => <button key={w} aria-pressed={to === w} style={{ flex: "1 1 auto", minHeight: 44, padding: "0 4px", fontSize: whos.length > 4 ? 13 : undefined }} onClick={() => { setWho(w); }}>{nameWho(w)}</button>)}
              </div>
            )}
            {!settings && !listening && !learning && hints}
            {!settings && !listening && !learning && hints === null && <CallButtons fits={fits} who={to} onCall={(d) => { press([d]); }} foot={lesson === null ? undefined
              : <button className="lessons-only" onClick={() => { setTeachingSheet(true); }}>{fits.length === 0 ? "Nothing they’ve been taught fits here. " : "Only what they’ve been taught: "}<b>{lesson.name}</b></button>} />}
            {!settings && stuck && <div className="lessons-stuck" role="alert"><span>{lesson === null ? (taught === null ? "There’s no way home from here." : "No way home with the calls they know.") : "No way home with the moves they’ve been taught."}</span><button onClick={() => { gather(count, dial); }}>Back to chatting</button></div>}
            <div className="calling-row" style={{ display: "flex", gap: 6 }}>
              {deaf !== null && <p className="calling-deaf" role="alert">{deaf}</p>}
              <button className="calling-mic" aria-label="Call by voice" aria-pressed={listening} disabled={learning} onClick={() => { if (listening) voice.stop(); else { mic(true); voice.start(); } }}><Mic /></button>
              <button disabled={line.length === 0} style={{ flex: "1 1 auto", padding: "0 8px", whiteSpace: "nowrap" }} onClick={() => { const last = nightRef.current.line.at(-1); if (last !== undefined) takeBack(last); }}>Take back</button>
              {/* Home, there's nowhere to take them, so what they just danced can be looked over. */}
              {toReview && all.length === 0 && isHome(then)
                ? <button style={{ flex: "1 1 auto", padding: "0 8px", whiteSpace: "nowrap" }} onClick={() => { setLooking("last"); }}>Review that</button>
                : <button disabled={isHome(then)} style={{ flex: "1 1 auto", padding: "0 8px", whiteSpace: "nowrap" }} onClick={() => { takeHome(); }}>Take them home</button>}
              {more}
            </div>
          </>
        )}
        {(!calling || settings) && (
          <>
            <div role="group" aria-label="Squares" style={{ display: "flex", gap: 6 }}>
              {SIZES.map((n) => <button key={n} aria-label={`${String(n)} ${n === 1 ? "square" : "squares"}`} aria-pressed={count === n} disabled={calling && n < count} style={{ flex: 1 }} onClick={() => { setNumber(n); }}>{n}</button>)}
              {!calling && more}
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {stage === "arriving"
                ? <button style={{ flex: 2, minHeight: 50 }} onClick={() => { nightRef.current.arriving = null; setStage("chatting"); }}>Skip to chatting</button>
                : stage === "chatting"
                ? <button style={{ flex: 2, minHeight: 50 }} onClick={squareUp}>Square up</button>
                : <button style={{ flex: 2, minHeight: 50 }} onClick={() => { gather(count, dial); }}>Back to chatting</button>}
              {stage === "chatting" && <button style={{ flex: 1, minHeight: 50 }} onClick={skip}>Skip</button>}
              <button style={{ flex: 1, minHeight: 50 }} onClick={() => { arrive(count, party.first + 20); }}>New dancers</button>
            </div>
          </>
        )}
      </div>}
    </div>
  );
}
