/** 🧪 When it's best to start saying a call, from its name and how well dancers know it. */
import type { SquareCall } from "square-one";
import { saying } from "../dance/called";
import { levelOf } from "../levels/levels";
import { momentFor, wordsOn, type Moment } from "./timing";

export const momentOf = (call: SquareCall): Moment & { /** Beats to say it in. */ readonly words: number } => {
  const words = wordsOn(saying(call));
  return { ...momentFor({ words, hard: levelOf(call.call) === "plus" }), words: words.length };
};
