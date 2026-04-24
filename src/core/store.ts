import { parseDuration } from "../utils/time.js";

export interface Session {
  user: string;
  email: string;
  file: string;
  branch: string;
  startedAt: string;
}

export interface HistoryEntry extends Session {
  endedAt: string;
  action: "done" | "expired";
}

export interface WhosonState {
  sessions: Session[];
  history: HistoryEntry[];
}

const EMPTY_STATE: WhosonState = { sessions: [], history: [] };

export function parseState(raw: string): WhosonState {
  if (!raw || raw.trim() === "") return { ...EMPTY_STATE, sessions: [], history: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<WhosonState>;
    return {
      sessions: parsed.sessions ?? [],
      history: parsed.history ?? [],
    };
  } catch {
    return { sessions: [], history: [] };
  }
}

export function serializeState(state: WhosonState): string {
  return JSON.stringify(state, null, 2);
}

export function pruneExpired(
  state: WhosonState,
  sessionExpiry: string
): WhosonState {
  const expiryMs = parseDuration(sessionExpiry);
  const now = Date.now();
  const expired: HistoryEntry[] = [];
  const active: Session[] = [];

  for (const session of state.sessions) {
    const age = now - new Date(session.startedAt).getTime();
    if (age > expiryMs) {
      expired.push({ ...session, endedAt: new Date().toISOString(), action: "expired" });
    } else {
      active.push(session);
    }
  }

  return {
    sessions: active,
    history: [...state.history, ...expired],
  };
}

export function mergeStates(local: WhosonState, remote: WhosonState): WhosonState {
  // Union of sessions: last-write-wins per user+file combo
  const sessionMap = new Map<string, Session>();

  for (const s of [...remote.sessions, ...local.sessions]) {
    const key = `${s.user}::${s.file}`;
    const existing = sessionMap.get(key);
    if (!existing || new Date(s.startedAt) > new Date(existing.startedAt)) {
      sessionMap.set(key, s);
    }
  }

  // Merge history, deduplicate by user+file+startedAt
  const histMap = new Map<string, HistoryEntry>();
  for (const h of [...remote.history, ...local.history]) {
    histMap.set(`${h.user}::${h.file}::${h.startedAt}`, h);
  }

  return {
    sessions: Array.from(sessionMap.values()),
    history: Array.from(histMap.values()),
  };
}
