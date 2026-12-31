/**
 * What an NPC is told, all of it written here (ADR-0082). The page says who's talking, how they're getting on, and what the player typed, and never what the NPC is to do.
 */
import { AVAILABLE_GAMES, getGameKnowledge } from "../../src/config/game-knowledge.js";
import type { NpcConfig } from "../../src/config/npcs.js";
import { SUPPORT_CONFIG } from "../../src/config/support.js";
import type { Asked } from "./read.js";

/**
 * Prompt suffix based on effective level.
 * Controls energy/warmth, NOT length — all levels stay short.
 */
export function enthusiasmPromptSuffix(level: number): string {
  const base = " Keep it short — a few words to a sentence, max two sentences. Mostly common vernacular, only lightly peppered with character personality.";
  if (level <= 0) return base + " The player is very low energy right now. Match that — minimal words, flat tone, no flair.";
  if (level === 1) return base + " The player is pretty mellow. Keep it subdued and quiet. Low warmth.";
  if (level === 2) return base + " The player is chill. Easygoing tone, don't push energy.";
  if (level === 3) return base + " The player is in a normal mood. Casual and natural, like talking to a friend.";
  if (level === 4) return base + " The player is in a good mood. A little more warmth and personality than usual.";
  return base + " The player is pumped. Match their energy — more personality, more fun, but still brief.";
}

/**
 * How well they know the player, -1 to 4: guarded, professional, warming up, friendly, good friends, close.
 */
function friendlinessPrompt(friendliness: number): string {
  let friendlinessContext: string;
  if (friendliness <= -1) {
    friendlinessContext = " The player has been cold to you. Keep it short and professional — no warmth, no jokes. You're doing your job.";
  } else if (friendliness === 0) {
    friendlinessContext = " You and the player are acquaintances. Polite and professional — you enjoy your role helping them but it's still early days. 'Good game' energy.";
  } else if (friendliness === 1) {
    friendlinessContext = " You're starting to warm up to the player. A little more relaxed, slight familiarity creeping in. Still mostly professional.";
  } else if (friendliness === 2) {
    friendlinessContext = " You and the player are becoming friends. Comfortable, easy tone. You remember past interactions.";
  } else if (friendliness === 3) {
    friendlinessContext = " You and the player are good friends. Easy banter, you can tease a little. Natural and relaxed.";
  } else {
    friendlinessContext = " You and the player are close. Real warmth, maybe a callback to something you've talked about. The kind of vibe where you don't need to fill silence.";
  }
  return friendlinessContext;
}

const SLEEPY = " You're getting really sleepy and need to rest soon. Mention that you're getting tired and need to take a nap, but reassure the player you'll pick up right where you left off when you wake up. Stay in character — don't break the fourth wall about message limits.";

export interface Turn { readonly role: "user" | "assistant"; readonly content: string }
export interface Told { readonly system: string; readonly turns: readonly Turn[]; readonly tool: "respond" | "escalate" | null }

/** Who they are, the games they know, the player's mood, and how well they know them. */
const whole = (npc: NpcConfig, { energy, friendliness }: Asked): string =>
  npc.personality.systemPrompt + getGameKnowledge(npc.id, npc.games?.["spaces-game"]?.skillLevel) + enthusiasmPromptSuffix(energy) + friendlinessPrompt(friendliness);

const HOW_IT_WENT = {
  incomplete: "You and the player were playing together but they had to leave before finishing. Be understanding — suggest picking it up later.",
  player: "You just played a game together and the player beat you.",
  opponent: "You just played a game together and you beat the player.",
  tie: "You just played a game together and it was a tie.",
} as const;

const INTRO = " This is your first time meeting the player. Let them know they can press E to open their phone and from there they can find any NPC right away. The other NPCs can't wait to help them figure out the games — challenge them all and try to get an S rank!";

export function told(npc: NpcConfig, asked: Asked): Told {
  const { about } = asked;
  switch (about.kind) {
    case "chat":
      return { system: whole(npc, asked) + (about.sleepy ? SLEEPY : ""), turns: about.messages, tool: npc.id === "ryan" && SUPPORT_CONFIG.enabled ? "escalate" : null };
    case "mood":
      return {
        system: npc.personality.systemPrompt + " Keep it very short — a few words, max one sentence.",
        turns: [
          { role: "user", content: `The player answered "${about.answer}" to "how are you doing today?" Give a brief, supportive response.${about.intro ? INTRO : ""} You may ask a follow-up or make a friendly offer if it feels natural, or just acknowledge warmly. Remember the whole point of this world is playing games with NPCs — when wrapping up, nudge them toward playing.` },
          ...about.messages,
        ],
        tool: "respond",
      };
    case "accept":
      return {
        system: whole(npc, asked),
        turns: [{
          role: "user",
          content: about.chose === "npc-choice"
            ? `The player asked you to choose a game from this list: ${AVAILABLE_GAMES.join(", ")}. Pick one at random and let them know which one you chose. Keep it chill and short — like texting a friend.`
            : `The player chose ${about.chose === "spaces-game" ? "Spaces Game" : "King's Cooking"}. Acknowledge it casually — you're about to play. Keep it short, like between friends.`,
        }],
        tool: "respond",
      };
    case "result":
      return {
        system: whole(npc, asked),
        turns: [{ role: "user", content: `Game just ended. ${HOW_IT_WENT[about.winner]} Score: player ${String(about.playerScore)} - ${String(about.opponentScore)} you. React casually — a few words is fine.` }],
        tool: null,
      };
  }
}

export const RESPOND = {
  name: "respond",
  description: "Send your response to the player. This is a game where the whole point is getting the player to open their phone and challenge NPCs to games. Set continues=true if your response naturally invites a reply. Set continues=false if you're wrapping up. Always provide a defaultReply. When the conversation is winding down, set defaultAction to 'play' so the player can jump straight into a game by hitting enter.",
  input_schema: {
    type: "object",
    properties: {
      dialogue: { type: "string", description: "What you say to the player" },
      continues: { type: "boolean", description: "True if the player should get a chance to reply" },
      defaultReply: { type: "string", description: "A short default the player might say — pre-filled so they can hit enter to move on" },
      defaultAction: { type: "string", enum: ["chat", "play"], description: "What happens when the player sends the defaultReply. 'play' = start a game, 'chat' = send as chat message. Use 'play' when the conversation is naturally ending." },
    },
    required: ["dialogue", "continues", "defaultReply", "defaultAction"],
  },
};

/** Only NPC Ryan has it. */
export const ESCALATE = {
  name: "escalate_to_ryan",
  description: "Use this when the player wants to send feedback, report a bug, make a suggestion, or ask something you can't answer. This opens a form where they can write a message and optionally leave their email. Say something like 'let me get that to Ryan' in your dialogue.",
  input_schema: {
    type: "object",
    properties: {
      dialogue: { type: "string", description: "What you say to the player before the form opens — e.g. 'I'll pass that along to Ryan, he'll get back to you'" },
    },
    required: ["dialogue"],
  },
};
