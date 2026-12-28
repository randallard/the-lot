/** 🧪 {@link quickStarThru} off the main thread, one couple after another. Says it's ready once the library is in. */
import type { CharacterBodyShape } from "../services/body-shapes";
import type { BakedTrack } from "./baked-tracks";
import library from "./library/star-thru.json";
import { quickStarThru, readLibrary } from "./star-thru-quick";

export interface QuickRequest { readonly id: number; readonly shapes: readonly [CharacterBodyShape, CharacterBodyShape]; readonly iterations: number }
export interface QuickReply { readonly id: number; readonly bake: BakedTrack; readonly ok: boolean; /** Time on this couple, ms. */ readonly ms: number }
export type QuickMessage = "ready" | QuickReply;

const lib = readLibrary(library);
if (lib === null) throw new Error("the Star Thru library doesn't read");

globalThis.addEventListener("message", (e: MessageEvent<QuickRequest>) => {
  const t0 = performance.now();
  const { bake, ok } = quickStarThru(lib, e.data.shapes, e.data.iterations);
  globalThis.postMessage({ id: e.data.id, bake, ok, ms: performance.now() - t0 } satisfies QuickMessage);
});
globalThis.postMessage("ready" satisfies QuickMessage);
