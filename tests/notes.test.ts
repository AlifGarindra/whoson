import { describe, it, expect, vi, beforeEach } from "vitest";
import { parseState, serializeState, mergeStates } from "../src/core/store.js";

// notes.ts integration tests are hard to run without a real git repo.
// These tests cover the pure logic used inside notes.ts.

describe("parseState + mergeStates (used by notes.ts conflict resolution)", () => {
  it("merges two diverged states into union", () => {
    const stateA = parseState(
      JSON.stringify({
        sessions: [
          { user: "alice", email: "", file: "a.ts", branch: "main", startedAt: "2025-01-01T00:00:00Z" },
        ],
        history: [],
      })
    );
    const stateB = parseState(
      JSON.stringify({
        sessions: [
          { user: "bob", email: "", file: "b.ts", branch: "feat", startedAt: "2025-01-01T01:00:00Z" },
        ],
        history: [],
      })
    );

    const merged = mergeStates(stateA, stateB);
    expect(merged.sessions).toHaveLength(2);
  });

  it("serialized state is valid JSON", () => {
    const state = { sessions: [], history: [] };
    expect(() => JSON.parse(serializeState(state))).not.toThrow();
  });
});
