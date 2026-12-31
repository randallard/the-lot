import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { debugConsole } from "./debug-console.ts";
import { DanceDebugScene } from "./dance/DanceDebugScene.tsx";
import { danceSceneFigure } from "./dance/dance-route.ts";
import { DanceReviewScene } from "./dance/DanceReviewScene.tsx";
import { reviewSceneCell } from "./dance/review-route.ts";
import { Review2Scene } from "./dance/Review2Scene.tsx";
import { review2Target } from "./dance/review2-route.ts";
import { SolveFourScene } from "./dance/SolveFourScene.tsx";
import { solveFourCast } from "./dance/solve4-route.ts";
import { JudgeScene } from "./dance/JudgeScene.tsx";
import { LiveScene } from "./dance/LiveScene.tsx";
import { SquaresScene } from "./dance/SquaresScene.tsx";
import { TimeScene } from "./dance/TimeScene.tsx";
import { LearnScene } from "./learn/when-asked.ts";
import { KeyScene } from "./key/KeyFinder.tsx";
import { BenchScene } from "./music/BenchScene.tsx";
import { BeatTestScene } from "./music/BeatTestScene.tsx";
import { TimingScene } from "./timing/TimingScene.tsx";
import { VoiceTestScene } from "./voice/VoiceTestScene.tsx";

// The M4 dance debug scene and the pose review are chosen here rather than inside App,
// because App calls hooks on its first line and an early return there would break the
// rules of hooks. Keeping the branch at the mount point also guarantees neither debug
// scene can touch the game's state machine.
//
// `#review` is checked first only because the two patterns are disjoint and something has
// to go first; neither hash can match the other's parser. `#review2` (the posing screen) is
// disjoint from both for the same reason.
// `#voice-test` (10-29): the spoken-call latency test, no floor.
// `#judge` (12-28): made-up couples for Ryan to judge, dev server only.
const judge = import.meta.env.DEV && window.location.hash === "#judge";
// `#time` (12-28): how long this device takes over couples nobody has solved, dev server only.
const timing = import.meta.env.DEV && window.location.hash === "#time";
// `#live` (12-28): dancers nobody has solved, arriving on the floor.
const live = window.location.hash === "#live";
// `#squares` (12-28): one to five squares of eight.
const squares = window.location.hash === "#squares";
// `#beat-test` (12-29): is a call still heard over music?
// `#music` (12-29): make a tune for the squares.
const music = window.location.hash === "#music";
// `#key` (12-29): which key somebody's voice sits in.
const findKey = window.location.hash === "#key";
// `#timing` (12-30): when to start saying a call, with music and no dancers.
const practice = window.location.hash === "#timing";
// `#learn` (12-30): dance it yourself, with your thumbs for hands.
const learn = window.location.hash === "#learn";
const beatTest = window.location.hash === "#beat-test";
const voiceTest = window.location.hash === "#voice-test";
const solveFour = solveFourCast(window.location.hash);
const pose = review2Target(window.location.hash);
const reviewCell = reviewSceneCell(window.location.hash);
const danceFigure = reviewCell === null ? danceSceneFigure(window.location.hash) : null;

const root = document.getElementById("root");
if (root === null) throw new Error("index.html has no #root");

await debugConsole();
createRoot(root).render(
  <StrictMode>
    {judge ? (
      <JudgeScene />
    ) : timing ? (
      <TimeScene />
    ) : squares ? (
      <SquaresScene />
    ) : live ? (
      <LiveScene />
    ) : music ? (
      <BenchScene />
    ) : practice ? (
      <TimingScene />
    ) : learn ? (
      <Suspense><LearnScene /></Suspense>
    ) : findKey ? (
      <KeyScene />
    ) : beatTest ? (
      <BeatTestScene />
    ) : voiceTest ? (
      <VoiceTestScene />
    ) : solveFour !== null ? (
      <SolveFourScene cast={solveFour} />
    ) : pose !== null ? (
      <Review2Scene initialTarget={pose} />
    ) : reviewCell !== null ? (
      <DanceReviewScene initialCell={reviewCell} />
    ) : danceFigure === null ? (
      <App />
    ) : (
      <DanceDebugScene initialFigure={danceFigure} />
    )}
  </StrictMode>
);
