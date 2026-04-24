import { describe, it, expect, vi, beforeEach } from "vitest";
import { pruneExpired, mergeStates, parseState } from "../src/core/store.js";
import { parseDuration } from "../src/utils/time.js";

// Command logic is tested through the store + time utils they depend on.
// Full E2E command tests require a real git repo and are done via manual smoke tests.

describe("startCommand logic: conflict detection", () => {
  it("detects a conflict when another user has the same file open", () => {
    const state = parseState(
      JSON.stringify({
        sessions: [
          {
            user: "budi",
            email: "",
            file: "src/screens/PaymentScreen.tsx",
            branch: "feat",
            startedAt: new Date().toISOString(),
          },
        ],
        history: [],
      })
    );

    const conflicts = state.sessions.filter(
      (s) => s.file === "src/screens/PaymentScreen.tsx" && s.user !== "age"
    );
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].user).toBe("budi");
  });
});

describe("doneCommand logic: session removal", () => {
  it("removes the correct session and moves it to history", () => {
    const now = new Date().toISOString();
    const state = parseState(
      JSON.stringify({
        sessions: [
          { user: "age", email: "", file: "src/foo.ts", branch: "main", startedAt: now },
          { user: "age", email: "", file: "src/bar.ts", branch: "main", startedAt: now },
        ],
        history: [],
      })
    );

    const target = state.sessions.filter(
      (s) => s.user === "age" && s.file === "src/foo.ts"
    );
    state.sessions = state.sessions.filter(
      (s) => !target.some((t) => t.user === s.user && t.file === s.file)
    );
    state.history = target.map((s) => ({ ...s, endedAt: now, action: "done" as const }));

    expect(state.sessions).toHaveLength(1);
    expect(state.sessions[0].file).toBe("src/bar.ts");
    expect(state.history).toHaveLength(1);
    expect(state.history[0].action).toBe("done");
  });
});
