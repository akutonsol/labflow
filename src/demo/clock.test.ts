import { describe, it, expect } from "vitest";
import {
  DEMO_TODAY,
  DEMO_NOW,
  isToday,
  datePart,
  compareIsoDate,
  elapsedMinutes,
  minutesSinceDemoNow,
  toEpochMinutes,
} from "./clock.js";

describe("demonstration clock", () => {
  it("fixes DEMO_TODAY at 2026-07-21", () => {
    expect(DEMO_TODAY).toBe("2026-07-21");
    expect(datePart(DEMO_NOW)).toBe(DEMO_TODAY);
  });

  it("is deterministic — repeated calls yield identical results", () => {
    expect(minutesSinceDemoNow("2026-07-21T08:30:00-05:00")).toBe(
      minutesSinceDemoNow("2026-07-21T08:30:00-05:00"),
    );
    expect(toEpochMinutes(DEMO_NOW)).toBe(toEpochMinutes(DEMO_NOW));
  });

  it("computes elapsed minutes across dates and offsets", () => {
    expect(
      elapsedMinutes("2026-07-21T09:00:00-05:00", "2026-07-21T09:30:00-05:00"),
    ).toBe(30);
    expect(
      elapsedMinutes("2026-07-20T09:30:00-05:00", "2026-07-21T09:30:00-05:00"),
    ).toBe(1440);
    // Same instant expressed in different offsets → zero elapsed.
    expect(
      elapsedMinutes("2026-07-21T09:30:00-05:00", "2026-07-21T14:30:00Z"),
    ).toBe(0);
    expect(minutesSinceDemoNow("2026-07-21T08:30:00-05:00")).toBe(60);
  });

  it("identifies the demo 'today'", () => {
    expect(isToday("2026-07-21")).toBe(true);
    expect(isToday("2026-07-21T23:59:00-05:00")).toBe(true);
    expect(isToday("2026-07-20")).toBe(false);
  });

  it("compares ISO dates by date portion", () => {
    expect(compareIsoDate("2026-07-20", "2026-07-21")).toBe(-1);
    expect(compareIsoDate("2026-07-21", "2026-07-21T00:00:00Z")).toBe(0);
    expect(compareIsoDate("2026-07-22", "2026-07-21")).toBe(1);
  });

  it("throws on non-ISO input rather than guessing", () => {
    expect(() => toEpochMinutes("not-a-timestamp")).toThrow();
  });
});
