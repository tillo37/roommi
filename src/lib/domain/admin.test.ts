import { describe, expect, it } from "vitest";
import { createMockRepository } from "@/lib/data/mock/mock-repository";
import { DEMO_ADMIN_ID } from "@/lib/data/mock/seed";
import { NotAuthorizedError, ValidationError } from "@/lib/data/repository";
import { daysWaiting, summarize, type AdminAccount, type AdminListing, type AdminRequest, type AdminSnapshot } from "./admin";

// Wednesday 23 December 2026, 12:00 in Seoul.
const NOW = new Date("2026-12-23T03:00:00Z");

const account = (id: string, patch: Partial<AdminAccount> = {}): AdminAccount => ({
  id,
  role: "tenant",
  displayName: id,
  identityVerified: false,
  createdAt: "2026-10-01T00:00:00Z",
  universityId: null,
  degreeLevel: null,
  nationality: null,
  studentVerified: false,
  ...patch,
});
const listing = (id: string, ownerId: string, status: AdminListing["status"] = "published"): AdminListing => ({
  id,
  ownerId,
  title: id,
  areaLabel: "",
  roomType: "one_room",
  status,
  suspended: false,
  deposit: 1,
  monthlyRent: 1,
  maintenanceFee: 0,
  createdAt: "2026-10-01T00:00:00Z",
});
const request = (tenantId: string, createdAt: string, patch: Partial<AdminRequest> = {}): AdminRequest => ({
  id: tenantId + createdAt,
  listingId: "home",
  tenantId,
  landlordId: "owner",
  termType: "semester",
  months: 6,
  moveIn: "2027-03-01",
  status: "pending",
  createdAt,
  decidedAt: null,
  ...patch,
});
const snapshot = (patch: Partial<AdminSnapshot>): AdminSnapshot => ({
  accounts: [],
  listings: [],
  requests: [],
  activeLeases: 0,
  pendingViewings: 0,
  ...patch,
});

describe("summarize", () => {
  it("handles an empty platform", () => {
    const s = summarize(snapshot({}), NOW);
    expect(s).toMatchObject({ students: 0, medianDecisionDays: null, matched: { students: 0, of: 0 }, staleRequests: [] });
    expect(s.weekly).toHaveLength(8);
    expect(s.weekly.at(-1)).toEqual({ weekStart: "2026-12-21", count: 0 });
  });

  it("puts requests in Monday-based Korean weeks and ignores older ones", () => {
    const { weekly } = summarize(
      snapshot({
        requests: [
          request("a", "2026-12-20T14:59:00Z"), // Sunday 23:59 in Seoul
          request("b", "2026-12-20T15:00:00Z"), // Monday 00:00 in Seoul
          request("c", "2026-10-01T00:00:00Z"),
        ],
      }),
      NOW,
    );
    expect(weekly.slice(-2).map((w) => w.count)).toEqual([1, 1]);
    expect(weekly.reduce((n, w) => n + w.count, 0)).toBe(2);
  });

  it("counts matched students once and takes the median answer time", () => {
    const at = "2026-12-01T00:00:00Z";
    const s = summarize(
      snapshot({
        requests: [
          request("a", at, { status: "accepted", decidedAt: "2026-12-02T00:00:00Z" }),
          request("a", at, { status: "declined", decidedAt: "2026-12-04T00:00:00Z" }),
          request("b", at, { status: "withdrawn", decidedAt: "2026-12-20T00:00:00Z" }),
        ],
      }),
      NOW,
    );
    expect(s.matched).toEqual({ students: 1, of: 2 });
    expect(s.medianDecisionDays).toBe(2);
  });

  it("flags slow requests, longest wait first, and unverified landlords with live homes", () => {
    const s = summarize(
      snapshot({
        accounts: [
          account("live", { role: "landlord" }),
          account("drafts-only", { role: "landlord" }),
          account("verified", { role: "landlord", identityVerified: true }),
        ],
        listings: [listing("1", "live"), listing("2", "drafts-only", "draft"), listing("3", "verified")],
        requests: [
          request("new", "2026-12-21T03:00:00Z"),
          request("slow", "2026-12-20T03:00:00Z"),
          request("slowest", "2026-12-10T03:00:00Z"),
        ],
      }),
      NOW,
    );
    expect(s.staleRequests.map((r) => [r.request.tenantId, r.days])).toEqual([
      ["slowest", 13],
      ["slow", 3],
    ]);
    expect(s.unverifiedLandlords.map((r) => [r.account.id, r.listings])).toEqual([["live", 1]]);
    expect(daysWaiting({ createdAt: "2026-12-22T14:59:00Z" }, NOW)).toBe(1);
  });
});

describe("admin operations in the demo store", () => {
  it("reject students and landlords", async () => {
    const repo = createMockRepository();
    for (const id of ["t-aziz", "ll-kim", "nobody"]) {
      await expect(repo.getAdminSnapshot(id)).rejects.toThrow(NotAuthorizedError);
      await expect(repo.setListingSuspended(id, "l-inha-01", true)).rejects.toThrow(NotAuthorizedError);
      await expect(repo.setLandlordVerified(id, "ll-jung", true)).rejects.toThrow(NotAuthorizedError);
    }
  });

  it("keep a hidden listing hidden until an admin restores it", async () => {
    const repo = createMockRepository();
    const id = "l-inha-01";
    const { ownerId } = (await repo.getListing(id))!;
    const visible = async () => (await repo.listListings()).some((l) => l.id === id);
    await repo.setListingSuspended(DEMO_ADMIN_ID, id, true);
    expect(await visible()).toBe(false);
    await expect(repo.setListingStatus(ownerId, id, "published")).rejects.toThrow(ValidationError);
    await repo.setListingSuspended(DEMO_ADMIN_ID, id, false);
    expect(await visible()).toBe(true);
    // A draft was never public, so there is nothing to hide.
    await repo.setListingStatus(ownerId, id, "draft");
    await expect(repo.setListingSuspended(DEMO_ADMIN_ID, id, true)).rejects.toThrow(ValidationError);
  });

  it("carry a landlord's verification to every home they list", async () => {
    const repo = createMockRepository();
    await repo.setLandlordVerified(DEMO_ADMIN_ID, "ll-jung", true);
    const homes = await repo.listListings({ ownerId: "ll-jung" });
    expect(homes.length).toBeGreaterThan(0);
    expect(homes.every((l) => l.landlordVerified)).toBe(true);
    await expect(repo.setLandlordVerified(DEMO_ADMIN_ID, "t-aziz", true)).rejects.toThrow(ValidationError);
  });
});
