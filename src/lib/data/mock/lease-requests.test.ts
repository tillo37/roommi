import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/data/repository";
import { createMockRepository } from "./mock-repository";

describe("lease requests (mock repository)", () => {
  it("creates a request with the term's months, end date and the student's program end", async () => {
    const repo = createMockRepository();
    const r = await repo.createLeaseRequest({ listingId: "l-songdo-05", tenantId: "t-elena", termType: "year", moveIn: "2027-03-01" });
    expect(r).toMatchObject({
      months: 12,
      endDate: "2028-02-29",
      programEndDate: "2027-02-28",
      status: "pending",
      landlordId: expect.any(String),
    });
  });

  it("rejects a term the listing doesn't allow", async () => {
    const repo = createMockRepository();
    const listing = (await repo.getListing("l-songdo-02"))!;
    expect(listing.acceptsSemesterLease).toBe(false);
    await expect(
      repo.createLeaseRequest({ listingId: listing.id, tenantId: "t-elena", termType: "semester", moveIn: "2027-03-01" }),
    ).rejects.toThrow(ValidationError);
  });

  it("rejects a duplicate pending request and landlords requesting", async () => {
    const repo = createMockRepository();
    await expect(
      repo.createLeaseRequest({ listingId: "l-inha-01", tenantId: "t-bat", termType: "year", moveIn: "2027-02-25" }),
    ).rejects.toThrow("duplicate_request");
    await expect(
      repo.createLeaseRequest({ listingId: "l-inha-01", tenantId: "ll-park", termType: "year", moveIn: "2027-02-25" }),
    ).rejects.toThrow();
  });

  it("accepting creates the lease and closes other pending requests for the home", async () => {
    const repo = createMockRepository();
    const req = (await repo.getLeaseRequest("lr-bat", "t-bat"))!;
    const accepted = await repo.decideLeaseRequest(req.id, req.landlordId, "accept");
    expect(accepted.status).toBe("accepted");
    const lease = (await repo.getLease(accepted.leaseId!, "t-bat"))!;
    expect(lease).toMatchObject({ startDate: "2027-02-25", endDate: req.endDate, termType: "year", programEndDate: "2031-02-28" });
    expect(await repo.getDeposit(lease.id)).toMatchObject({ status: "pending" });
    const other = (await repo.getLeaseRequest("lr-yuki", "t-yuki"))!;
    expect(other).toMatchObject({ status: "declined", declineReason: "listing_taken" });
  });

  it("enforces who may act", async () => {
    const repo = createMockRepository();
    await expect(repo.decideLeaseRequest("lr-tuan", "t-tuan", "accept")).rejects.toThrow("not_allowed");
    await expect(repo.decideLeaseRequest("lr-tuan", "t-aziz", "withdraw")).rejects.toThrow();
    expect((await repo.decideLeaseRequest("lr-tuan", "t-tuan", "withdraw")).status).toBe("withdrawn");
    await expect(repo.decideLeaseRequest("lr-siti", "t-siti", "withdraw")).rejects.toThrow("invalid_transition");
  });
});

it("rejects early or overlapping dates, including concurrent acceptance, while preserving future requests", async () => {
  const repo = createMockRepository();
  const input = { listingId: "l-inha-01", tenantId: "t-aziz", termType: "year" as const };
  await expect(repo.createLeaseRequest({ ...input, moveIn: "2027-01-01" })).rejects.toThrow("unavailable");
  const later = await repo.createLeaseRequest({ ...input, moveIn: "2028-03-01" });
  const result = await Promise.allSettled(["lr-bat", "lr-yuki"].map((id) => repo.decideLeaseRequest(id, "ll-kim", "accept")));
  expect(result.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect((await repo.getLeaseRequest(later.id, input.tenantId))?.status).toBe("pending");
  await expect(repo.createLeaseRequest({ ...input, tenantId: "t-wei", moveIn: "2027-03-01" })).rejects.toThrow("unavailable");
});
