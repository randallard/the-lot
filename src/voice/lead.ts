/**
 * 🧪 How far ahead of the dancers a call is (2026-12-29), in beats: from when it was said to when they can start it. CALLERLAB's guidelines
 * give dancers a call 2 beats before they need it, 4 at most, and call more than one waiting "stacking". Pure.
 */
import type { Moment } from "../timing/timing";

/** Further ahead than this is early (beats), and this many waiting is too many. */
export const [FAR, STACKED] = [4, 2];

/** Where the dancers were when something was heard. */
export interface Floor {
  /** Beats until they've done everything they've been given. */
  readonly left: number;
  /** Calls they haven't started. */
  readonly waiting: number;
  /** Standing still, with nothing to do. */
  readonly idle: boolean;
  /** Standing still at home, where a caller gives the first few together. */
  readonly home: boolean;
  /** How long a beat lasts (s). */
  readonly beat: number;
  /** How far ahead of the end of what they're dancing the tall mark is, the beat to start saying the next call on. */
  readonly cue?: number;
  /** If they're idle, how long they have been (beats). */
  readonly stood?: number;
}
export const STANDING: Floor = { left: 0, waiting: 0, idle: true, home: true, beat: 0.5 };

export interface Lead {
  /** Beats, counted from when they started to say it: less than nothing if the dancers had already stopped. */
  readonly ahead: number;
  /** How many are waiting, with this one. */
  readonly waiting: number;
  /** The least and the most it can be ahead and be in time, going by the call (`timing/timing.ts`). */
  readonly least?: number;
  readonly most?: number;
}
/** A beat before the tall mark is in time as well. */
const EASY = 1;
/** How far the dancers have gone since. If they've stopped, that may only be because the phone took so long to write it down. */
const aheadOf = ({ idle, stood, beat }: Floor, ago: number): number => (!idle ? Math.max(0, ago) / beat : stood === undefined ? 0 : Math.max(0, ago) / beat - stood);
/**
 * For a call taken now, after `before` beats of others taken with it. They started to say it `ago` seconds ago, and the dancers have gone on
 * since then, if they were dancing. The tall mark leaves time for the phone to hear it, so a call said there's never too soon. Nor is one they
 * stood waiting for.
 */
export const leadOf = (floor: Floor, before: { readonly calls: number; readonly beats: number }, ago: number, moment?: Pick<Moment, "least" | "most">): Lead => ({
  ahead: floor.left + before.beats + aheadOf(floor, ago),
  waiting: floor.waiting + before.calls + (floor.idle && aheadOf(floor, ago) <= 0 ? 0 : 1),
  ...(moment === undefined ? {} : { least: moment.least, most: Math.max(moment.most, floor.cue === undefined ? 0 : floor.cue + EASY, floor.idle ? aheadOf(floor, ago) : 0) }),
});
export type Early = "no" | "early" | "stacked";
export const early = ({ ahead, waiting, most = 0 }: Lead): Early => (ahead <= Math.max(FAR, most) || waiting === 0 ? "no" : waiting >= STACKED ? "stacked" : "early");
/** Started in time for the dancers to go straight on: that earns a star. */
export const onTheBeat = ({ ahead, waiting, least, most }: Lead): boolean => waiting > 0 && least !== undefined && most !== undefined && ahead >= least && ahead <= most;
/** The same for a button, which is pressed when they'd start to say it. */
export const tappedOnTheBeat = ({ left, idle }: Floor, { least, most }: Pick<Moment, "least" | "most">): boolean => !idle && left >= least && left <= most;
/** Whether to light a button for it. From a beat before it's best, since nobody presses the moment it lights. */
export const timeFor = (floor: Floor, { least, best }: Moment): boolean => tappedOnTheBeat(floor, { least, most: best + 1 });
