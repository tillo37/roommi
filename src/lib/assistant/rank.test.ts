import { describe, expect, it } from "vitest";
import { seedListings } from "@/lib/data/mock/seed";
import type { Listing } from "@/lib/domain/types";
import { rankListings, scoreListing } from "./rank";
import { EMPTY_PREFERENCES, mergePreferences, type Preferences } from "./schema";

const prefs = (over: Partial<Preferences>): Preferences => ({ ...EMPTY_PREFERENCES, ...over });
const byId = (id: string): Listing => {
  const l = seedListings.find((x) => x.id === id);
  if (!l) throw new Error(id);
  return l;
};

describe("rankListings", () => {
  const inhaStudent = prefs({
    maxDeposit: 5_000_000,
    maxMonthlyRent: 450_000,
    anchor: { anchorId: "inha", name: "Inha University" },
    mustHaves: ["sunlight"],
    dealBreakers: ["semi_basement"],
  });

  it("only returns homes within budget and without deal-breakers", () => {
    const ranked = rankListings(seedListings, inhaStudent, 50);
    expect(ranked.length).toBeGreaterThan(0);
    for (const r of ranked) {
      expect(r.listing.deposit).toBeLessThanOrEqual(5_000_000);
      expect(r.listing.monthlyRent).toBeLessThanOrEqual(450_000);
      expect(r.listing.isSemiBasement).toBe(false);
    }
    expect(ranked.map((r) => r.listing.id)).not.toContain("l-inha-03");
  });

  it("ranks a sunny, close, in-budget home first and explains why", () => {
    const [top] = rankListings(seedListings, inhaStudent);
    expect(top.listing.district).toBe("inha");
    expect(top.fits.map((f) => f.code)).toEqual(expect.arrayContaining(["within_budget", "near_anchor"]));
    expect(top.commute?.minutes).toBeLessThan(20);
  });

  it("is sorted by score, descending", () => {
    const ranked = rankListings(seedListings, inhaStudent, 50);
    const scores = ranked.map((r) => r.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("excludes homes that lack a hard foreigner requirement", () => {
    const ranked = rankListings(seedListings, prefs({ flags: ["noGuarantorNeeded"] }), 50);
    expect(ranked.every((r) => r.listing.flags.includes("noGuarantorNeeded"))).toBe(true);
  });
});

describe("scoreListing watch-outs", () => {
  it("flags a high maintenance fee relative to rent", () => {
    const r = scoreListing(byId("l-songdo-02"), EMPTY_PREFERENCES, null);
    expect(r?.watchOuts.map((w) => w.code)).toContain("high_maintenance");
  });

  it("flags jeonse risk", () => {
    const r = scoreListing(byId("l-songdo-04"), EMPTY_PREFERENCES, null);
    expect(r?.watchOuts.map((w) => w.code)).toContain("jeonse_risk");
  });

  it("flags semi-basement humidity when not excluded", () => {
    const r = scoreListing(byId("l-inha-03"), EMPTY_PREFERENCES, null);
    expect(r?.watchOuts.map((w) => w.code)).toContain("semi_basement");
  });

  it("excludes listings available too late for the move-in date", () => {
    expect(scoreListing(byId("l-inha-04"), prefs({ moveInDate: "2027-01-01" }), null)).toBeNull();
  });
});

describe("mergePreferences", () => {
  it("keeps earlier answers and adds refinements", () => {
    const merged = mergePreferences(
      prefs({ maxDeposit: 5_000_000, mustHaves: ["sunlight"] }),
      prefs({ maxMonthlyRent: 500_000, mustHaves: ["quiet"] }),
    );
    expect(merged.maxDeposit).toBe(5_000_000);
    expect(merged.maxMonthlyRent).toBe(500_000);
    expect(merged.mustHaves).toEqual(["sunlight", "quiet"]);
  });
});

it("applies the same availability and term rules as campus search", () => {
  const home = { ...byId("l-inha-01"), availableFrom: "2027-03-02", maxLeaseMonths: null, minLeaseMonths: 4, acceptsSemesterLease: true };
  expect(scoreListing(home, prefs({ moveInDate: "2027-03-01" }), null)).toBeNull();
  expect(scoreListing(home, prefs({ leaseMonths: 49 }), null)).toBeNull();
  expect(scoreListing(home, prefs({ leaseMonths: 6, moveInDate: "2027-03-02" }), null)).not.toBeNull();
});
