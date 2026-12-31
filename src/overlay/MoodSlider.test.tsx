import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { setPreferences } from "../services/chat-storage";
import { askNpc } from "../services/haiku-npc";
import { MoodSlider } from "./MoodSlider";

vi.mock("../services/haiku-npc", () => ({ askNpc: vi.fn(() => Promise.resolve(Response.json({ dialogue: "glad to hear it", continues: true, defaultReply: "", defaultAction: "chat" }))) }));
afterEach(() => { localStorage.clear(); });

it("sends what they typed, and then what's been said since", async () => {
  setPreferences({ useHaiku: true, optInShown: true });
  const at = { current: { x: 0, y: 0, visible: true, screenHeight: 100 } };
  const user = userEvent.setup();
  render(<MoodSlider onDone={() => {}} speakerScreenPos={at} playerScreenPos={at} greeting="hey" npcId="ember" skipAsk isIntro />);
  /** The bubble takes no key until it's been there a moment. */
  const readOn = async () => { await new Promise((r) => setTimeout(r, 200)); await user.keyboard("{Enter}"); };
  await readOn();
  await user.type(await screen.findByRole("textbox"), "tired but good{Enter}");
  await waitFor(() => { expect(askNpc).toHaveBeenCalledWith("ember", { kind: "mood", answer: "tired but good", intro: true, messages: [] }); });
  await screen.findByText("glad to hear it");
  await readOn();
  const box = await screen.findByRole("textbox");
  await user.clear(box);
  await user.type(box, "you?{Enter}");
  await waitFor(() => { expect(askNpc).toHaveBeenLastCalledWith("ember", { kind: "mood", answer: "tired but good", intro: true, messages: [{ role: "assistant", content: "glad to hear it" }, { role: "user", content: "you?" }] }); });
});
