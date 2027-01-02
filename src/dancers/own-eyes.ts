/**
 * 🧪 No dancer has NPC Ryan's eyes (2027-01-01). Ryan: *"i don't want any of their eyes to match npc ryans"*. He looks as the player used to, and
 * made-up dancers are mixed from the same five bodies as ever, the old player's among them, so one in five had his. The bodies stay as they
 * are, since the solved couples are numbered by them: only what's drawn changes.
 */
import { RYAN_LOOK, type CharacterBodyShape } from "../services/body-shapes";
import type { EyeShape } from "../services/eye-shapes";
import { alike } from "./color";
import { EYES, eyesLike, IRISES } from "./recipe";

const HIS = RYAN_LOOK.eyes.right;
const OUTLINE = ["cornerTL", "cornerTR", "cornerBL", "cornerBR", "arcTop", "arcBottom", "arcLeft", "arcRight"] as const;
/** His color, or near it, or his outline in any color. */
export const isHis = (eye: EyeShape): boolean => alike(eye.irisColor, HIS.irisColor) || OUTLINE.every((k) => eye[k] === HIS[k]);

/** The same body, with eyes of their own if they had his. Which ones goes by the body, so they're the same dancer every time. */
export function ownEyes(shape: CharacterBodyShape): CharacterBodyShape {
  const { eyes, head: { radius } } = shape;
  if (!isHis(eyes.right) && !(eyes.asymmetric && isHis(eyes.left))) return shape;
  const n = Math.floor(radius * 1e6), style = EYES[n % EYES.length] ?? "wide", iris = IRISES[Math.floor(n / EYES.length) % IRISES.length] ?? IRISES[0];
  return { ...shape, eyes: eyesLike(style, iris, radius / 0.3) };
}
