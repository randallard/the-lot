/**
 * 🧪 How far ahead of the dancers a call is (2026-12-29), in beats: from when it was said to when they can start it. CALLERLAB's guidelines
 * give dancers a call 2 beats before they need it, 4 at most, and call more than one waiting "stacking". Pure.
 */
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
}
export const STANDING: Floor = { left: 0, waiting: 0, idle: true, home: true, beat: 0.5 };

export interface Lead {
  /** Beats, counted from when it was said. */
  readonly ahead: number;
  /** How many are waiting, with this one. */
  readonly waiting: number;
}
/**
 * For a call taken now, after `before` beats of others taken with it. It was said `ago` seconds ago, and the dancers have gone on
 * since then, if they were dancing.
 */
export const leadOf = (floor: Floor, before: { readonly calls: number; readonly beats: number }, ago: number): Lead => ({
  ahead: floor.left + before.beats + (floor.idle ? 0 : Math.max(0, ago) / floor.beat),
  waiting: floor.waiting + before.calls + (floor.idle ? 0 : 1),
});
export type Early = "no" | "early" | "stacked";
export const early = ({ ahead, waiting }: Lead): Early => (ahead <= FAR || waiting === 0 ? "no" : waiting >= STACKED ? "stacked" : "early");
