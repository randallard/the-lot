import { getPlayerName } from "./player-name";
import { getPlayerId } from "./player-id";
import { isNumber, isRecord, isString } from "./json-guards";

const BACKUP_VERSION = "1.2.0";

// Fixed localStorage keys to include in backup
const FIXED_KEYS = [
  "townage-body-shapes",
  "townage-arm-actions",
  "townage-emotes",
  "townage-contact-moves",
  "townage-npc-records",
  "townage-npc-kings-chess-records",
  "townage-npc-board-records",
  "townage-npc-friendliness",
  "townage-enthusiasm",
  "townage-npc-intro-seen",
  "townage-game-state",
  "townage-chat-prefs",
  "townage-mood-responses",
  "townage-dance-card",
  "townage-dance-moves",
  "townage-dance-course",
  "townage-square-dance",
];

// Dynamic keys matching this prefix (mid-game saves)
const MID_GAME_PREFIX = "townage-kings-cooking-game-";

// Optional large keys
const OPTIONAL_KEYS = ["townage-chats"];

export interface TownageBackup {
  version: string;
  timestamp: number;
  playerName: string;
  playerId: string;
  data: Record<string, unknown>;
  optionalData?: Record<string, unknown>;
}

function collectMidGameSaves(): Record<string, unknown> {
  const saves: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(MID_GAME_PREFIX)) {
      try {
        const raw = localStorage.getItem(key);
        if (raw) saves[key] = JSON.parse(raw);
      } catch {
        // skip malformed
      }
    }
  }
  return saves;
}

export function exportBackup(includeChats = false): TownageBackup {
  const data: Record<string, unknown> = {};

  for (const key of FIXED_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw !== null) {
      try { data[key] = JSON.parse(raw); } catch { data[key] = raw; }
    }
  }

  // Mid-game saves
  const midGame = collectMidGameSaves();
  Object.assign(data, midGame);

  const backup: TownageBackup = {
    version: BACKUP_VERSION,
    timestamp: Date.now(),
    playerName: getPlayerName() ?? "",
    playerId: getPlayerId(),
    data,
  };

  if (includeChats) {
    const optionalData: Record<string, unknown> = {};
    for (const key of OPTIONAL_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        try { optionalData[key] = JSON.parse(raw); } catch { optionalData[key] = raw; }
      }
    }
    backup.optionalData = optionalData;
  }

  return backup;
}

export function downloadBackup(includeChats = false): void {
  const backup = exportBackup(includeChats);
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const date = new Date(backup.timestamp).toISOString().slice(0, 10);
  const a = document.createElement("a");
  a.href = url;
  a.download = `townage-backup-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Into the share sheet where a file can go in one, and to the downloads where it can't. */
export async function sendBackup(): Promise<"shared" | "saved" | "cancelled"> {
  const backup = exportBackup();
  const name = `townage-backup-${new Date(backup.timestamp).toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify(backup, null, 2)], name, { type: "application/json" });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
    }
  }
  downloadBackup();
  return "saved";
}

/** What's in a backup, before anything's replaced with it. */
export function peekBackup(json: string): { readonly timestamp: number; readonly data: Readonly<Record<string, unknown>> } | null {
  let it: unknown;
  try { it = JSON.parse(json); } catch { return null; }
  if (!isRecord(it) || !isString(it.version) || !it.version || !isRecord(it.data) || !isNumber(it.timestamp)) return null;
  return { timestamp: it.timestamp, data: it.data };
}

export type RestoreResult =
  | { ok: true; restoredKeys: string[] }
  | { ok: false; error: string };

export function importBackup(json: string): RestoreResult {
  let backup: unknown;
  try {
    backup = JSON.parse(json);
  } catch {
    return { ok: false, error: "Invalid JSON" };
  }

  if (!isRecord(backup) || !isString(backup.version) || !backup.version || !isRecord(backup.data)) {
    return { ok: false, error: "Not a valid Townage backup file" };
  }

  const restoredKeys: string[] = [];

  // Restore player identity
  if (isString(backup.playerName) && backup.playerName) {
    localStorage.setItem("townage-player-name", backup.playerName);
    restoredKeys.push("townage-player-name");
  }
  if (isString(backup.playerId) && backup.playerId) {
    localStorage.setItem("townage-player-id", backup.playerId);
    restoredKeys.push("townage-player-id");
  }

  // Restore data keys
  for (const [key, value] of Object.entries(backup.data)) {
    // Only restore known fixed keys or mid-game save keys
    const isKnown =
      FIXED_KEYS.includes(key) || key.startsWith(MID_GAME_PREFIX);
    if (isKnown) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        restoredKeys.push(key);
      } catch {
        // localStorage full — stop
        return { ok: false, error: "Not enough localStorage space" };
      }
    }
  }

  // Restore optional data
  if (isRecord(backup.optionalData)) {
    for (const [key, value] of Object.entries(backup.optionalData)) {
      if (OPTIONAL_KEYS.includes(key)) {
        try {
          localStorage.setItem(key, JSON.stringify(value));
          restoredKeys.push(key);
        } catch {
          // skip if full
        }
      }
    }
  }

  return { ok: true, restoredKeys };
}
