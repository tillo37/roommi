import { describe, expect, it } from "vitest";
import { seedListings } from "@/lib/data/mock/seed";
import { haversineKm, mockTransitEstimate, type CommuteEstimator } from "@/lib/domain/geo";
import { SEED_UNIVERSITIES } from "@/lib/domain/universities";
import { parseExploreParams } from "@/lib/explore-params";
import { campusSearch } from "./campus-search";

const inha = SEED_UNIVERSITIES.find((u) => u.id === "inha")!;
const published = seedListings.filter((l) => l.status === "published");

describe("mock transit commute", () => {
  it("walks short hops and takes transit for longer ones", () => {
    const near = mockTransitEstimate({ lat: inha.lat + 0.004, lng: inha.lng }, inha);
    expect(near.mode).toBe("walk");
    expect(near.minutes).toBeLessThanOrEqual(15);
    const far = mockTransitEstimate({ lat: inha.lat + 0.1, lng: inha.lng }, inha);
    expect(far.mode).toBe("transit");
    expect(far.minutes).toBeGreaterThan(30);
  });
});

describe("campusSearch commute filter", () => {
  it("keeps only listings within the max commute and sorts by commute", async () => {
    const results = await campusSearch(published, { campus: inha, maxCommuteMinutes: 20, sortByCommute: true });
    expect(results.length).toBeGreaterThan(0);
    expect(results.length).toBeLessThan(published.length);
    for (const r of results) expect(r.commute!.minutes).toBeLessThanOrEqual(20);
    const minutes = results.map((r) => r.commute!.minutes);
    expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
    // Songdo listings are ~8 km away: not within 20 min of Inha.
    expect(results.some((r) => r.listing.district === "songdo")).toBe(false);
  });

  it("uses the injected estimator (real routing APIs plug in here)", async () => {
    const fixed: CommuteEstimator = {
      estimate: async (from, to) => ({ km: haversineKm(from, to), minutes: 5, mode: "transit", method: "routing_api" }),
    };
    const results = await campusSearch(published, { campus: inha, maxCommuteMinutes: 10 }, fixed);
    expect(results).toHaveLength(published.length);
  });

  it("filters by program fit only when asked", async () => {
    const window = { moveIn: "2027-02-25", programEnd: "2027-08-31" };
    const all = await campusSearch(published, { window });
    const fitting = await campusSearch(published, { window, fitsProgram: true });
    expect(all).toHaveLength(published.length);
    expect(fitting.length).toBeLessThan(all.length);
    expect(fitting.every((r) => r.fit!.fits)).toBe(true);
  });

  it("annotates nothing without a campus or program", async () => {
    const [first] = await campusSearch(published.slice(0, 1), {});
    expect(first).toMatchObject({ commute: null, fit: null });
  });
});

describe("explore params", () => {
  it("parses campus, commute, fit and student filters", () => {
    const q = parseExploreParams({ campus: "inu", commute: "20", fit: "1", furnished: "1", verified: "1", sort: "commute_asc" });
    expect(q).toMatchObject({ campusId: "inu", maxCommuteMinutes: 20, fitsProgram: true, sort: "commute_asc" });
    expect(q.filter).toMatchObject({ furnished: true, landlordVerified: true, foreignStudentsOnly: true });
    expect(q.activeCount).toBe(4);
  });

  it("ignores unsupported commute values and malformed campus ids", () => {
    const q = parseExploreParams({ commute: "17", campus: "../../etc" });
    expect(q.maxCommuteMinutes).toBeUndefined();
    expect(q.campusId).toBeUndefined();
  });
});

it("keeps a selected campus and stay and rejects invalid dates", async () => {
  const { searchLink } = await import("../explore-params");
  expect(searchLink("/map", { moveIn: "2027-03", campus: "inu", stay: "semester", other: "ignore" })).toBe(
    "/map?campus=inu&stay=semester&moveIn=2027-03",
  );
  expect(parseExploreParams({ moveIn: "2028-02-29" }).filter.moveInBy).toBe("2028-02-29");
  expect(parseExploreParams({ moveIn: "2028-13-01" }).filter.moveInBy).toBeUndefined();
  expect(parseExploreParams({ moveIn: "2027-02-30" }).filter.moveInBy).toBeUndefined();
  expect(parseExploreParams({ campus: "" }).campusId).toBe("any");
});
