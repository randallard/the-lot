import { useMemo, useRef, useState, useEffect } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Ground } from "./Ground";
import { Player } from "./Player";
import { CameraRig } from "./CameraRig";
import { BotParts } from "./BotParts";
import { Npc } from "./Npc";
import { FistBumpDriver, type BumpRequest } from "../dance/FistBumpDriver";
import { fistBumpMove, handFor, type Availability, type ContactConstraint } from "../dance/contact-move";

/** One instance, so the driver's constraint-id cache is not invalidated every render. */
const FIST_BUMP = fistBumpMove();
// The fist bump is authored with exactly one constraint (`fistBumpMove`), and its tests read it.
const FIST_BUMP_CONSTRAINT = ((): ContactConstraint => {
  const c = FIST_BUMP.constraints[0];
  if (!c) throw new Error("fistBumpMove() has no constraint");
  return c;
})();
import { PLAYER_LOOK, RYAN_LOOK } from "../services/body-shapes";
import { GameNpc, type GoingTo } from "./GameNpc";
import { DanceFloor } from "./DanceFloor";
import { FLOOR, PACE, walkOf, type Folk, type Gather, type Spot } from "../townage-dance/gather";
import { useTrinketTracker, type TrinketTrackerState } from "./useTrinketTracker";
import type { RushMode } from "./Player";
import type { ScreenPos } from "./useScreenPosition";
import type { CharacterBodyShape } from "../services/body-shapes";
import type { AnimationController } from "../services/animation-controller";

const SPAWN_DELAY = 6000;
const PART1_POS = new THREE.Vector3(3, 0.08, -7);
const PART2_POS = new THREE.Vector3(-40, 0.08, -5);
const PART2_DELAY = 2000;
const NPC_OFFSET = new THREE.Vector3(-0.7, 0, -0.3); // uncomfortably close, just to the left

const NPC_WALK_AWAY_DIST = 6; // how far player must walk before NPC gives up
const NPC_APPROACH_DIST = 4; // how close player must be to trigger welcome back
const NPC_IDLE_TIME = 2; // seconds player must stand still near NPC

// Game NPC world positions
const MYCO_POS: [number, number, number] = [25, 0, -20];
const EMBER_POS: [number, number, number] = [-30, 0, 15];
const SPROUT_POS: [number, number, number] = [15, 0, 25];
const flat = ([x, , z]: readonly [number, number, number]): Spot => [x, z];
const HOMES: Readonly<Record<Folk, Spot>> = { myco: flat(MYCO_POS), ember: flat(EMBER_POS), sprout: flat(SPROUT_POS) };
const FLOOR_POS = new THREE.Vector3(FLOOR.x, 0.75, FLOOR.z);
/** What the arrow points at when it's the dance floor and not somebody. */
const AT_FLOOR = "dance-floor";
/** This near the middle of it, they've got there (m). */
const ON_FLOOR = 5;

