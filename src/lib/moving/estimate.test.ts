import { describe, expect, it } from "vitest";
import { BASE_PRICE, estimateMove, isPeakDate, isWeekend, type MoveInput } from "./estimate";

// 2027-04-14 is a Wednesday mid-month (not peak, not weekend).
const base: MoveInput = { service: "full_packing", size: "one_room", distance: "same_city", floorsWithoutElevator: 0, date: "2027-04-14" };

describe("estimateMove", () => {
  it("returns the researched baseline for a plain weekday one-room move", () => {
    expect(estimateMove(base)).toEqual({ ...BASE_PRICE.full_packing, notes: [] });
  });

  it("orders services from cheapest to most expensive", () => {
    const mins = (["van_only", "van_helper", "semi_packing", "full_packing", "storage"] as const).map((service) => estimateMove({ ...base, service }).min);
    expect([...mins].sort((a, b) => a - b)).toEqual(mins);
  });

  it("adds a ladder truck for high floors without elevator, but not when you carry yourself", () => {
    const high = estimateMove({ ...base, floorsWithoutElevator: 5 });
    expect(high.notes).toContain("ladder");
    expect(high.min).toBe(BASE_PRICE.full_packing.min + 150_000);
    expect(estimateMove({ ...base, service: "van_only", floorsWithoutElevator: 5 }).notes).not.toContain("ladder");
  });

  it("charges more on weekends and peak dates", () => {
    const weekend = estimateMove({ ...base, date: "2027-04-17" }); // Saturday
    expect(weekend.notes).toEqual(["weekend"]);
    expect(weekend.min).toBeGreaterThan(BASE_PRICE.full_packing.min);
    const peak = estimateMove({ ...base, date: "2027-04-29" }); // Thursday, month-end
    expect(peak.notes).toContain("peak");
    expect(peak.max).toBe(Math.round((BASE_PRICE.full_packing.max * 1.3) / 10_000) * 10_000);
  });

  it("bills storage for at least the minimum days", () => {
    const short = estimateMove({ ...base, service: "storage", storageDays: 2 });
    const week = estimateMove({ ...base, service: "storage", storageDays: 7 });
    expect(short.min).toBe(week.min);
    expect(short.notes).toContain("storage_min_days");
  });

  it("scales with home size and distance", () => {
    expect(estimateMove({ ...base, size: "two_room" }).min).toBeGreaterThan(estimateMove(base).min);
    expect(estimateMove({ ...base, size: "goshiwon" }).max).toBeLessThan(estimateMove(base).max);
    expect(estimateMove({ ...base, distance: "long_distance" }).notes).toContain("distance");
  });

  it("detects weekends and peak periods", () => {
    expect(isWeekend("2027-04-18")).toBe(true);
    expect(isWeekend("2027-04-14")).toBe(false);
    expect(isPeakDate("2027-03-10")).toBe(true);
    expect(isPeakDate("2027-04-30")).toBe(true);
    expect(isPeakDate("2027-04-14")).toBe(false);
  });
});
