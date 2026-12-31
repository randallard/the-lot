/** 🧪 What NPC Ryan goes by while they call out loud (2026-12-30): when it's time to offer to learn their voice. Pure. */
import type { Said } from "../voice/calling-session";

/** Missed this many times on one call, it's likely the phone and not them. */
export const MISSES = 2;
/** What's been said and not taken since the last call that was, from `from` on in the log. */
export function missedSince(said: readonly Said[], from: number): readonly Said[] {
  const last = said.map(({ became }) => became.kind).lastIndexOf("taken");
  return said.slice(last + 1).filter(({ n }) => n >= from);
}
