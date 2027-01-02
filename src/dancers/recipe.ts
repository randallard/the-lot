/**
 * 🧪 Making a dancer (2026-12-31, exploratory). Ryan, 12-30: *"dancer creation like we have character creation in the lot"*, for *"fun
 * characters - no name yet - either part but have it settable per character"*. What's kept is what was picked, and the body is worked out
 * from that, so a better body later is everybody's.
 */
import { NPC_BODY_CENTER_Y, NPC_DEFAULTS, type CharacterBodyShape } from "../services/body-shapes";
import type { CharacterEyes, EyeShape } from "../services/eye-shapes";
import { COLORS } from "../dance/set-colors";

export const PARTS = ["boy", "girl", "either"] as const;
export type Part = (typeof PARTS)[number];
export const HEADS = ["round", "gem", "diamond", "wedge"] as const;
export type Head = (typeof HEADS)[number];
export const EYES = ["dots", "wide", "oval", "rectangle", "sleepy", "sly", "droopy"] as const;
export type Eye = (typeof EYES)[number];

/** `tall`, `wide`, `arms` and `size` (of the head) are how far along their sliders they are, 0 to 1. */
export interface Recipe {
  readonly tall: number;
  readonly wide: number;
  readonly arms: number;
  readonly size: number;
  readonly head: Head;
  readonly cut: boolean;
  readonly eye: Eye;
  readonly iris: string;
  readonly color: string;
}
export interface Mine extends Recipe { readonly id: number; readonly part: Part }

export const SWATCHES = [...COLORS, "#d65f8e", "#2f3e8f", "#e0b400", "#6b7078"] as const;
/** None of them is NPC Ryan's purple: no dancer has his eyes (Ryan, 2027-01-01). */
export const IRISES = ["#1c2530", "#c47f17", "#3a6ea8", "#0f8a5f", "#8a5a1c", "#b03a5b"] as const;

/** As small and as big as the bodies every call's been danced with (`body-sample.ts`), in metres: feet to shoulders, and the body's radius. */
const TALL = [0.75, 1.43] as const;
const WIDE = [0.12, 0.33] as const;
const ARMS = [0.8, 1.25] as const;
const SIZE = [0.75, 1.35] as const;
const along = ([a, b]: readonly [number, number], u: number) => a + (b - a) * u;

/** How many sides a head has round and up, and which way round puts a flat one forward. */
const HEAD: Readonly<Record<Head, readonly [number, number]>> = { round: [32, 24], gem: [7, 5], diamond: [4, 2], wedge: [3, 3] };
const flat = { arcTop: 0, arcBottom: 0, arcLeft: 0, arcRight: 0, irisOffsetY: 0, rotation: 0 };
const corners = (n: number) => ({ cornerTL: n, cornerTR: n, cornerBL: n, cornerBR: n });
const EYE: Readonly<Record<Eye, { readonly apart: number; readonly is: Omit<EyeShape, "irisColor"> }>> = {
  dots: { apart: 0.2, is: { ...flat, ...corners(0.5), width: 0.13, height: 0.09, irisSize: 0.85, showWhite: false } },
  // Four arcs and no corners make a circle.
  wide: { apart: 0.2, is: { ...flat, ...corners(0), arcTop: 0.05, arcBottom: 0.05, arcLeft: 0.05, arcRight: 0.05, width: 0.12, height: 0.12, irisSize: 0.6, showWhite: true } },
  // The same on its side: each arc is as much of half its edge's own length as the circle's is, so it comes out a bit under half as big again.
  oval: { apart: 0.21, is: { ...flat, ...corners(0), arcTop: 0.031, arcBottom: 0.031, arcLeft: 0.052, arcRight: 0.052, width: 0.125, height: 0.075, irisSize: 0.9, showWhite: true } },
  rectangle: { apart: 0.21, is: { ...flat, ...corners(0), width: 0.165, height: 0.1, irisSize: 0.65, showWhite: true } },
  sleepy: { apart: 0.21, is: { ...flat, cornerTL: 0, cornerTR: 0, cornerBL: 1, cornerBR: 1, width: 0.17, height: 0.085, irisSize: 0.8, showWhite: true } },
  sly: { apart: 0.22, is: { ...flat, ...corners(0.5), width: 0.18, height: 0.09, irisSize: 0.75, showWhite: true, rotation: 16 } },
  droopy: { apart: 0.22, is: { ...flat, ...corners(0.5), width: 0.18, height: 0.09, irisSize: 0.75, showWhite: true, rotation: -16 } },
};

