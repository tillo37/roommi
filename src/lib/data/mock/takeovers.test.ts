import { expect, it } from "vitest";
import { handoverOptions } from "@/lib/domain/takeover";
import { todayIso } from "@/lib/domain/rent";
import { mockTransitEstimate } from "@/lib/domain/geo";
import { SEED_UNIVERSITIES } from "@/lib/domain/universities";
import { createMockRepository } from "./mock-repository";

it("moves the rest of a lease to the student the landlord approves", async () => {
  const repo = createMockRepository();
  const offer = (await repo.listTakeovers("t-aziz")).find((x) => x.id === "to-zhang")!;
  expect(offer).toMatchObject({ status: "open", mine: false, months: 6, listing: { addressKo: "" } });
  expect(JSON.stringify(offer)).not.toContain("t-zhang");
  const claim = await repo.claimTakeover("t-aziz", offer.id, "Hello");
  const rival = await repo.claimTakeover("t-mai", offer.id);
  await expect(repo.claimTakeover("t-aziz", offer.id)).rejects.toThrow("duplicate_request");
  await expect(repo.claimTakeover("t-zhang", offer.id)).rejects.toThrow();
  const before = await repo.listPayments("lease-zhang");
  const { leaseId } = await repo.decideLeaseRequest(claim.id, "ll-kim", "accept");
  const [old, next] = [(await repo.getLease("lease-zhang", "t-zhang"))!, (await repo.getLease(leaseId!, "t-aziz"))!];
  expect(old.endDate < offer.handover).toBe(true);
  expect(next).toMatchObject({ startDate: offer.handover, endDate: offer.endDate, monthlyRent: offer.monthlyRent });
  const after = [await repo.listPayments(old.id), await repo.listPayments(next.id)];
  expect(after.map((p) => p.length)).toEqual([6, 6]);
  expect(after.flat().map((p) => p.id)).toEqual(before.map((p) => p.id));
  expect(await repo.getLeaseRequest(rival.id, "t-mai")).toMatchObject({ status: "declined", declineReason: "listing_taken" });
  expect((await repo.listTakeovers("t-elena")).map((x) => x.id)).not.toContain(offer.id);
});

it("lets a tenant post and take back an offer, but not after paying ahead", async () => {
  const repo = createMockRepository();
  const lease = (await repo.getLease("lease-aziz", "t-aziz"))!;
  const payments = await repo.listPayments(lease.id);
  const { date: handover } = handoverOptions(lease, payments, todayIso())[0];
  const post = { leaseId: lease.id, handover, note: "", photoUrls: [] };
  await expect(repo.createTakeover("t-mai", post)).rejects.toThrow();
  const offer = await repo.createTakeover("t-aziz", post);
  await expect(repo.createTakeover("t-aziz", post)).rejects.toThrow("invalid");
  const claim = await repo.claimTakeover("t-mai", offer.id);
  const month = payments.find((p) => p.periodMonth === handover.slice(0, 7))!;
  await repo.savePayment({ ...month, paidAt: new Date().toISOString() });
  await expect(repo.decideLeaseRequest(claim.id, "ll-kim", "accept")).rejects.toThrow("unavailable");
  await repo.cancelTakeover("t-aziz", offer.id);
  expect(await repo.getLeaseRequest(claim.id, "t-mai")).toMatchObject({ status: "declined", declineReason: "takeover_cancelled" });
  expect(await repo.getLeaseTakeover(lease.id, "t-aziz")).toBeNull();
  await expect(repo.createTakeover("t-aziz", post)).rejects.toThrow("invalid");
});

it("keeps the walk in the sample title true", async () => {
  const offer = (await createMockRepository().listTakeovers("t-aziz")).find((x) => x.id === "to-zhang")!;
  expect(offer.listing.title).toContain("6 min to Inha");
  expect(
    mockTransitEstimate(
      offer.listing,
      SEED_UNIVERSITIES.find((u) => u.id === "inha")!,
    ),
  ).toMatchObject({ mode: "walk", minutes: 6 });
});
