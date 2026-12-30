/** 🧪 The searches of `ways.ts`, off the main thread, one after another. */
import { work, type WayReply, type WayRequest } from "./ways";

globalThis.addEventListener("message", ({ data: { id, ask } }: MessageEvent<WayRequest>) => { globalThis.postMessage({ id, answer: work(ask) } satisfies WayReply); });
