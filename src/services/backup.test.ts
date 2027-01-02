import { beforeEach, describe, expect, it } from "vitest";
import { loadReached, saveReached } from "../learn/course";
import { loadMine, NONE_YET, saveMine, withMove } from "../learn/mine";
import { FRESH, loadCard, saveCard } from "../townage-dance/card";
import { exportBackup, importBackup, peekBackup } from "./backup";

describe("townage's backup", () => {
  beforeEach(() => { localStorage.clear(); });
  it("has how far they've got in the lessons", () => {
    saveReached({ boy: 2, girl: 1 });
    const text = JSON.stringify(exportBackup());
    localStorage.clear();
    expect(importBackup(text).ok).toBe(true);
    expect(loadReached()).toEqual({ boy: 2, girl: 1 });
  });
  it("has the moves they've built and their dance card in it, and puts them back", () => {
    const mine = withMove(NONE_YET, "girl", "pass-thru", [{ block: "ahead", pick: { kind: "own", side: "left", points: [[0, 0], [0, -1]], long: 90 } }]);
    saveMine(mine);
    saveCard({ ...FRESH, stars: 3 });
    const text = JSON.stringify(exportBackup());
    localStorage.clear();
    expect(loadMine()).toEqual(NONE_YET);
    expect(peekBackup(text)?.data["townage-dance-moves"]).toEqual(mine);
    expect(importBackup(text).ok).toBe(true);
    expect([loadMine(), loadCard().stars]).toEqual([mine, 3]);
  });
  it("still takes an older file, and knows what isn't one", () => {
    expect(importBackup(JSON.stringify({ version: "1.1.0", timestamp: 1, playerName: "", playerId: "", data: {} })).ok).toBe(true);
    expect([peekBackup("nope"), peekBackup("{}"), peekBackup('{"version":"1","data":{}}')]).toEqual([null, null, null]);
  });
});