interface WorldProps {
  onPart1Pickup?: () => void;
  onPart2Pickup?: () => void;
  part1CutsceneDone: boolean;
  inputDir: React.RefObject<{ x: number; z: number }>;
  rushMode: React.RefObject<RushMode>;
  rushTarget: React.RefObject<THREE.Vector3 | null>;
  trinketTracker: React.RefObject<TrinketTrackerState>;
  showNpc: boolean;
  npcRelaxing: boolean;
  onNpcClick?: () => void;
  /** `useWheelGesture` handlers for the main NPC's hitbox — a hold opens the wheel. */
  npcWheelHandlers?: React.ComponentProps<typeof Npc>["wheelHandlers"];
  /** A fist bump the player asked for; the driver clears it when the envelope ends. */
  bumpRequest?: React.RefObject<BumpRequest>;
  /**
   * Written every frame with whether the bump is currently on offer, for the wheel.
   *
   * The predicate needs yaw, which only the rigs have — so it is computed in here and
   * published outward across the ref boundary rather than recomputed on the DOM side.
   */
  bumpAvailability?: React.RefObject<Availability>;
  onNpcWalkAway?: () => void;
  onNpcApproach?: () => void;
  cameraOffset?: React.RefObject<THREE.Vector3 | null>;
  cameraLookAtOffset?: React.RefObject<THREE.Vector3 | null>;
  hidePlayer?: boolean;
  npcScreenPos: React.RefObject<ScreenPos>;
  playerScreenPos: React.RefObject<ScreenPos>;
  // Game NPCs
  showGameNpcs: boolean;
  onMycoClick?: () => void;
  onEmberClick?: () => void;
  onSproutClick?: () => void;
  mycoScreenPos: React.RefObject<ScreenPos>;
  emberScreenPos: React.RefObject<ScreenPos>;
  sproutScreenPos: React.RefObject<ScreenPos>;
  mycoAsleep?: boolean;
  emberAsleep?: boolean;
  sproutAsleep?: boolean;
  findTargetNpcId: string | null;
  npcTalking: boolean;
  partsCollected: 0 | 1 | 2;
  initialPlayerPos?: { x: number; z: number } | null;
  playerWorldPos?: React.RefObject<{ x: number; z: number } | null>;
  bodyShapes?: Record<string, CharacterBodyShape>;
  playerAnimController?: React.RefObject<AnimationController>;
  /** Whether there's a dance floor yet, who's on their way to it, and what to do when the player gets there with everybody. */
  danceFloor?: { readonly gather: Gather; /** They were there when the page opened. */ readonly there: boolean; readonly onArrive: (() => void) | null } | null;
}

