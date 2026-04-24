import { describe, it, expect, vi, beforeEach } from "vitest";
import { getConfig } from "../src/core/config.js";

vi.mock("fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("fs")>();
  return {
    ...actual,
    readFileSync: vi.fn((path: string) => {
      if (String(path).endsWith("whoson.config.json")) {
        return JSON.stringify({ sessionExpiry: "4h", logWindow: "3d" });
      }
      throw new Error("ENOENT");
    }),
  };
});

vi.mock("conf", () => {
  return {
    default: class {
      store = { name: "testuser", email: "test@example.com" };
      get(key: string) { return (this.store as Record<string, unknown>)[key]; }
      set() {}
      get path() { return "/tmp/test"; }
    },
  };
});

describe("getConfig", () => {
  it("merges defaults with project config", () => {
    const cfg = getConfig();
    expect(cfg.sessionExpiry).toBe("4h");
    expect(cfg.logWindow).toBe("3d");
    expect(cfg.warnIfOlderThan).toBe("4h"); // from defaults
  });

  it("user config name is present", () => {
    const cfg = getConfig();
    expect(cfg.name).toBe("testuser");
  });

  it("CLI overrides win", () => {
    const cfg = getConfig({ sessionExpiry: "1h" });
    expect(cfg.sessionExpiry).toBe("1h");
  });
});
