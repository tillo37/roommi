import { test, expect } from "vitest";
import { createMockRepository } from "./mock-repository";
import { restoreDemoLeases, saveDemoLease } from "./demo-leases";

test("a student request survives different instances for the landlord and student without copying personal text", async () => {
  const first = createMockRepository();
  const request = await first.createLeaseRequest({
    listingId: "l-songdo-05",
    tenantId: "t-aziz",
    termType: "semester",
    moveIn: "2027-03-01",
    message: "private note",
  });
  const pending = saveDemoLease(undefined, request)!;
  expect(Buffer.from(pending, "base64url").toString()).not.toContain("private note");
  const second = createMockRepository();
  await restoreDemoLeases(second, pending);
  const accepted = await second.decideLeaseRequest(request.id, request.landlordId, "accept");
  const state = saveDemoLease(pending, accepted);
  const third = createMockRepository();
  for (const repo of [first, second, third]) {
    await restoreDemoLeases(repo, state);
    await restoreDemoLeases(repo, state);
    const lease = await repo.getLease(accepted.leaseId!, request.tenantId);
    expect(lease?.endDate).toBe("2027-08-31");
    expect(await repo.listPayments(lease!.id)).toHaveLength(6);
    expect((await repo.listLeases(request.tenantId)).filter((l) => l.listingId === request.listingId)).toHaveLength(1);
  }
});
test("a takeover claim and its approval survive a different instance", async () => {
  const first = createMockRepository();
  const [offer] = await first.listTakeovers("t-aziz");
  const claim = await first.claimTakeover("t-aziz", offer.id);
  const pending = saveDemoLease(undefined, claim)!;
  const second = createMockRepository();
  await restoreDemoLeases(second, pending);
  const accepted = await second.decideLeaseRequest(claim.id, claim.landlordId, "accept");
  const third = createMockRepository();
  await restoreDemoLeases(third, saveDemoLease(pending, accepted));
  expect(await third.getLease(accepted.leaseId!, "t-aziz")).toMatchObject({ startDate: offer.handover, endDate: offer.endDate });
});
test("a broken or unrelated cookie cannot create a demo lease", async () => {
  const repo = createMockRepository();
  const before = await repo.listLeaseRequests("t-aziz");
  await restoreDemoLeases(repo, "malformed");
  await restoreDemoLeases(
    repo,
    Buffer.from(JSON.stringify([{ id: "lr-abc", tenantId: "admin", status: "accepted" }])).toString("base64url"),
  );
  expect(await repo.listLeaseRequests("t-aziz")).toEqual(before);
});