export function World({ onPart1Pickup, onPart2Pickup, part1CutsceneDone, inputDir, rushMode, rushTarget, trinketTracker, showNpc, npcRelaxing, onNpcClick, npcWheelHandlers, bumpRequest, bumpAvailability, onNpcWalkAway, onNpcApproach, cameraOffset, cameraLookAtOffset, hidePlayer, npcScreenPos, playerScreenPos, showGameNpcs, onMycoClick, onEmberClick, onSproutClick, mycoScreenPos, emberScreenPos, sproutScreenPos, mycoAsleep, emberAsleep, sproutAsleep, findTargetNpcId, npcTalking, partsCollected, initialPlayerPos, playerWorldPos, bodyShapes, playerAnimController, danceFloor = null }: WorldProps) {
  // While the bump owns the arms, both characters draw the hand shape the move is solved
  // on — otherwise a closed-fist bump is measured at the fist's radius and drawn at the
  // open hand's, and the two fists overlap by the difference.
  const [bumping, setBumping] = useState(false);
  const bumpMove = FIST_BUMP;
  const bumpHands = {
    player: handFor(FIST_BUMP_CONSTRAINT, "A"),
    npc: handFor(FIST_BUMP_CONSTRAINT, "B"),
  };

  // Rigs and arm groups the fist-bump driver writes. Created here rather than in App
  // because the driver has to live inside the Canvas to get a frame loop.
  const playerRig = useRef<THREE.Group | null>(null);
  const npcRig = useRef<THREE.Group | null>(null);
  // Forearms, not arms: the shoulders stay pinned inside `Player`/`Npc` with no ref on
  // them, so a driver can bend an elbow and cannot move a shoulder (ADR-0017).
  const playerForearms = useRef({
    left: { current: null },
    right: { current: null },
  }).current;
  const npcForearms = useRef({
    left: { current: null },
    right: { current: null },
  }).current;
  const drivenArms = useRef({ left: false, right: false });
  // Placement ownership for an approaching move (ADR-0018). Same contract as
  // `drivenArms`, one level up: while a flag is set that character's own frame loop
  // leaves its transform alone.
  const playerBodyDriven = useRef(false);
  const npcBodyDriven = useRef(false);

  const playerPos = useRef(new THREE.Vector3(
    initialPlayerPos?.x ?? 0,
    0.75,
    initialPlayerPos?.z ?? 0,
  ));
  const [part1Spawned, setPart1Spawned] = useState(partsCollected >= 1);
  const [part1Collected, setPart1Collected] = useState(partsCollected >= 1);
  const [part2Spawned, setPart2Spawned] = useState(partsCollected >= 2);
  const [part2Collected, setPart2Collected] = useState(partsCollected >= 2);

  // Sync collected state when partsCollected prop changes (e.g. Enter key pickup)
  useEffect(() => {
    if (partsCollected >= 1) setPart1Collected(true);
    if (partsCollected >= 2) setPart2Collected(true);
  }, [partsCollected]);
  const npcPos = useRef<[number, number, number] | null>(null);
  const npcWorldPos = useRef<THREE.Vector3 | null>(null);
  const mycoWorldPos = useRef<THREE.Vector3 | null>(null);
  const emberWorldPos = useRef<THREE.Vector3 | null>(null);
  const sproutWorldPos = useRef<THREE.Vector3 | null>(null);
  const { camera } = useThree();

  // Capture NPC position when it first appears (relative to player)
  if (showNpc && !npcPos.current) {
    npcPos.current = [
      playerPos.current.x + NPC_OFFSET.x,
      0,
      playerPos.current.z + NPC_OFFSET.z,
    ];
    console.log("[world] NPC spawned at", npcPos.current, "player at", [playerPos.current.x, playerPos.current.z], "relaxing:", npcRelaxing);
  }

  // Track player screen position + expose world position
  useFrame(() => {
    if (playerWorldPos) {
      playerWorldPos.current = { x: playerPos.current.x, z: playerPos.current.z };
    }
    const headPos = playerPos.current.clone();
    headPos.y += 0.8;
    const projected = headPos.project(camera);
    playerScreenPos.current.x = (projected.x + 1) / 2;
    playerScreenPos.current.y = (-projected.y + 1) / 2;
    playerScreenPos.current.visible = projected.z < 1;
    // Player capsule: y=0.75, radius=0.3, segment=0.8 → top ~1.55, bottom ~0.15
    const pTop = playerPos.current.clone(); pTop.y = 1.55;
    const pBot = playerPos.current.clone(); pBot.y = 0.15;
    const topProj = pTop.project(camera);
    const botProj = pBot.project(camera);
    playerScreenPos.current.screenHeight = Math.abs((-topProj.y + 1) / 2 - (-botProj.y + 1) / 2) * window.innerHeight;
  });

  // Detect player walking away from NPC while phone is out
  const walkedAwayFired = useRef(false);
  useFrame(() => {
    if (!showNpc || npcRelaxing || !npcPos.current || walkedAwayFired.current) return;
    const dx = playerPos.current.x - npcPos.current[0];
    const dz = playerPos.current.z - npcPos.current[2];
    if (Math.sqrt(dx * dx + dz * dz) > NPC_WALK_AWAY_DIST) {
      walkedAwayFired.current = true;
      onNpcWalkAway?.();
    }
  });

  // Detect player approaching relaxing NPC and standing still
  const idleTimer = useRef(0);
  const lastPlayerPos = useRef(new THREE.Vector3());
  const approachFired = useRef(false);
  useFrame((_, delta) => {
    if (!showNpc || !npcRelaxing || !npcWorldPos.current || approachFired.current) return;
    const dx = playerPos.current.x - npcWorldPos.current.x;
    const dz = playerPos.current.z - npcWorldPos.current.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > NPC_APPROACH_DIST) {
      idleTimer.current = 0;
      return;
    }
    // Check if player is standing still
    const moved = lastPlayerPos.current.distanceTo(playerPos.current);
    lastPlayerPos.current.copy(playerPos.current);
    if (moved > 0.02) {
      idleTimer.current = 0;
      return;
    }
    idleTimer.current += delta;
    if (idleTimer.current >= NPC_IDLE_TIME) {
      approachFired.current = true;
      onNpcApproach?.();
    }
  });

  // Who's going to the dance, kept the same until somebody else says yes, so nobody sets off twice.
  const gather = danceFloor?.gather;
  const there = danceFloor?.there ?? false;
  const going = useMemo(() => {
    const of = (who: Folk): GoingTo | null => { const walk = gather === undefined ? null : walkOf(gather, who, HOMES); return walk === null ? null : { ...walk, pace: PACE, there }; };
    return { myco: of("myco"), ember: of("ember"), sprout: of("sprout") };
  }, [gather, there]);
  const lastGoing = useRef(going);
  const steady = (who: Folk): GoingTo | null => { const [was, now] = [lastGoing.current[who], going[who]]; return was !== null && now !== null && JSON.stringify(was.by) === JSON.stringify(now.by) ? was : now; };
  const walks = { myco: steady("myco"), ember: steady("ember"), sprout: steady("sprout") };
  useEffect(() => { lastGoing.current = walks; });
  const arrived = danceFloor?.onArrive ?? null;
  useFrame(() => { if (arrived !== null && Math.hypot(playerPos.current.x - FLOOR.x, playerPos.current.z - FLOOR.z) < ON_FLOOR) arrived(); });

  // Current tracking target
  const currentTarget = useRef<THREE.Vector3 | null>(null);

  // Spawn part 2 after a delay, or immediately on Enter/click
  useEffect(() => {
    if (!part1CutsceneDone || part2Spawned) return;
    console.log("[world] part2 spawn effect: waiting for Enter/click or delay");
    const timer = setTimeout(() => {
      console.log("[world] part2 spawned via timer");
      setPart2Spawned(true);
    }, PART2_DELAY);
    const handleInteract = (e: KeyboardEvent | MouseEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        if (e.code !== "Enter") return;
      }
      console.log("[world] part2 spawned via Enter/click");
      setPart2Spawned(true);
    };
    window.addEventListener("keydown", handleInteract);
    window.addEventListener("click", handleInteract);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleInteract);
      window.removeEventListener("click", handleInteract);
    };
  }, [part1CutsceneDone, part2Spawned]);

  // Update tracking target based on state (parts are static, so render-time is fine)
  if (!part1Collected && part1Spawned) {
    currentTarget.current = PART1_POS;
  } else if (part2Spawned && !part2Collected) {
    currentTarget.current = PART2_POS;
  } else if (!findTargetNpcId) {
    currentTarget.current = null;
  }

  // NPC/find-target position updates every frame via ref — keep tracker synced
  useFrame(() => {
    if (findTargetNpcId === "myco" && mycoWorldPos.current) {
      currentTarget.current = mycoWorldPos.current;
    } else if (findTargetNpcId === "ember" && emberWorldPos.current) {
      currentTarget.current = emberWorldPos.current;
    } else if (findTargetNpcId === "sprout" && sproutWorldPos.current) {
      currentTarget.current = sproutWorldPos.current;
    } else if (findTargetNpcId === "ryan" && npcWorldPos.current) {
      currentTarget.current = npcWorldPos.current;
    } else if (findTargetNpcId === AT_FLOOR) {
      currentTarget.current = FLOOR_POS;
    }
    rushTarget.current = currentTarget.current;
  });

  const trackerActive = (part1Spawned && !part1Collected) || (part2Spawned && !part2Collected) || !!findTargetNpcId;
  useTrinketTracker(playerPos, currentTarget, trackerActive, trinketTracker);

  // Decided once, at mount: the spawn timer and listeners below are for a fresh start only.
  const [resuming] = useState(() => partsCollected >= 1);
  useEffect(() => {
    // Skip spawn logic if parts already collected (resuming)
    if (resuming) return;

    const timer = setTimeout(() => setPart1Spawned(true), SPAWN_DELAY);

    const handleInteract = (e: KeyboardEvent | MouseEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        if (e.code !== "Enter") return;
      }
      setPart1Spawned(true);
    };

    window.addEventListener("keydown", handleInteract);
    window.addEventListener("click", handleInteract);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", handleInteract);
      window.removeEventListener("click", handleInteract);
    };
  }, [resuming]);

  const handlePart1Pickup = () => {
    setPart1Collected(true);
    onPart1Pickup?.();
  };

  const handlePart2Pickup = () => {
    setPart2Collected(true);
    onPart2Pickup?.();
  };

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight
        position={[5, 10, 5]}
        intensity={0.6}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <fog attach="fog" args={["#ffffff", 20, 60]} />

      <CameraRig target={playerPos} offset={cameraOffset} lookAtOffset={cameraLookAtOffset} />
      <Ground />
      <Player positionRef={playerPos} inputDir={inputDir} rushMode={rushMode} rushTarget={rushTarget} hidden={hidePlayer} bodyShape={bodyShapes?.["player"]} animController={playerAnimController} rigRef={playerRig} forearms={playerForearms} drivenArms={drivenArms} drivenBody={playerBodyDriven} handPose={bumping ? bumpHands.player : "open"} />
      {part1Spawned && !part1Collected && (
        <BotParts
          position={[PART1_POS.x, PART1_POS.y, PART1_POS.z]}
          playerPosition={playerPos}
          onPickup={handlePart1Pickup}
          rushMode={rushMode}
        />
      )}
      {part2Spawned && !part2Collected && (
        <BotParts
          position={[PART2_POS.x, PART2_POS.y, PART2_POS.z]}
          rotation={[-0.1, 0.8, -0.2]}
          playerPosition={playerPos}
          onPickup={handlePart2Pickup}
          rushMode={rushMode}
        />
      )}
      {showNpc && npcPos.current && (
        <Npc
          position={npcPos.current}
          playerPosition={playerPos}
          onClick={onNpcClick}
          wheelHandlers={npcWheelHandlers}
          rigRef={npcRig}
          forearms={npcForearms}
          drivenBody={npcBodyDriven}
          relaxing={npcRelaxing}
          talking={npcTalking}
          screenPos={npcScreenPos}
          worldPosRef={npcWorldPos}
          bodyShape={bodyShapes?.["ryan"]}
          handPose={bumping ? bumpHands.npc : "open"}
        />
      )}
      {/* `playerForearm`/`npcForearm` below are the anatomically **right** arms, which
          `Player`/`Npc` happen to call `left`: a character at yaw 0 faces +z, so its
          right hand is at -x, and those two components name their +x group "right".
          That inversion is baked into every authored emote, so it stays — the bump just
          has to ask for the group it actually means, with the matching `drivenKey`. */}
      {showNpc && bumpRequest && (
        <FistBumpDriver
          request={bumpRequest}
          playerRig={playerRig}
          npcRig={npcRig}
          playerForearm={playerForearms.left}
          npcForearm={npcForearms.left}
          drivenKey="left"
          drivenArms={drivenArms}
          playerBodyDriven={playerBodyDriven}
          npcBodyDriven={npcBodyDriven}
          playerShape={bodyShapes?.["player"] ?? PLAYER_LOOK}
          npcShape={bodyShapes?.["ryan"] ?? RYAN_LOOK}
          availabilityRef={bumpAvailability}
          move={bumpMove}
          onActiveChange={setBumping}
        />
      )}

      {danceFloor !== null && <DanceFloor />}

      {/* Game NPCs — visible after tutorial */}
      {showGameNpcs && (
        <>
          <GameNpc
            position={MYCO_POS}
            bodyColor="#1B5E20"
            playerPosition={playerPos}
            onClick={onMycoClick}
            screenPos={mycoScreenPos}
            worldPosRef={mycoWorldPos}
            asleep={mycoAsleep}
            going={walks.myco}
            bodyShape={bodyShapes?.["myco"]}
          />
          <GameNpc
            position={EMBER_POS}
            bodyColor="#8B7355"
            playerPosition={playerPos}
            onClick={onEmberClick}
            screenPos={emberScreenPos}
            worldPosRef={emberWorldPos}
            asleep={emberAsleep}
            going={walks.ember}
            bodyShape={bodyShapes?.["ember"]}
          />
          <GameNpc
            position={SPROUT_POS}
            bodyColor="#66BB6A"
            playerPosition={playerPos}
            onClick={onSproutClick}
            screenPos={sproutScreenPos}
            worldPosRef={sproutWorldPos}
            asleep={sproutAsleep}
            going={walks.sprout}
            bodyShape={bodyShapes?.["sprout"]}
          />
        </>
      )}
    </>
  );
}