/** Eyes for a head `size` times the usual. */
export function eyesLike(style: Eye, iris: string, size: number, head: Head = "round"): CharacterEyes {
  const { apart, is } = EYE[style], pointed = head === "diamond" || head === "wedge";
  const eye: EyeShape = { ...is, irisColor: iris, width: is.width * size, height: is.height * size, arcTop: is.arcTop * size, arcBottom: is.arcBottom * size, arcLeft: is.arcLeft * size, arcRight: is.arcRight * size };
  return { ...NPC_DEFAULTS.eyes, positioning: { fromTopOfHead: pointed ? 0.5 : 0.4, separation: apart * size * (head === "round" ? 1 : 0.9) }, right: eye, left: eye };
}

export function shapeOf(r: Recipe): CharacterBodyShape {
  const radius = along(WIDE, r.wide);
  // A broad one can't be as short as a slim one: there has to be some body between the ends.
  const top = along([Math.max(TALL[0], NPC_BODY_CENTER_Y + radius + 0.05), TALL[1]], r.tall);
  const arms = along(ARMS, r.arms) * (top / 0.95), size = along(SIZE, r.size);
  const [round, up] = HEAD[r.head];
  return {
    ...NPC_DEFAULTS,
    bodyColor: r.color,
    head: { ...NPC_DEFAULTS.head, radius: 0.3 * size, widthSegments: round, heightSegments: up, rotation: [0, r.head === "round" ? 0 : 90 + 180 / round, 0], offsetY: 0.06 },
    body: { ...NPC_DEFAULTS.body, radius, height: 2 * (top - NPC_BODY_CENTER_Y - radius), capSegments: r.cut ? 2 : 8, radialSegments: r.cut ? 5 : 20 },
    forearm: { ...NPC_DEFAULTS.forearm, height: 0.24 * arms, radialSegments: r.cut ? 4 : 10 },
    layout: { ...NPC_DEFAULTS.layout, forearmXOffset: radius + 0.14, upperArmSpacing: Math.min(0.33, 0.26 * arms), headBodyGap: -0.1 },
    eyes: eyesLike(r.eye, r.iris, size, r.head),
  };
}

/** Somewhere to start from. The first is the usual size. */
export const USUAL: Recipe = { tall: 0.13, wide: 0.86, arms: 0.45, size: 0.5, head: "round", cut: false, eye: "wide", iris: "#8a5a1c", color: "#e2725b" };
export const LOOKS: readonly Recipe[] = [
  USUAL,
  { tall: 0.95, wide: 0.24, arms: 0.55, size: 0.75, head: "wedge", cut: true, eye: "dots", iris: "#1c2530", color: "#c98a2b" },
  { tall: 0, wide: 0.57, arms: 0.35, size: 1, head: "round", cut: false, eye: "dots", iris: "#1c2530", color: "#5f8f3e" },
  { tall: 0.52, wide: 0.48, arms: 0.45, size: 0.42, head: "gem", cut: true, eye: "sly", iris: "#c47f17", color: "#3f9a8a" },
  { tall: 0.6, wide: 1, arms: 0.65, size: 0.17, head: "round", cut: false, eye: "sleepy", iris: "#3a6ea8", color: "#3f68b4" },
  { tall: 0.15, wide: 0.19, arms: 0.65, size: 0.83, head: "diamond", cut: true, eye: "wide", iris: "#b03a5b", color: "#8d6bb0" },
];

/** Anybody at all, by `r`, which gives a number from 0 up to 1. */
export function surprise(r: () => number): Recipe {
  const any = <T,>(a: readonly [T, ...T[]] | readonly T[], or: T): T => a[Math.floor(r() * a.length)] ?? or;
  return { tall: r(), wide: r(), arms: r(), size: r(), head: any(HEADS, "round"), cut: r() < 0.5, eye: any(EYES, "dots"), iris: any(IRISES, IRISES[0]), color: any(SWATCHES, SWATCHES[0]) };
}
