import { describe, expect, test } from "bun:test";
import { anyCronMatches, cronMatches, earliestCronMatch, nextCronMatch } from "../cron";

describe("nextCronMatch", () => {
  test.each([
    ["0 9 * * 1", "2026-10-20T10:00:00Z", "2026-10-26T09:00:00Z"],
    ["0 9 1 * *", "2026-10-02T10:00:00Z", "2026-11-01T09:00:00Z"],
    ["0 0 1 1 *", "2026-02-01T00:00:00Z", "2027-01-01T00:00:00Z"],
    ["0 0 29 2 *", "2096-03-01T00:00:00Z", "2104-02-29T00:00:00Z"],
  ])("finds distant schedule %s", (expr, after, expected) => {
    const next = nextCronMatch(expr, new Date(after));
    expect(next.toISOString()).toBe(new Date(expected).toISOString());
    expect(cronMatches(expr, next)).toBe(true);
  });

  test("honors timezone offset while skipping nonmatching days", () => {
    const next = nextCronMatch("0 9 1 * *", new Date("2026-10-02T10:00:00Z"), -420);
    expect(next.toISOString()).toBe("2026-11-01T16:00:00.000Z");
  });

  test("never returns a fabricated date for an impossible schedule", () => {
    expect(() => nextCronMatch("0 0 30 2 *", new Date("2026-01-01T00:00:00Z"))).toThrow("No matching date");
  });

  test("rejects malformed field counts and invalid dates", () => {
    expect(() => nextCronMatch("0 9 *", new Date())).toThrow();
    expect(() => nextCronMatch("* * * * *", new Date("invalid"))).toThrow();
  });

  test("selects the actual earliest occurrence among distant schedules", () => {
    expect(earliestCronMatch(["0 9 * * 1", "0 9 1 * *"], new Date("2026-10-20T10:00:00Z"))?.toISOString())
      .toBe("2026-10-26T09:00:00.000Z");
  });
});

describe("cronMatches field syntax", () => {
  const at = (iso: string) => new Date(iso);

  test.each([
    ["*/15 * * * *", "2026-10-20T10:30:00Z", true],
    ["*/15 * * * *", "2026-10-20T10:31:00Z", false],
    ["0,30 * * * *", "2026-10-20T10:30:00Z", true],
    ["0,30 * * * *", "2026-10-20T10:20:00Z", false],
    ["0 9-17 * * *", "2026-10-20T17:00:00Z", true],
    ["0 9-17 * * *", "2026-10-20T18:00:00Z", false],
    ["0 9-17/2 * * *", "2026-10-20T11:00:00Z", true],
    ["0 9-17/2 * * *", "2026-10-20T10:00:00Z", false],
    ["0 8,12-14 * * *", "2026-10-20T13:00:00Z", true],
    ["0 9 * * 1-5", "2026-10-25T09:00:00Z", false],
  ])("%s at %s -> %p", (expr, iso, expected) => {
    expect(cronMatches(expr, at(iso))).toBe(expected);
  });

  test("applies the timezone offset before matching", () => {
    expect(cronMatches("0 9 * * *", at("2026-10-20T16:00:00Z"), -420)).toBe(true);
    expect(cronMatches("0 9 * * *", at("2026-10-20T09:00:00Z"), -420)).toBe(false);
  });

  test("anyCronMatches fires when any expression is due", () => {
    expect(anyCronMatches(["0 8 * * *", "30 10 * * *"], at("2026-10-20T10:30:00Z"))).toBe(true);
    expect(anyCronMatches(["0 8 * * *", "30 11 * * *"], at("2026-10-20T10:30:00Z"))).toBe(false);
    expect(anyCronMatches([], at("2026-10-20T10:30:00Z"))).toBe(false);
  });

  test("earliestCronMatch is null for an event-only routine", () => {
    expect(earliestCronMatch([], at("2026-10-20T10:30:00Z"))).toBeNull();
  });
});
