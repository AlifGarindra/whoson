import { describe, it, expect } from "vitest";
import {
  parseState,
  serializeState,
  pruneExpired,
  mergeStates,
  type Session,
  type WhosonState,
} from "../src/core/store.js";

function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    user: "alice",
    email: "alice@example.com",
    file: "src/foo.ts",
    branch: "main",
    startedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("parseState", () => {
  it("returns empty state on empty string", () => {
    expect(parseState("")).toEqual({ sessions: [], history: [] });
  });
  it("returns empty state on invalid JSON", () => {
    expect(parseState("not-json")).toEqual({ sessions: [], history: [] });
  });
  it("parses valid JSON", () => {
    const state: WhosonState = { sessions: [makeSession()], history: [] };
    expect(parseState(JSON.stringify(state)).sessions).toHaveLength(1);
  });
});

describe("serializeState / parseState roundtrip", () => {
  it("survives roundtrip", () => {
    const state: WhosonState = {
      sessions: [makeSession()],
      history: [],
    };
    expect(parseState(serializeState(state))).toEqual(state);
  });
});

describe("pruneExpired", () => {
  it("moves old sessions to history", () => {
    const old = makeSession({
      startedAt: new Date(Date.now() - 10 * 3600 * 1000).toISOString(),
    });
    const fresh = makeSession({ user: "bob", startedAt: new Date().toISOString() });
    const state: WhosonState = { sessions: [old, fresh], history: [] };
    const result = pruneExpired(state, "8h");
    expect(result.sessions).toHaveLength(1);
    expect(result.sessions[0].user).toBe("bob");
    expect(result.history).toHaveLength(1);
    expect(result.history[0].action).toBe("expired");
  });
});

describe("mergeStates", () => {
  it("takes later session for same user+file", () => {
    const older = makeSession({ startedAt: new Date(Date.now() - 3600 * 1000).toISOString() });
    const newer = makeSession({ startedAt: new Date().toISOString() });
    const result = mergeStates({ sessions: [older], history: [] }, { sessions: [newer], history: [] });
    expect(result.sessions).toHaveLength(1);
    expect(result.sessions[0].startedAt).toBe(newer.startedAt);
  });

  it("keeps sessions for different users", () => {
    const alice = makeSession({ user: "alice" });
    const bob = makeSession({ user: "bob" });
    const result = mergeStates({ sessions: [alice], history: [] }, { sessions: [bob], history: [] });
    expect(result.sessions).toHaveLength(2);
  });
});
