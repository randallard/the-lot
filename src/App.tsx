import React, { Suspense, useRef, useState, useEffect, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { World } from "./world/World";
import { PickupCutscene } from "./overlay/PickupCutscene";
import { AssemblyCutscene } from "./overlay/AssemblyCutscene";
import { VirtualJoystick } from "./overlay/VirtualJoystick";
import { PocketView } from "./overlay/PocketView";
import { PocketButton } from "./overlay/PocketButton";
import { TrinketArrow } from "./overlay/TrinketArrow";
import { SpeechBubble } from "./overlay/SpeechBubble";
import { PhoneOverlay } from "./overlay/PhoneOverlay";
import { ChoiceBubble } from "./overlay/ChoiceBubble";
import { BoardCreator } from "./overlay/BoardCreator";
import { OpponentsList } from "./overlay/OpponentsList";
import { GameSelect } from "./overlay/GameSelect";
import { GamesApp } from "./overlay/GamesApp";
import { PlayAgainModal } from "./overlay/PlayAgainModal";
import { FindApp } from "./overlay/FindApp";
import { RankDetail } from "./overlay/RankDetail";
import { NpcChatBubble } from "./overlay/NpcChatBubble";
import { ChatApp } from "./overlay/ChatApp";
import { SettingsApp } from "./overlay/SettingsApp";
import { TownReport } from "./overlay/TownReport";
import { ChatOptInModal } from "./overlay/ChatOptInModal";
import { ChatInfoModal } from "./overlay/ChatInfoModal";
import { SupportForm } from "./overlay/SupportForm";
import { MoodSlider } from "./overlay/MoodSlider";
import { MoodResponsesModal } from "./overlay/MoodResponsesModal";
import { StartupNotification } from "./overlay/StartupNotification";
import { useInputDirection } from "./world/useInputDirection";
import { useGameState } from "./state/useGameState";
import { getNpcById, NPC_CONFIGS } from "./config/npcs";
import { launchGame, launchKingsChess } from "./services/launch-game";
import { parseResultsFromHash, parseKingsChessResultsFromHash } from "./services/parse-results";
import { recordKingsChessResult } from "./services/npc-kings-chess-records";
import { clearActiveSession } from "./services/active-sessions";
import { getNpcCommentary, chatWithNpc, getGameAcceptText } from "./services/haiku-npc";
import { hasSeenIntro, markIntroSeen } from "./services/npc-intro-seen";
import { nudgeFriendliness, NUDGE_GAME_PLAYED, NUDGE_CHAT } from "./services/npc-friendliness";
import { needsMoodCheck } from "./services/enthusiasm";
import {
  type CharacterBodyShape,
  getLook,
} from "./services/body-shapes";
import { BodyEditorModal } from "./overlay/BodyEditorModal";
import {
  getChats,
  addMessage,
  genMessageId,
  getPreferences,
  setPreferences,
  getRandomEmoji,
  getTotalUnreadCount,
} from "./services/chat-storage";
import { recordResult } from "./services/npc-records";
import { recordBoardResult } from "./services/npc-board-records";
import { isAsleep, recordMessage } from "./services/npc-sleep";
import { fetchPendingResults } from "./services/fetch-pending-results";
import { processAsyncResults } from "./services/async-npc-messages";
import { hasPlayerName, setPlayerName } from "./services/player-name";
import { AnimationController } from "./services/animation-controller";
import { getEmotes, type Emote } from "./services/emotes";
import { EmotePanel } from "./overlay/EmotePanel";
import { InteractionWheel, type WheelItem } from "./overlay/InteractionWheel";
import { availabilityLabel, type Availability } from "./dance/contact-move";
import { useWheelGesture } from "./overlay/useWheelGesture";
import { WheelButton } from "./overlay/WheelButton";
import type { BumpRequest } from "./dance/FistBumpDriver";
import type { TrinketTrackerState } from "./world/useTrinketTracker";
import type { RushMode } from "./world/Player";
import type { ScreenPos } from "./world/useScreenPosition";
import { loadCard, saveCard, type Card } from "./townage-dance/card";
import { LearnScene } from "./learn/when-asked";
import { DanceApp } from "./townage-dance/DanceApp";
import { allHere, INVITE, invited, loadGather, saveGather, wentHome, type Gather } from "./townage-dance/gather";


export default function App() {
  const game = useGameState();
  // The actions are stable `useCallback`s; destructured so hooks can name them as dependencies
  // (calling `game.x()` passes `game` as `this`, which exhaustive-deps then wants listed).
  const {
    collectPart, completeAssembly, clearOverride, setPhaseOverride, npcWalkAway, clearResults,
    completeIntro, launchGame: enterLaunchingGame,
  } = game;
  const { phase, inventory } = game;

  const [pocketOpen, setPocketOpen] = useState(false);
  const [selectedNpcId, setSelectedNpcId] = useState("myco");
  const [npcDialogue, setNpcDialogue] = useState<string | null>(null);
  const [findTargetNpcId, setFindTargetNpcId] = useState<string | null>(null);

  // Square dancing: who's coming, and what they'd like to learn
  const [gather, setGather] = useState(loadGather);
  /** Whoever was coming when the page opened has got there. */
  const [cameEarlier, setCameEarlier] = useState(gather.coming.length > 0);
  const [danceCard, setDanceCard] = useState(loadCard);
  const keepGather = useCallback((g: Gather) => { setCameEarlier(false); setGather(g); saveGather(g); }, []);
  const keepCard = (c: Card) => { setDanceCard(c); saveCard(c); };

  // Chat interaction state
  const [chatNpcId, setChatNpcId] = useState<string | null>(null);
  const [chatRespondingNpcId, setChatRespondingNpcId] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatResponse, setChatResponse] = useState<{ text: string; isSeen: boolean } | null>(null);
  const [showOptIn, setShowOptIn] = useState(false);
  const [pendingChatNpcId, setPendingChatNpcId] = useState<string | null>(null);
  const [showChatInfo, _setShowChatInfo] = useState<"unavailable" | "privacy" | "sleeping" | null>(null);
  const setShowChatInfo = useCallback((v: "unavailable" | "privacy" | "sleeping" | null) => {
    console.log("[showChatInfo]", v, new Error().stack?.split("\n")[2]?.trim());
    _setShowChatInfo(v);
  }, []);
  const [showNpcIntro, setShowNpcIntro] = useState(false);
  const [showPhoneHint, setShowPhoneHint] = useState(false);
  const [moodCheckNpcId, setMoodCheckNpcId] = useState<string | null>(null);
  const [showCustomizeMood, setShowCustomizeMood] = useState(false);
  const [chatContinue, setChatContinue] = useState(false);
  const [showSupportForm, setShowSupportForm] = useState(false);
  const [askingPlayerName, setAskingPlayerName] = useState(false);
  const [showEmotePanel, setShowEmotePanel] = useState(false);
  const [showPlayAgainModal, setShowPlayAgainModal] = useState(false);
  const playerAnimController = useRef(new AnimationController());
  const [_playingGameNpcId, setPlayingGameNpcId] = useState<string | null>(null);
  const [gameAcceptText, setGameAcceptText] = useState<string | null>(null);
  const postGameChat = useRef(false);
  const [unreadCount, setUnreadCount] = useState(() => getTotalUnreadCount());
  const [bodyShapes, setBodyShapes] = useState<Record<string, CharacterBodyShape>>(() => ({
    player: getLook("player"),
    myco: getLook("myco"),
    ember: getLook("ember"),
    ryan: getLook("ryan"),
    sprout: getLook("sprout"),
  }));
  const handleShapeChange = useCallback((id: string, shape: CharacterBodyShape) => {
    setBodyShapes(prev => ({ ...prev, [id]: shape }));
  }, []);
  const [bodyEditorSubject, setBodyEditorSubject] = useState<string | null>(null);
  // NPC sleep state — re-checked after each chat send
  const [, setSleepVersion] = useState(0);
  const mycoAsleep = isAsleep("myco");
  const emberAsleep = isAsleep("ember");
  const sproutAsleep = isAsleep("sprout");
  // setSleepVersion re-renders, which re-evaluates these (used after recordMessage)

  const { dir: inputDir, disabled: inputDisabled } = useInputDirection();
  const rushMode = useRef<RushMode>(0);
  const rushTarget = useRef<THREE.Vector3 | null>(null);
  const trinketTracker = useRef<TrinketTrackerState>({
    angle: 0,
    distance: 0,
    showArrow: false,
    screenX: 0.5,
    screenY: 0.5,
  });
  const cameraOffset = useRef<THREE.Vector3 | null>(null);
  const cameraLookAtOffset = useRef<THREE.Vector3 | null>(null);
  const npcScreenPos = useRef<ScreenPos>({ x: 0.5, y: 0.5, visible: false, screenHeight: 0 });
  const playerScreenPos = useRef<ScreenPos>({ x: 0.5, y: 0.5, visible: false, screenHeight: 0 });
  const mycoScreenPos = useRef<ScreenPos>({ x: 0.5, y: 0.5, visible: false, screenHeight: 0 });
  const emberScreenPos = useRef<ScreenPos>({ x: 0.5, y: 0.5, visible: false, screenHeight: 0 });
  const sproutScreenPos = useRef<ScreenPos>({ x: 0.5, y: 0.5, visible: false, screenHeight: 0 });
  // Restore player position only when returning from spaces-game (not on plain refresh)
  const [savedPlayerPos] = useState<{ x: number; z: number } | null>(() => {
    try {
      const npc = localStorage.getItem("townage-playing-npc");
      const pos = localStorage.getItem("townage-player-pos");
      if (npc && pos) {
        const parsed: unknown = JSON.parse(pos);
        console.log("[restore] npc:", npc, "pos:", parsed);
        // Only a position this code wrote is restored; anything else starts from the default.
        if (
          typeof parsed === "object" && parsed !== null && "x" in parsed && "z" in parsed &&
          typeof parsed.x === "number" && typeof parsed.z === "number"
        ) return { x: parsed.x, z: parsed.z };
      }
      console.log("[restore] no saved position, npc:", npc, "pos:", pos);
    } catch {}
    return null;
  });
  const playerWorldPos = useRef<{ x: number; z: number } | null>(savedPlayerPos);

  // Zoom camera through player to in front, looking back at their hands
  const zoomIn = phase.type === "part1-cutscene" || phase.type === "assembly-cutscene" || phase.type === "assembly-reveal";
  if (zoomIn) {
    cameraOffset.current = new THREE.Vector3(0, 1.5, -0.3);
    cameraLookAtOffset.current = new THREE.Vector3(0, -0.5, -1.5);
  } else {
    cameraOffset.current = null;
    cameraLookAtOffset.current = null;
  }

  // Check for game results in URL hash on mount, or restore playing-game context
  useEffect(() => {
    const kingsChessResults = parseKingsChessResultsFromHash();
    const results = kingsChessResults ? null : parseResultsFromHash();
    const savedPlayingNpc = localStorage.getItem("townage-playing-npc");
    // Clean up saved position (already read during init)
    localStorage.removeItem("townage-player-pos");

    if (kingsChessResults) {
      localStorage.removeItem("townage-playing-npc");
      if (kingsChessResults.winner !== "incomplete") {
        recordKingsChessResult(kingsChessResults.npcId, kingsChessResults.winner);
        nudgeFriendliness(kingsChessResults.npcId, NUDGE_GAME_PLAYED);
      }
      setSelectedNpcId(kingsChessResults.npcId);
      setPlayingGameNpcId(kingsChessResults.npcId);
      postGameChat.current = true;
      if (kingsChessResults.npcId === "ryan") game.bringNpcBack();

      const kcNpc = getNpcById(kingsChessResults.npcId);
      if (kcNpc) {
        if (kingsChessResults.winner !== "incomplete") {
          const kcScore = `${kingsChessResults.playerScore}–${kingsChessResults.opponentScore}`;
          const kcResultText =
            kingsChessResults.winner === "player" ? `King's Cooking · you won ${kcScore}` :
            kingsChessResults.winner === "opponent" ? `King's Cooking · ${kcNpc.displayName} won ${kcScore}` :
            `King's Cooking · tie ${kcScore}`;
          addMessage(kingsChessResults.npcId, { id: genMessageId(), sender: "system", text: kcResultText, timestamp: Date.now() });
        }
        setChatRespondingNpcId(kingsChessResults.npcId);
        setChatLoading(true);
        const prefs = getPreferences();
        const fallback =
          kingsChessResults.winner === "player"
            ? kcNpc.personality.loseReaction
            : kingsChessResults.winner === "opponent"
              ? kcNpc.personality.winReaction
              : kcNpc.personality.greeting;
        if (prefs.useHaiku) {
          getNpcCommentary(kcNpc, {
            sessionId: kingsChessResults.sessionId,
            npcId: kingsChessResults.npcId,
            winner: kingsChessResults.winner,
            playerScore: kingsChessResults.playerScore,
            opponentScore: kingsChessResults.opponentScore,
            rounds: [],
          }).then((text) => {
            addMessage(kingsChessResults.npcId, { id: genMessageId(), sender: "npc", text, timestamp: Date.now() });
            setChatLoading(false);
            setChatResponse({ text, isSeen: false });
            setPlayingGameNpcId(null);
          }).catch(() => {
            addMessage(kingsChessResults.npcId, { id: genMessageId(), sender: "npc", text: fallback, timestamp: Date.now() });
            setChatLoading(false);
            setChatResponse({ text: fallback, isSeen: false });
            setPlayingGameNpcId(null);
          });
        } else {
          setTimeout(() => {
            const emoji =
              kingsChessResults.winner === "player" ? "😤" :
              kingsChessResults.winner === "opponent" ? "😎" : "🤝";
            addMessage(kingsChessResults.npcId, { id: genMessageId(), sender: "npc", text: emoji, timestamp: Date.now() });
            setChatLoading(false);
            setChatResponse({ text: emoji, isSeen: false });
            setPlayingGameNpcId(null);
          }, 800);
        }
      }
    } else if (results) {
      // Clear saved context — we're back with results
      localStorage.removeItem("townage-playing-npc");

      // Clear active session if the game is finished (not incomplete)
      if (results.winner !== "incomplete") {
        clearActiveSession(results.npcId);
        recordResult(results.npcId, results.winner);
        if (results.boardSize) {
          recordBoardResult(results.npcId, results.boardSize, results.winner);
        }
        nudgeFriendliness(results.npcId, NUDGE_GAME_PLAYED);
      }

      // Process any bundled pending results from other completed games
      if (results.pendingResults && results.pendingResults.length > 0) {
        const asyncResults = results.pendingResults.flatMap((r) =>
          r.winner === "incomplete" ? [] : [{ ...r, winner: r.winner, completedAt: Date.now() }],
        );
        void processAsyncResults(asyncResults).then((count) => {
          if (count > 0) setUnreadCount(getTotalUnreadCount());
        });
      }

      setSelectedNpcId(results.npcId);
      setPlayingGameNpcId(results.npcId);
      postGameChat.current = true;
      // Bring Ryan back to stand near the player (position already restored)
      if (results.npcId === "ryan") {
        game.bringNpcBack();
      }

      const npc = getNpcById(results.npcId);
      if (!npc) return;

      if (results.winner !== "incomplete") {
        const scoreStr = `${results.playerScore}–${results.opponentScore}`;
        const sgResultText =
          results.winner === "player" ? `Spaces Game · you won ${scoreStr}` :
          results.winner === "opponent" ? `Spaces Game · ${npc.displayName} won ${scoreStr}` :
          `Spaces Game · tie ${scoreStr}`;
        addMessage(results.npcId, { id: genMessageId(), sender: "system", text: sgResultText, timestamp: Date.now() });
      }

      // Show NPC response as chat bubble
      setChatRespondingNpcId(results.npcId);
      setChatLoading(true);

      const prefs = getPreferences();
      if (prefs.useHaiku) {
        getNpcCommentary(npc, results).then((text) => {
          addMessage(results.npcId, { id: genMessageId(), sender: "npc", text, timestamp: Date.now() });
          setChatLoading(false);
          setChatResponse({ text, isSeen: false });
          setPlayingGameNpcId(null);
        }).catch(() => {
          setChatLoading(false);
          const fallback = results.winner === "incomplete"
            ? "no worries, we'll pick up where we left off later"
            : results.winner === "player"
              ? npc.personality.loseReaction
              : results.winner === "opponent"
                ? npc.personality.winReaction
                : npc.personality.greeting;
          addMessage(results.npcId, { id: genMessageId(), sender: "npc", text: fallback, timestamp: Date.now() });
          setChatResponse({ text: fallback, isSeen: false });
          setPlayingGameNpcId(null);
        });
      } else {
        // Emoji fallback
        setTimeout(() => {
          const emoji = results.winner === "incomplete" ? "🤷" :
            results.winner === "player" ? "😤" :
            results.winner === "opponent" ? "😎" : "🤝";
          addMessage(results.npcId, { id: genMessageId(), sender: "npc", text: emoji, timestamp: Date.now() });
          setChatLoading(false);
          setChatResponse({ text: emoji, isSeen: false });
          setPlayingGameNpcId(null);
        }, 800);
      }
    } else if (savedPlayingNpc) {
      // Returned without results (e.g. browser back) — NPC should still be nearby
      setSelectedNpcId(savedPlayingNpc);
      setPlayingGameNpcId(savedPlayingNpc);
      localStorage.removeItem("townage-playing-npc");
    } else if (window.location.hash === "#from-game") {
      // Returned from a game's home screen (via phone games menu or permanent townage tile)
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setShowPlayAgainModal(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch pending results from Vercel KV for games completed without returning
  useEffect(() => {
    void fetchPendingResults().then(async (results) => {
      if (results.length === 0) return;
      console.log("[App] Found", results.length, "pending async results");
      const count = await processAsyncResults(results);
      if (count > 0) {
        setUnreadCount(getTotalUnreadCount());
      }
    });
  }, []);

  // Generate game-accept text: first time use static intro, then Haiku
  const gameAcceptNpcId = phase.type === "game-accept" ? phase.npcId : null;
  const gameAcceptPlayerChose = phase.type === "game-accept" ? phase.playerChose : null;
  useEffect(() => {
    if (!gameAcceptNpcId) return;
    const npc = getNpcById(gameAcceptNpcId);
    if (!npc) return;

    const isKingsChess = gameAcceptPlayerChose === "kings-cooking";

    if (!hasSeenIntro(gameAcceptNpcId)) {
      // First time — show the long intro text
      markIntroSeen(gameAcceptNpcId);
      const introText = isKingsChess
        ? (npc.personality.kingsChessAcceptText ?? npc.personality.gameAcceptText)
        : npc.personality.gameAcceptText;
      setGameAcceptText(introText);
      return;
    }

    // Subsequent — ask Haiku for a short response
    let cancelled = false;
    const prefs = getPreferences();
    if (prefs.useHaiku) {
      getGameAcceptText(npc, gameAcceptPlayerChose ?? "spaces-game")
        .then((result) => { if (!cancelled) setGameAcceptText(result.dialogue); })
        .catch(() => { if (!cancelled) setGameAcceptText("alright, let's go!"); });
    } else {
      setGameAcceptText("alright, let's go!");
    }
    return () => { cancelled = true; };
  }, [gameAcceptNpcId, gameAcceptPlayerChose]);

  const handlePart1Pickup = useCallback(() => {
    rushMode.current = 0;
    collectPart();
  }, [collectPart]);

  const handlePart2Pickup = useCallback(() => {
    rushMode.current = 0;
    collectPart();
  }, [collectPart]);

  const handleAssemblyComplete = useCallback(() => {
    completeAssembly();
  }, [completeAssembly]);

  const handleAssemblyRevealDone = useCallback(() => {
    clearOverride();
    setShowNpcIntro(true);
  }, [clearOverride]);

  const handlePlayEmote = useCallback((emote: Emote) => {
    playerAnimController.current.interrupt(emote, { resume: false });
    setShowEmotePanel(false);
  }, []);

  // --- Interaction wheel (ADR-0015) -------------------------------------------
  // Held pointer on an NPC opens a wheel of what the player can do with them.
  // Today that is the player's own emotes; the fist bump joins them once it has a
  // driver, deliberately not before — a wedge that selects and does nothing is the
  // `spin` channel's failure, which passed its test for a week by being unwired.
  //
  // Capped at the eight-wedge practical ceiling from ADR-0015: past that, angles get
  // too tight to flick blind, which is the accuracy the wheel exists to buy.
  //
  // **An empty wheel still opens**, showing one disabled wedge that says why. With no
  // saved emotes the count is zero and the gesture would decline to open at all —
  // which is indistinguishable from a broken hold, and this repo has already lost a
  // week to a feature that passed by doing nothing. A visible reason beats silence.
  //
  // The fist bump leads, because it is the thing the wheel was built for; emotes fill
  // the rest up to the eight-wedge ceiling. Deliberately **not** memoised — it is
  // cheap, and recomputing on the render that opens the wheel is what keeps the list
  // current without a subscription.
  const bumpRequest = useRef<BumpRequest>({ startedAt: null });
  const BUMP_ID = "__bump";

  // Written every frame by `FistBumpDriver`, which is the only place with the yaw the
  // stance predicate needs. Read here rather than subscribed to: the list is already
  // recomputed on the render that opens the wheel, so the ref is current by then.
  const bumpAvailability = useRef<Availability>({
    available: false,
    reason: null,
    separation: 0,
  });

  // An unavailable bump keeps its wedge and says why, rather than vanishing. A wedge that
  // disappears when you turn around is indistinguishable from one that never existed, and
  // "too far away" is the difference between a rule and a bug — which is the whole point
  // of authoring the stance instead of letting the arms stretch.
  const bumpReason = availabilityLabel(bumpAvailability.current.reason);
  const wheelItems: WheelItem[] = [
    {
      id: BUMP_ID,
      label: bumpReason ? `fist bump — ${bumpReason}` : "fist bump",
      disabled: !bumpAvailability.current.available,
    },
    ...getEmotes("player").slice(0, 7).map(e => ({ id: e.id, label: e.name || "untitled" })),
  ];

  const handleWheelSelect = useCallback(
    (index: number) => {
      const item = wheelItemsRef.current[index];
      if (!item || item.disabled) return;
      if (item.id === BUMP_ID) {
        // Ignored by the driver if one is already running — a bump is not re-entrant,
        // and restarting mid-contact would snap the arm.
        if (bumpRequest.current.startedAt === null) {
          bumpRequest.current.startedAt = performance.now();
        }
        return;
      }
      const picked = getEmotes("player").find(e => e.id === item.id);
      if (picked) handlePlayEmote(picked);
    },
    [handlePlayEmote],
  );

  // The selection fires from a pointer handler, which closes over whatever list was
  // current when the gesture began; a ref keeps the two in step.
  const wheelItemsRef = useRef(wheelItems);
  wheelItemsRef.current = wheelItems;

  const wheel = useWheelGesture({ count: wheelItems.length, onSelect: handleWheelSelect });
  const { openSticky } = wheel;

  // The non-dragging path (ADR-0015, WCAG 2.5.7). Centred on the viewport rather than
  // on the button: the wheel is ~240px across, so anchoring it in the corner would put
  // half its wedges off-screen — and the flick that would forgive that is exactly what
  // this path exists to avoid needing.
  const openWheelSticky = useCallback(() => {
    openSticky(window.innerWidth / 2, window.innerHeight / 2);
  }, [openSticky]);

  // Opens chat with an NPC; triggers name-capture flow if this is the first Ryan chat
  const openChatWithNpc = useCallback((npcId: string) => {
    if (npcId === "ryan" && !hasPlayerName()) {
      const question = "hey, what should I call you?";
      addMessage("ryan", { id: genMessageId(), sender: "npc", text: question, timestamp: Date.now() });
      setAskingPlayerName(true);
      setChatContinue(true);
      setChatRespondingNpcId("ryan");
      setChatResponse({ text: question, isSeen: false });
    }
    setChatNpcId(npcId);
  }, []);

  const handleGameNpcClick = useCallback((npcId: string) => {
    // Only allow chat in free-play (tutorial complete, no overlays)
    if (game.state.phaseOverride || !game.state.tutorialComplete) return;
    if (chatNpcId || chatRespondingNpcId || moodCheckNpcId) return;
    setFindTargetNpcId(null);

    // NPC is asleep — show sleep info
    if (npcId !== "ryan" && isAsleep(npcId)) {
      console.log("[sleep] setting showChatInfo to sleeping for", npcId);
      setShowChatInfo("sleeping");
      return;
    }

    // Daily mood check — NPC asks before player gets to talk
    if (needsMoodCheck()) {
      setMoodCheckNpcId(npcId);
      return;
    }

    const prefs = getPreferences();
    if (!prefs.optInShown) {
      setPendingChatNpcId(npcId);
      setShowOptIn(true);
    } else {
      openChatWithNpc(npcId);
    }
  }, [game.state.phaseOverride, game.state.tutorialComplete, chatNpcId, chatRespondingNpcId, moodCheckNpcId, openChatWithNpc, setShowChatInfo]);

  const handleNpcClick = useCallback(() => {
    handleGameNpcClick("ryan");
  }, [handleGameNpcClick]);

  const handleNpcApproach = useCallback(() => {
    // No-op — NPC approach no longer triggers automatic dialogue
  }, []);


  const handlePlayOpponent = useCallback((npcId: string) => {
    setSelectedNpcId(npcId);
    setPhaseOverride({ type: "game-select" });
  }, [setPhaseOverride]);

  const handleGameSelect = useCallback((selectedGame: string) => {
    const npc = getNpcById(selectedNpcId);
    if (!npc) return;
    // Save which NPC we're playing and player position so we can restore on return
    try {
      localStorage.setItem("townage-playing-npc", selectedNpcId);
      if (playerWorldPos.current) {
        localStorage.setItem("townage-player-pos", JSON.stringify(playerWorldPos.current));
      }
    } catch {}
    // Navigate first, then update state (state update is for the spinner if navigation is slow)
    if (selectedGame === "kings-cooking") {
      launchKingsChess(npc);
    } else {
      launchGame(npc);
    }
    enterLaunchingGame();
  }, [enterLaunchingGame, selectedNpcId]);

  const handleGameSelectBack = useCallback(() => {
    setPhaseOverride({ type: "opponents-list" });
  }, [setPhaseOverride]);

  const handleNpcWalkAway = useCallback(() => {
    if (game.state.tutorialComplete) return; // No walk-away after tutorial
    if (!game.state.npcRelaxing) {
      setPocketOpen(false);
      npcWalkAway(true);
    }
  }, [npcWalkAway, game.state.npcRelaxing, game.state.tutorialComplete]);

  const handleNpcByeDismiss = useCallback(() => {
    clearOverride();
  }, [clearOverride]);

  const handleCommentaryDismiss = useCallback(() => {
    setNpcDialogue(null);
    clearResults();
    setTimeout(() => npcWalkAway(false), 1000);
  }, [clearResults, npcWalkAway]);

  const handleOptInAccept = useCallback(() => {
    setPreferences({ useHaiku: true, optInShown: true });
    setShowOptIn(false);
    if (pendingChatNpcId) {
      openChatWithNpc(pendingChatNpcId);
      setPendingChatNpcId(null);
    }
  }, [pendingChatNpcId, openChatWithNpc]);

  const handleOptInDecline = useCallback(() => {
    setPreferences({ useHaiku: false, optInShown: true });
    setShowOptIn(false);
    if (pendingChatNpcId) {
      openChatWithNpc(pendingChatNpcId);
      setPendingChatNpcId(null);
    }
  }, [pendingChatNpcId, openChatWithNpc]);

  const handleChatSend = useCallback(async (message: string) => {
    if (!chatNpcId) return;
    const npc = getNpcById(chatNpcId);
    if (!npc) return;

    // Name capture mode — save player name instead of sending to NPC AI
    if (askingPlayerName) {
      const name = message.trim();
      setPlayerName(name);
      setAskingPlayerName(false);
      setChatNpcId(null);
      setChatContinue(false);
      addMessage("ryan", { id: genMessageId(), sender: "player", text: name, timestamp: Date.now() });
      const reply = `nice to meet you, ${name}!`;
      addMessage("ryan", { id: genMessageId(), sender: "npc", text: reply, timestamp: Date.now() });
      setChatRespondingNpcId("ryan");
      setChatResponse({ text: reply, isSeen: false });
      return;
    }

    // Block if NPC fell asleep (e.g. hit limit mid-conversation)
    if (chatNpcId !== "ryan" && isAsleep(chatNpcId)) {
      setChatNpcId(null);
      setChatContinue(false);
      setSleepVersion((v) => v + 1);
      setShowChatInfo("sleeping");
      return;
    }

    const respondingNpcId = chatNpcId;
    setChatNpcId(null);
    setChatContinue(false);
    setChatResponse(null);
    setChatRespondingNpcId(respondingNpcId);
    setChatLoading(true);

    // Record for rate limiting
    recordMessage(respondingNpcId);
    setSleepVersion((v) => v + 1);

    // Save player message
    addMessage(respondingNpcId, {
      id: genMessageId(),
      sender: "player",
      text: message,
      timestamp: Date.now(),
    });

    const prefs = getPreferences();
    if (!prefs.useHaiku) {
      await new Promise((r) => setTimeout(r, 800));
      const emoji = getRandomEmoji();
      addMessage(respondingNpcId, {
        id: genMessageId(),
        sender: "npc",
        text: emoji,
        timestamp: Date.now(),
      });
      setChatLoading(false);
      setChatResponse({ text: emoji, isSeen: false });
      setChatNpcId(respondingNpcId);
      setChatContinue(true);
      return;
    }

    try {
      const history = getChats(respondingNpcId);
      const result = await chatWithNpc(npc, history);
      addMessage(respondingNpcId, {
        id: genMessageId(),
        sender: "npc",
        text: result.text,
        timestamp: Date.now(),
      });
      setChatLoading(false);
      setChatResponse({ text: result.text, isSeen: false });
      nudgeFriendliness(respondingNpcId, NUDGE_CHAT);
      if (result.escalate) {
        // Show Ryan's message briefly, then open support form
        setChatRespondingNpcId(respondingNpcId);
        setTimeout(() => {
          setChatResponse(null);
          setChatRespondingNpcId(null);
          setShowSupportForm(true);
        }, 2000);
      } else {
        setChatNpcId(respondingNpcId);
        setChatContinue(true);
      }
    } catch {
      // Haiku unavailable — keep loading briefly, then show "seen"
      setTimeout(() => {
        addMessage(respondingNpcId, {
          id: genMessageId(),
          sender: "npc",
          text: "\u{1F440}",
          timestamp: Date.now(),
          isSeen: true,
        });
        setChatLoading(false);
        setChatResponse({ text: "\u{1F440}", isSeen: true });
        setChatNpcId(respondingNpcId);
        setChatContinue(true);
      }, 1500);
    }
  }, [chatNpcId, askingPlayerName, setShowChatInfo]);

  const dismissChatResponse = useCallback(() => {
    const wasPostGame = postGameChat.current;
    setChatResponse(null);
    setChatRespondingNpcId(null);
    setChatContinue(false);
    if (wasPostGame) {
      postGameChat.current = false;
      setShowPlayAgainModal(true);
    }
  }, []);

  const handleChatClose = useCallback(() => {
    const wasPostGame = postGameChat.current;
    setAskingPlayerName(false);
    setChatNpcId(null);
    setChatResponse(null);
    setChatRespondingNpcId(null);
    setChatContinue(false);
    if (wasPostGame) {
      postGameChat.current = false;
      setShowPlayAgainModal(true);
    }
  }, []);

  const handlePlayAgainSelect = useCallback((npcId: string) => {
    game.skipToFreePlay();
    setShowPlayAgainModal(false);
    setSelectedNpcId(npcId);
    setPhaseOverride({ type: "game-invite", npcId });
  }, [game, setPhaseOverride]);

  const handlePlayAgainClose = useCallback(() => {
    setShowPlayAgainModal(false);
    npcWalkAway(false);
  }, [npcWalkAway]);

  const handleFind = useCallback((npcId: string) => {
    setFindTargetNpcId(npcId);
    clearOverride(); // close phone
  }, [clearOverride]);

  const togglePocket = useCallback(() => {
    // First time pressing E during or after NPC intro — skip tutorial, go straight to phone
    if ((game.state.npcSpoken || showNpcIntro || showPhoneHint) && !game.state.tutorialComplete) {
      setShowNpcIntro(false);
      setShowPhoneHint(false);
      completeIntro();
      setPhaseOverride({ type: "phone-home" });
      return;
    }

    // Post-tutorial: pocket button opens/closes phone homescreen
    if (game.state.tutorialComplete) {
      if (phase.type === "phone-home" || phase.type === "find-app" || phase.type === "chat-app" || phase.type === "settings-app" || phase.type === "rank-detail" || phase.type === "town-report" || phase.type === "dance-app") {
        clearOverride();
      } else if (!game.state.phaseOverride) {
        setPhaseOverride({ type: "phone-home" });
      }
      return;
    }

    const blocked =
      phase.type === "part1-cutscene" ||
      phase.type === "assembly-cutscene" ||
      phase.type === "assembly-reveal" ||
      phase.type === "board-creation" ||
      phase.type === "opponents-list" ||
      phase.type === "game-select" ||
      phase.type === "launching-game" ||
      phase.type === "npc-commentary";
    if (!blocked) setPocketOpen((prev) => !prev);
  }, [phase.type, game.state.npcSpoken, game.state.tutorialComplete, game.state.phaseOverride, clearOverride, setPhaseOverride, completeIntro, showNpcIntro, showPhoneHint]);

  /** They've said they'd like to learn, on the way in or since. */
  const askToDance = () => {
    setShowNpcIntro(false);
    setMoodCheckNpcId(null);
    setChatNpcId(null);
    setChatResponse(null);
    setChatRespondingNpcId(null);
    setChatContinue(false);
    if (!game.state.tutorialComplete) completeIntro();
    keepGather(invited(gather));
    setPhaseOverride({ type: "dance-invite" });
  };
  const readyToDance = allHere(gather);
  const startDancing = useCallback(() => { setFindTargetNpcId(null); setPhaseOverride({ type: "dancing" }); }, [setPhaseOverride]);
  const stopDancing = () => { keepGather(wentHome(gather)); setDanceCard(loadCard()); clearOverride(); };

  const handleRush = useCallback(() => {
    rushMode.current = 1;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "KeyE") togglePocket();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [togglePocket]);

  // Phone home hotkeys: f=find, m=messages, s=settings
  useEffect(() => {
    if (phase.type !== "phone-home") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "f") { e.preventDefault(); setPhaseOverride({ type: "find-app" }); }
      else if (e.key === "m") { e.preventDefault(); setPhaseOverride({ type: "chat-app" }); }
      else if (e.key === "s") { e.preventDefault(); setPhaseOverride({ type: "settings-app" }); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase.type, setPhaseOverride]);

  // Enter key / tap on empty space → rush toward arrow target or chat with closest NPC
  const showArrowRef = useRef(false);
  const hasModalRef = useRef(false);
  const tutorialCompleteRef = useRef(false);
  tutorialCompleteRef.current = game.state.tutorialComplete;

  const needsPocketHintRef = useRef(false);
  needsPocketHintRef.current = game.state.npcSpoken && !game.state.tutorialComplete && !game.state.phaseOverride;

  const trinketArrowRef = useRef(false);
  trinketArrowRef.current = phase.type === "exploring" || phase.type === "between-parts";

  const chatWithClosestNpc = useCallback((): boolean => {
    // Don't fire if pocket hint is showing (player should open phone first)
    if (needsPocketHintRef.current) return false;
    const player = playerScreenPos.current;
    if (!player.visible) return false;
    const npcs: { id: string; pos: ScreenPos }[] = [
      { id: "ryan", pos: npcScreenPos.current },
      { id: "myco", pos: mycoScreenPos.current },
      { id: "ember", pos: emberScreenPos.current },
      { id: "sprout", pos: sproutScreenPos.current },
    ];
    let closest: string | null = null;
    let minDist = Infinity;
    // Any visible NPC on screen is a valid target
    for (const { id, pos } of npcs) {
      if (!pos.visible) continue;
      const dx = pos.x - player.x;
      const dy = pos.y - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < minDist) {
        minDist = dist;
        closest = id;
      }
    }
    if (closest) {
      handleGameNpcClick(closest);
      return true;
    }
    return false;
  }, [handleGameNpcClick]);

  // Enter key — priority-based interaction with the latest interactive element on screen
  // 1. Modals (speech bubbles, cutscenes) handle their own Enter
  // 2. Trinket nearby (within pickup range) → collect
  // 3. Arrow showing → rush toward target
  // 4. Visible NPC nearby → chat
  // 5. Nothing on screen → open phone
  const ENTER_PICKUP_DIST = 5; // world units — generous so Enter works after rush stops at ~2u
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code !== "Enter") return;
      if (hasModalRef.current) return; // modals handle their own Enter

      const dist = trinketTracker.current.distance;

      // Trinket phase: pick up if close, rush if far, skip delay if not spawned
      if (trinketArrowRef.current) {
        if (dist > 0 && dist < ENTER_PICKUP_DIST) {
          rushMode.current = 0;
          collectPart();
        } else if (dist > 0) {
          handleRush();
        }
        // dist === 0: World's listener handles spawning the trinket
        return;
      }

      // Find-NPC arrow → rush if arrow is visible, chat if close enough
      if (showArrowRef.current) {
        if (trinketTracker.current.showArrow) {
          handleRush();
          return;
        }
        // Arrow hidden = close to target NPC, fall through to chat
      }

      // Chat with closest visible NPC, or open phone as fallback
      if (tutorialCompleteRef.current) {
        if (!chatWithClosestNpc()) {
          togglePocket();
        }
      }
    };
    const onClick = (e: MouseEvent) => {
      // Only trigger on clicks that hit the canvas (empty space), not UI elements
      // Skip if rushMode already set by a 3D object click (e.g. bot parts)
      if (e.target instanceof HTMLCanvasElement && showArrowRef.current && !hasModalRef.current && rushMode.current === 0) {
        handleRush();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, [handleRush, collectPart, togglePocket, chatWithClosestNpc]);

  // Derive flags for World component
  const part1CutsceneDone = game.state.partsCollected >= 1 && phase.type !== "part1-cutscene";
  const showArrow =
    phase.type === "exploring" ||
    phase.type === "between-parts" ||
    ((findTargetNpcId !== null || readyToDance) && phase.type === "free-play");
  const needsPocketHint = game.state.npcSpoken && !game.state.tutorialComplete && !game.state.phaseOverride;

  // Disable WASD movement while any modal/overlay is open
  const hasModal =
    !!game.state.phaseOverride ||
    pocketOpen ||
    !!chatNpcId ||
    !!chatResponse ||
    chatLoading ||
    showOptIn ||
    !!showChatInfo ||
    showSupportForm ||
    showPlayAgainModal ||
    showNpcIntro ||
    showPhoneHint ||
    !!moodCheckNpcId ||
    zoomIn;
  inputDisabled.current = hasModal;
  showArrowRef.current = showArrow;
  hasModalRef.current = hasModal;

  return (
    <div style={{ width: "100vw", height: "100vh", background: "#ffffff" }}>
      <StartupNotification onOpenSettings={() => setPhaseOverride({ type: "settings-app" })} />
      <Canvas
        shadows={{ type: THREE.BasicShadowMap }}
        frameloop={phase.type === "dancing" ? "never" : "always"}
        camera={{ position: [0, 8, 12], fov: 50 }}
        // The hold that opens the interaction wheel (ADR-0015) happens *here*, on the
        // canvas, not on the wheel — which does not exist until the hold completes. So
        // the callout suppression belongs here too: putting it on the wheel let iOS run
        // its own long-press first, and Safari answered a hold on an NPC with the text
        // selection loupe and a Copy / Look Up / Translate bar. Scoped to the canvas so
        // chat and the rest of the DOM stay selectable.
        style={{
          width: "100%",
          height: "100%",
          touchAction: "none",
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTouchCallout: "none",
        }}
      >
        <World
          onPart1Pickup={handlePart1Pickup}
          onPart2Pickup={handlePart2Pickup}
          part1CutsceneDone={part1CutsceneDone}
          inputDir={inputDir}
          rushMode={rushMode}
          rushTarget={rushTarget}
          trinketTracker={trinketTracker}
          showNpc={game.state.assembled && phase.type !== "assembly-cutscene" && phase.type !== "assembly-reveal"}
          npcRelaxing={game.state.npcRelaxing}
          // The wheel's hold ends in a click R3F fires anyway; without this guard the
          // NPC opens chat behind the wheel on both a selection and a cancel.
          onNpcClick={() => { if (wheel.consumeClick()) return; handleNpcClick(); }}
          npcWheelHandlers={wheel.handlers}
          bumpRequest={bumpRequest}
          bumpAvailability={bumpAvailability}
          onNpcWalkAway={handleNpcWalkAway}
          onNpcApproach={handleNpcApproach}
          cameraOffset={cameraOffset}
          cameraLookAtOffset={cameraLookAtOffset}
          hidePlayer={zoomIn}
          npcScreenPos={npcScreenPos}
          playerScreenPos={playerScreenPos}
          showGameNpcs={game.state.tutorialComplete}
          onMycoClick={() => handleGameNpcClick("myco")}
          onEmberClick={() => handleGameNpcClick("ember")}
          onSproutClick={() => handleGameNpcClick("sprout")}
          mycoScreenPos={mycoScreenPos}
          emberScreenPos={emberScreenPos}
          sproutScreenPos={sproutScreenPos}
          mycoAsleep={mycoAsleep}
          emberAsleep={emberAsleep}
          sproutAsleep={sproutAsleep}
          findTargetNpcId={findTargetNpcId ?? (readyToDance && phase.type === "free-play" ? "dance-floor" : null)}
          danceFloor={gather.asked ? { gather, there: cameEarlier, onArrive: readyToDance && phase.type === "free-play" && findTargetNpcId === null ? startDancing : null } : null}
          npcTalking={hasModal}
          partsCollected={game.state.partsCollected}
          initialPlayerPos={savedPlayerPos}
          playerWorldPos={playerWorldPos}
          bodyShapes={bodyShapes}
          playerAnimController={playerAnimController}
        />
      </Canvas>

      <VirtualJoystick inputDir={inputDir} />
      <PocketButton onClick={togglePocket} pulse={needsPocketHint} />
      <WheelButton onOpen={openWheelSticky} />
      <PocketHint show={needsPocketHint} />

      <EmotePanel
        emotes={getEmotes("player")}
        onPlay={handlePlayEmote}
        open={showEmotePanel}
        onToggle={() => setShowEmotePanel(v => !v)}
        onClose={() => setShowEmotePanel(false)}
      />

      {wheel.state.mode !== "closed" && (
        <InteractionWheel
          items={wheelItems}
          originX={wheel.state.originX}
          originY={wheel.state.originY}
          activeIndex={wheel.state.activeIndex}
          mode={wheel.state.mode}
          onPick={wheel.select}
          onDismiss={wheel.close}
          showKeyHints={wheel.state.pointerType !== "touch"}
        />
      )}

      {showArrow && (
        <TrinketArrow tracker={trinketTracker} onRush={handleRush} />
      )}

      {/* Part 1 pickup cutscene */}
      {phase.type === "part1-cutscene" && (
        <PickupCutscene onDismiss={() => { console.log("[app] part1 cutscene dismissed"); clearOverride(); }} />
      )}

      {/* Assembly drag-to-fit cutscene */}
      {phase.type === "assembly-cutscene" && (
        <AssemblyCutscene onComplete={handleAssemblyComplete} />
      )}

      {/* Assembly reveal: "they fit!" → "it's a ..." */}
      {phase.type === "assembly-reveal" && (
        <AssemblyReveal
          step={phase.step}
          onStepChange={(step) =>
            setPhaseOverride({ type: "assembly-reveal", step })
          }
          onDone={handleAssemblyRevealDone}
        />
      )}

      {/* NPC intro after assembly — mood check then phone hint */}
      {showNpcIntro && !showPhoneHint && (
        <MoodSlider
          speakerScreenPos={npcScreenPos}
          playerScreenPos={playerScreenPos}
          greeting="I'm NPC Ryan - how are you today?"
          npcId="ryan"
          skipAsk
          isIntro
          onShowCustomize={() => setShowCustomizeMood(true)}
          onDone={() => {
            const prefs = getPreferences();
            if (prefs.useHaiku) {
              setShowNpcIntro(false);
              game.markNpcSpoken();
              setTimeout(() => npcWalkAway(false), 1000);
            } else {
              setShowPhoneHint(true);
            }
          }}
          onPlayGame={() => {
            setShowNpcIntro(false);
            completeIntro();
            setSelectedNpcId("ryan");
            setPhaseOverride({ type: "game-invite", npcId: "ryan" });
          }}
          onLearnDance={askToDance}
        />
      )}
      {showPhoneHint && (
        <SpeechBubble
          text="well hey - I'm in your phone if you ever want to chat, play a game, or learn to square dance"
          onDismiss={() => {
            setShowPhoneHint(false);
            setShowNpcIntro(false);
            game.markNpcSpoken();
            setTimeout(() => npcWalkAway(false), 1000);
          }}
          speakerScreenPos={npcScreenPos}
        />
      )}

      {/* Daily mood check — any NPC asks before chat starts */}
      {moodCheckNpcId && (
        <MoodSlider
          speakerScreenPos={
            moodCheckNpcId === "myco" ? mycoScreenPos :
            moodCheckNpcId === "ember" ? emberScreenPos :
            moodCheckNpcId === "sprout" ? sproutScreenPos :
            npcScreenPos
          }
          playerScreenPos={playerScreenPos}
          greeting={getNpcById(moodCheckNpcId)?.personality.greeting ?? "hey"}
          npcId={moodCheckNpcId}
          onShowCustomize={() => setShowCustomizeMood(true)}
          onDone={() => {
            const npcId = moodCheckNpcId;
            setMoodCheckNpcId(null);
            // Now proceed to normal chat flow
            const prefs = getPreferences();
            if (!prefs.optInShown) {
              setPendingChatNpcId(npcId);
              setShowOptIn(true);
            } else {
              setChatNpcId(npcId);
            }
          }}
          onPlayGame={() => {
            const npcId = moodCheckNpcId;
            setMoodCheckNpcId(null);
            setSelectedNpcId(npcId);
            setPhaseOverride({ type: "game-invite", npcId });
          }}
          onLearnDance={moodCheckNpcId === "ryan" ? askToDance : undefined}
        />
      )}

      {phase.type === "npc-bye" && (
        <SpeechBubble
          text="alrighty, maybe later :)"
          onDismiss={handleNpcByeDismiss}
          speakerScreenPos={npcScreenPos}
          autoClose={3500}
        />
      )}

      {/* Board creation — inside phone (kept for potential future use) */}
      {phase.type === "board-creation" && (
        <>
          <PhoneOverlay mode="app" onClose={() => {
            if (game.state.tutorialComplete) clearOverride(); else npcWalkAway(true);
          }}>
            <BoardCreator
              boardSize={2}
              onBoardSaved={(board) => {
                game.saveBoard(board);
                setPhaseOverride({ type: "opponents-list" });
              }}
              onCancel={() => npcWalkAway(true)}
            />
          </PhoneOverlay>
          <SpeechBubble
            text="make a path for your bot — set some traps too!"
            onDismiss={() => {}}
            inModal
          />
        </>
      )}

      {/* Opponents list */}
      {phase.type === "opponents-list" && (
        <PhoneOverlay mode="app" onClose={() => {
          if (game.state.tutorialComplete) clearOverride(); else npcWalkAway(true);
        }}>
          <OpponentsList onPlay={handlePlayOpponent} />
        </PhoneOverlay>
      )}

      {/* Game selection */}
      {/* NPC responds to "let's play a game" — speech bubble + player choices */}
      {phase.type === "game-invite" && (() => {
        const inviteNpc = getNpcById(phase.npcId);
        const npcPos = phase.npcId === "myco" ? mycoScreenPos :
          phase.npcId === "ember" ? emberScreenPos :
          phase.npcId === "sprout" ? sproutScreenPos : npcScreenPos;
        return (
          <>
            <SpeechBubble
              text={inviteNpc?.personality.gameInviteResponse ?? "which game?"}
              onDismiss={() => {}}
              speakerScreenPos={npcPos}
            />
            <ChoiceBubble
              speakerScreenPos={playerScreenPos}
              defaultIndex={1}
              choices={[
                ...(inviteNpc?.games?.["spaces-game"] !== undefined || !inviteNpc?.games ? [{
                  label: "Spaces Game",
                  action: () => setPhaseOverride({ type: "game-accept", npcId: phase.npcId, playerChose: "spaces-game" as const }),
                }] : []),
                ...(inviteNpc?.games?.["kings-cooking"] ? [{
                  label: "King's Cooking",
                  action: () => setPhaseOverride({ type: "game-accept", npcId: phase.npcId, playerChose: "kings-cooking" as const }),
                }] : []),
                {
                  label: `You choose, ${inviteNpc?.displayName ?? "friend"}`,
                  action: () => setPhaseOverride({ type: "game-accept", npcId: phase.npcId, playerChose: "npc-choice" as const }),
                },
              ]}
            />
          </>
        );
      })()}

      {/* NPC pre-game text — dismiss launches the game directly */}
      {phase.type === "game-accept" && (() => {
        const acceptNpc = getNpcById(phase.npcId);
        const npcPos = phase.npcId === "myco" ? mycoScreenPos :
          phase.npcId === "ember" ? emberScreenPos :
          phase.npcId === "sprout" ? sproutScreenPos : npcScreenPos;
        return gameAcceptText ? (
          <SpeechBubble
            text={gameAcceptText}
            onDismiss={() => {
              const npc = getNpcById(phase.npcId);
              if (!npc) return;
              setSelectedNpcId(phase.npcId);
              setPlayingGameNpcId(phase.npcId);
              setGameAcceptText(null);
              try {
                localStorage.setItem("townage-playing-npc", phase.npcId);
                if (playerWorldPos.current) {
                  localStorage.setItem("townage-player-pos", JSON.stringify(playerWorldPos.current));
                }
              } catch {}
              if (phase.playerChose === "kings-cooking") {
                launchKingsChess(npc);
              } else {
                launchGame(npc);
              }
              enterLaunchingGame();
            }}
            speakerScreenPos={npcPos}
          />
        ) : (
          <SpeechBubble
            text={`${acceptNpc?.emoji ?? ""} ...`}
            onDismiss={() => {}}
            speakerScreenPos={npcPos}
          />
        );
      })()}

      {phase.type === "game-select" && (
        <PhoneOverlay mode="app" onClose={() => {
          if (game.state.tutorialComplete) clearOverride(); else npcWalkAway(true);
        }}>
          <GameSelect
            npcName={getNpcById(selectedNpcId)?.displayName ?? selectedNpcId}
            games={getNpcById(selectedNpcId)?.games}
            onSelect={handleGameSelect}
            onBack={handleGameSelectBack}
          />
        </PhoneOverlay>
      )}

      {/* Phone homescreen in free-play */}
      {phase.type === "phone-home" && (
        <PhoneOverlay
          onFindClick={() => {
            setPhaseOverride({ type: "find-app" });
          }}
          onChatClick={() => {
            setPhaseOverride({ type: "chat-app" });
          }}
          onSettingsClick={() => {
            setPhaseOverride({ type: "settings-app" });
          }}
          onTownReportClick={() => {
            setPhaseOverride({ type: "town-report" });
          }}
          onGamesClick={() => {
            setPhaseOverride({ type: "games-app" });
          }}
          onDanceClick={() => {
            setPhaseOverride({ type: "dance-app" });
          }}
          onClose={() => clearOverride()}
          chatUnreadCount={unreadCount}
        />
      )}

      {/* Games app */}
      {phase.type === "games-app" && (
        <PhoneOverlay mode="app" onClose={() => clearOverride()}>
          <GamesApp onBack={() => setPhaseOverride({ type: "phone-home" })} />
        </PhoneOverlay>
      )}

      {/* Square dance: who's coming, and the dance card */}
      {phase.type === "dance-app" && (
        <PhoneOverlay mode="app" onClose={() => clearOverride()}>
          <DanceApp
            gather={gather}
            card={danceCard}
            onGather={keepGather}
            onCard={keepCard}
            onFindRyan={() => handleFind("ryan")}
            onGo={() => { setFindTargetNpcId(null); clearOverride(); }}
            onBack={() => setPhaseOverride({ type: "phone-home" })}
          />
        </PhoneOverlay>
      )}
      {phase.type === "dance-invite" && (
        <SpeechBubble text={INVITE} onDismiss={() => setPhaseOverride({ type: "dance-app" })} speakerScreenPos={npcScreenPos} />
      )}
      {phase.type === "dancing" && (
        <Suspense fallback={<div role="status" style={{ position: "fixed", inset: 0, zIndex: 30, display: "grid", placeItems: "center", background: "#fff", color: "#333" }}>Tuning up…</div>}>
          <LearnScene onLeave={stopDancing} />
        </Suspense>
      )}

      {/* Find app */}
      {phase.type === "find-app" && (
        <PhoneOverlay mode="app" onClose={() => clearOverride()}>
          <FindApp
            onFind={handleFind}
            onClose={() => clearOverride()}
            onShowRank={(npcId) => setPhaseOverride({ type: "rank-detail", npcId, from: "find-app" })}
          />
        </PhoneOverlay>
      )}

      {/* Rank detail */}
      {phase.type === "rank-detail" && (
        <PhoneOverlay mode="app" onClose={() => clearOverride()}>
          <RankDetail
            npcId={phase.npcId}
            onBack={() => setPhaseOverride({ type: phase.from ?? "find-app" })}
            onFind={() => {
              setFindTargetNpcId(phase.npcId);
              clearOverride();
            }}
            onOpenBodyEditor={() => setBodyEditorSubject(phase.npcId)}
          />
        </PhoneOverlay>
      )}

      {/* Chat app */}
      {phase.type === "chat-app" && (
        <PhoneOverlay mode="app" onClose={() => clearOverride()}>
          <ChatApp
            onClose={() => clearOverride()}
            onUnreadChange={() => setUnreadCount(getTotalUnreadCount())}
          />
        </PhoneOverlay>
      )}

      {/* Settings app */}
      {phase.type === "settings-app" && (
        <PhoneOverlay mode="app" onClose={() => clearOverride()}>
          <SettingsApp onClose={() => clearOverride()} onOpenBodyEditor={() => setBodyEditorSubject("player")} />
        </PhoneOverlay>
      )}

      {/* Town report */}
      {phase.type === "town-report" && (
        <PhoneOverlay mode="app" onClose={() => clearOverride()}>
          <TownReport
            onBack={() => setPhaseOverride({ type: "phone-home" })}
            onShowRank={(npcId) => setPhaseOverride({ type: "rank-detail", npcId, from: "town-report" })}
          />
        </PhoneOverlay>
      )}

      {/* NPC chat bubble — player choosing what to say */}
      {chatNpcId && (
        <NpcChatBubble
          playerScreenPos={playerScreenPos}
          onSend={(message) => { void handleChatSend(message); }}
          onClose={chatContinue ? handleChatClose : () => { setChatNpcId(null); setChatRespondingNpcId(null); setChatResponse(null); }}
          onPlayGame={() => {
            const npcId = chatNpcId;
            setChatNpcId(null);
            setChatResponse(null);
            setChatRespondingNpcId(null);
            setChatContinue(false);
            setSelectedNpcId(npcId);
            setPhaseOverride({ type: "game-invite", npcId });
          }}
          onLearnDance={chatNpcId === "ryan" && !askingPlayerName ? askToDance : undefined}
          continueMode={chatContinue}
        />
      )}

      {/* NPC typing indicator */}
      {chatLoading && chatRespondingNpcId && (
        <SpeechBubble
          loading
          onDismiss={() => {}}
          speakerScreenPos={
            chatRespondingNpcId === "myco" ? mycoScreenPos :
            chatRespondingNpcId === "ember" ? emberScreenPos :
            chatRespondingNpcId === "sprout" ? sproutScreenPos :
            npcScreenPos
          }
        />
      )}

      {/* NPC chat response */}
      {chatResponse && chatRespondingNpcId && !chatLoading && (
        <>
          <SpeechBubble
            text={chatResponse.text}
            onDismiss={chatContinue ? handleChatClose : dismissChatResponse}
            speakerScreenPos={
              chatRespondingNpcId === "myco" ? mycoScreenPos :
              chatRespondingNpcId === "ember" ? emberScreenPos :
              chatRespondingNpcId === "sprout" ? sproutScreenPos :
              npcScreenPos
            }
          />
          {chatResponse.isSeen && (
            <button
              onClick={() => setShowChatInfo("unavailable")}
              style={{
                position: "fixed",
                bottom: 80,
                right: 24,
                background: "#1a1a2e",
                border: "1px solid #2a2a3e",
                borderRadius: 20,
                padding: "8px 16px",
                color: "#6a4c93",
                fontSize: 13,
                cursor: "pointer",
                zIndex: 25,
              }}
            >
              (?) what happened
            </button>
          )}
        </>
      )}

      {/* Play again modal — shown after post-game commentary, lets player jump to any NPC */}
      {showPlayAgainModal && (
        <PlayAgainModal
          npcs={NPC_CONFIGS.filter((n) => n.games && Object.keys(n.games).length > 0)}
          onSelectNpc={handlePlayAgainSelect}
          onClose={handlePlayAgainClose}
        />
      )}

      {/* Chat opt-in modal */}
      {showOptIn && (
        <ChatOptInModal
          onAccept={handleOptInAccept}
          onDecline={handleOptInDecline}
        />
      )}

      {/* Chat info modal */}
      {showChatInfo && (
        <ChatInfoModal
          mode={showChatInfo}
          onClose={() => setShowChatInfo(null)}
        />
      )}

      {/* Support form (escalation from NPC Ryan) */}
      {showSupportForm && (
        <SupportForm
          npcScreenPos={npcScreenPos}
          onClose={() => setShowSupportForm(false)}
        />
      )}

      {/* Mood response customization modal */}
      {showCustomizeMood && (
        <MoodResponsesModal onClose={() => setShowCustomizeMood(false)} />
      )}

      {/* Launching game — navigating to spaces-game */}
      {phase.type === "launching-game" && (
        <PhoneOverlay mode="app" onClose={() => clearOverride()}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "100%",
              gap: 16,
              padding: 24,
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                border: "3px solid #6a4c93",
                borderTop: "3px solid transparent",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
              }}
            />
            <p style={{ color: "#9b59b6", fontSize: 14, fontWeight: 600 }}>
              loading game...
            </p>
          </div>
        </PhoneOverlay>
      )}

      {/* NPC commentary on game results */}
      {phase.type === "npc-commentary" && (
        <SpeechBubble
          text={npcDialogue ?? getNpcById(selectedNpcId)?.personality.greeting ?? "good game!"}
          onDismiss={handleCommentaryDismiss}
          speakerScreenPos={npcScreenPos}
        />
      )}

      {/* Pocket view */}
      {pocketOpen && (
        <PocketView
          onClose={() => setPocketOpen(false)}
          inventory={inventory}
          onPhoneClick={undefined}
        />
      )}

      {/* Body editor — full-screen modal, above everything */}
      {bodyEditorSubject !== null && (
        <BodyEditorModal
          subjectId={bodyEditorSubject}
          onClose={() => setBodyEditorSubject(null)}
          onShapeChange={handleShapeChange}
        />
      )}

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// ---- Inline components for now, will extract if they grow ----

function AssemblyReveal({
  step,
  onStepChange,
  onDone,
}: {
  step: "they-fit" | "its-a-bot" | "npc-speech";
  onStepChange: (step: "they-fit" | "its-a-bot" | "npc-speech") => void;
  onDone: () => void;
}) {
  const [visible, setVisible] = React.useState(false);
  const [clickable, setClickable] = React.useState(false);

  React.useEffect(() => {
    const t = setTimeout(() => setVisible(true), 100);
    return () => clearTimeout(t);
  }, []);

  // "they-fit": wait for click (enable clicks after brief settle)
  // "its-a-bot": ignore clicks, auto-advance after 2s
  // "npc-speech": ignore clicks for 1s, then clickable
  React.useEffect(() => {
    setClickable(false);
    const t =
      step === "they-fit" ? setTimeout(() => setClickable(true), 400)
      : step === "its-a-bot" ? setTimeout(() => onStepChange("npc-speech"), 1200)
      : setTimeout(() => setClickable(true), 1000); // "npc-speech"
    return () => clearTimeout(t);
  }, [step, onStepChange]);

  const advance = React.useCallback(() => {
    if (!clickable) return;
    if (step === "they-fit") {
      onStepChange("its-a-bot");
    } else if (step === "npc-speech") {
      onDone();
    }
  }, [clickable, step, onStepChange, onDone]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === "Enter") advance();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance]);

  const handleClick = () => advance();

  return (
    <div
      onClick={handleClick}
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0, 0, 0, 0.7)",
        cursor: clickable ? "pointer" : "default",
        opacity: visible ? 1 : 0,
        transition: "opacity 0.1s linear",
        zIndex: 10,
      }}
    >
      {/* Assembled bot parts with glow */}
      <div style={{ display: "flex", gap: 2, marginBottom: 32 }}>
        <div
          style={{
            width: 36,
            height: 28,
            background: "#889099",
            borderRadius: 3,
            transform: "rotate(6deg)",
          }}
        />
        <div
          style={{
            width: 36,
            height: 28,
            background: "#889099",
            borderRadius: 3,
            transform: "rotate(-4deg)",
            boxShadow: "0 0 30px rgba(140, 80, 200, 0.6)",
          }}
        />
      </div>

      <p
        style={{
          color: "#d0d0d0",
          fontSize: 24,
          letterSpacing: 1.5,
          textAlign: "center",
          padding: "0 20px",
          transition: "opacity 0.4s",
        }}
      >
        {step === "they-fit" ? "they fit!" : "it's a ..."}
      </p>

      {/* NPC speech bubble overlaid on top — offset left, tail points left */}
      {step === "npc-speech" && (
        <div
          style={{
            position: "absolute",
            top: "30%",
            left: 24,
            maxWidth: 320,
            padding: "18px 28px",
            background: "#fff",
            border: "3px solid #222",
            borderRadius: 20,
            zIndex: 20,
          }}
        >
          {/* Tail pointing left */}
          <div
            style={{
              position: "absolute",
              left: -18,
              top: "50%",
              transform: "translateY(-50%)",
              width: 0,
              height: 0,
              borderTop: "12px solid transparent",
              borderBottom: "12px solid transparent",
              borderRight: "18px solid #222",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: -13,
              top: "50%",
              transform: "translateY(-50%)",
              width: 0,
              height: 0,
              borderTop: "10px solid transparent",
              borderBottom: "10px solid transparent",
              borderRight: "15px solid #fff",
            }}
          />
          <p style={{ color: "#222", fontSize: 16, lineHeight: 1.5 }}>
            hey - that's a nice find! those little bots have a pretty cool game they can play... someday we'll get it built in here...
          </p>
        </div>
      )}
    </div>
  );
}

function PocketHint({ show }: { show: boolean }) {
  const [isTouch] = React.useState(() => "ontouchstart" in window || navigator.maxTouchPoints > 0);

  if (!show) return null;

  return (
    <p
      style={{
        position: "fixed",
        bottom: isTouch ? 104 : 24,
        left: "50%",
        transform: "translateX(-50%)",
        color: "#6a4c93",
        fontSize: 14,
        letterSpacing: 0.5,
        zIndex: 5,
        opacity: 0.8,
        animation: "pocket-pulse 1s ease-in-out infinite",
        whiteSpace: "nowrap",
      }}
    >
      {isTouch ? "tap the E button to open your phone" : "press E to check your pockets"}
    </p>
  );
}
