import { dance, isAllemande, isHome, SQUARED_SET, toAllemande, type SquareCall } from "square-one";
import { expect, it } from "vitest";
import { ways, work, type WayReply, type WayRequest } from "./ways";
import { offered, offersFrom } from "./offers";

const at = (calls: readonly SquareCall[]) => calls.reduce((set, call) => { const d = dance(set, call); if (d === null) throw new Error(call.call); return d.after; }, SQUARED_SET);
const lines = at([{ call: "square-thru", who: "heads", count: 4 }, { call: "swing-thru", who: "all" }, { call: "run", who: "boys" }]);

/** A worker that copies what goes in and out, as a real one does, and answers when it's told to. */
function fake() {
  const asked: WayRequest[] = [];
  const made: Worker[] = [];
  const make = () => {
    const w = { onmessage: null, onerror: null, terminate: () => undefined, postMessage: (m: WayRequest) => { asked.push(structuredClone(m)); } } as unknown as Worker /* cast: as much of one as is used (ADR-0071) */;
    made.push(w);
    return w;
  };
  const reply = () => { const m = asked.at(-1); if (m === undefined) throw new Error("nothing asked"); made[0]?.onmessage?.(new MessageEvent("message", { data: structuredClone({ id: m.id, answer: work(m.ask) } satisfies WayReply) })); };
  return { asked, made, make, reply };
}

it("brings back a way home that can be danced on from, though it's a copy", async () => {
  const f = fake();
  const found = ways(f.make).find<"home">({ what: "home", at: lines });
  f.reply();
  const home = await found;
  expect(home.length).toBeGreaterThan(0);
  expect(isHome(home.at(-1)?.after ?? lines)).toBe(true);
  expect(offersFrom(home[0]?.after ?? lines).length).toBeGreaterThan(5);
});
it("does the newest first, one at a time", async () => {
  const f = fake();
  const w = ways(f.make);
  const all = [w.find<"away">({ what: "away", at: SQUARED_SET }), w.find<"away">({ what: "away", at: SQUARED_SET }), w.find<"home">({ what: "home", at: lines })];
  expect(f.asked).toHaveLength(1);
  f.reply();
  expect(f.asked.at(-1)?.ask.what).toBe("home");
  f.reply(); f.reply();
  await Promise.all(all);
  expect(f.made).toHaveLength(1);
});
it("still answers when the worker's lost, or there can't be one", async () => {
  const f = fake();
  const w = ways(f.make);
  const [one, two] = [w.find<"away">({ what: "away", at: lines }), w.find<"home">({ what: "home", at: lines })];
  f.made[0]?.onerror?.(new ErrorEvent("error"));
  expect(await one).toBe(toAllemande(lines, 12, offered)?.length);
  expect((await two).length).toBeGreaterThan(0);
  expect((await ways(() => { throw new Error("no workers"); }).find<"home">({ what: "home", at: lines })).length).toBeGreaterThan(0);
});
it("is no calls away exactly when an Allemande Left can be called, which the page works out for itself", () => {
  for (const set of [SQUARED_SET, lines, ...offersFrom(lines).map((d) => d.after)]) expect(isAllemande(set)).toBe(work({ what: "away", at: set }) === 0);
});
