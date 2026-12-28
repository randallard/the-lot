import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { DanceDebugScene } from "./dance/DanceDebugScene.tsx";
import { danceSceneFigure } from "./dance/dance-route.ts";
import { DanceReviewScene } from "./dance/DanceReviewScene.tsx";
import { reviewSceneCell } from "./dance/review-route.ts";
import { Review2Scene } from "./dance/Review2Scene.tsx";
import { review2Target } from "./dance/review2-route.ts";
import { SolveFourScene } from "./dance/SolveFourScene.tsx";
import { solveFourCast } from "./dance/solve4-route.ts";
import { JudgeScene } from "./dance/JudgeScene.tsx";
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
const voiceTest = window.location.hash === "#voice-test";
const solveFour = solveFourCast(window.location.hash);
const pose = review2Target(window.location.hash);
const reviewCell = reviewSceneCell(window.location.hash);
const danceFigure = reviewCell === null ? danceSceneFigure(window.location.hash) : null;

const root = document.getElementById("root");
if (root === null) throw new Error("index.html has no #root");

createRoot(root).render(
  <StrictMode>
    {judge ? (
      <JudgeScene />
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
