import { describe, it, expect } from "vitest";
import { parseDuration, formatRelative } from "../src/utils/time.js";

describe("parseDuration", () => {
  it("parses hours", () => expect(parseDuration("4h")).toBe(4 * 3600 * 1000));
  it("parses days", () => expect(parseDuration("2d")).toBe(2 * 86400 * 1000));
  it("parses weeks", () => expect(parseDuration("1w")).toBe(7 * 86400 * 1000));
  it("throws on invalid format", () =>
    expect(() => parseDuration("2days")).toThrow(/Invalid duration format/));
  it("throws on empty string", () =>
    expect(() => parseDuration("")).toThrow(/Invalid duration format/));
});

describe("formatRelative", () => {
  it("formats just now", () => {
    const d = new Date(Date.now() - 5000);
    expect(formatRelative(d)).toBe("just now");
  });
  it("formats minutes", () => {
    const d = new Date(Date.now() - 10 * 60 * 1000);
    expect(formatRelative(d)).toBe("10 min ago");
  });
  it("formats hours", () => {
    const d = new Date(Date.now() - 3 * 3600 * 1000);
    expect(formatRelative(d)).toBe("3 hours ago");
  });
  it("formats 1 hour singular", () => {
    const d = new Date(Date.now() - 1 * 3600 * 1000 - 1000);
    expect(formatRelative(d)).toBe("1 hour ago");
  });
  it("formats days", () => {
    const d = new Date(Date.now() - 2 * 86400 * 1000);
    expect(formatRelative(d)).toBe("2 days ago");
  });
  it("formats weeks", () => {
    const d = new Date(Date.now() - 10 * 86400 * 1000);
    expect(formatRelative(d)).toBe("1 week ago");
  });
});
