/**
 * Every bake, all 8 MB of them. Apart from `baked-tracks.ts` so a worker that only solves doesn't load them (2026-12-28).
 */
import { isBakedTrack, type BakedTrack } from "./baked-tracks";

const files = import.meta.glob("./baked/*.json", { eager: true, import: "default" });

/** Every bake in `src/dance/baked/`. */
export const BAKED_TRACKS: readonly BakedTrack[] = Object.values(files).filter(isBakedTrack);
