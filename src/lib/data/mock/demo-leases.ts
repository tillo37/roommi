import { z } from "zod";
import { TERM_TYPES, DECLINE_REASONS, LEASE_REQUEST_STATUSES } from "@/lib/domain/lease-request";
import type { LeaseRequest } from "@/lib/domain/types";
import { NotAuthorizedError, NotFoundError, ValidationError } from "../repository";
import { seedProfiles, seedListings, seedLeaseRequests, seedRentedHomes, seedTakeovers } from "./seed";
import type { MockRepository } from "./mock-repository";

// Untrusted, short-lived browser state for the fictional walkthrough only.
// Never copy names, messages, financial fields, or user-created homes here.
const sample = z.object({
  id: z.string().regex(/^lr-[a-z0-9]{1,24}$/),
  listingId: z.string().refine((id) => [...seedListings, ...seedRentedHomes].some((l) => l.id === id)),
  tenantId: z.string().refine((id) => seedProfiles.some((p) => p.id === id && p.role === "tenant")),
  // Only the sample offers exist on every server. One a visitor posts lives in memory.
  takeoverId: z
    .string()
    .refine((id) => seedTakeovers.some((t) => t.id === id))
    .nullish(),
  termType: z.enum(TERM_TYPES),
  months: z.number().int().min(4).max(48),
  moveIn: z.iso.date(),
  status: z.enum(LEASE_REQUEST_STATUSES),
  declineReason: z.enum(DECLINE_REASONS).optional(),
});
const LIMIT = 8;
function decode(value?: string): z.infer<typeof sample>[] {
  if (!value || value.length > 3200) return [];
  try {
    return z
      .array(sample)
      .max(LIMIT)
      .parse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")));
  } catch {
    return [];
  }
}

export function saveDemoLease(value: string | undefined, request: LeaseRequest) {
  const entry = sample.safeParse(request);
  if (!entry.success) return;
  const entries = decode(value).filter((item) => item.id !== request.id);
  entries.push(entry.data);
  return Buffer.from(JSON.stringify(entries.slice(-LIMIT))).toString("base64url");
}

// Re-run domain validation on a cold instance. Only the mock repository can
// replay events. Real leases are always loaded from authenticated Postgres.
export async function restoreDemoLeases(repo: MockRepository, value?: string) {
  for (const entry of decode(value)) {
    try {
      let request = await repo.getLeaseRequest(entry.id, entry.tenantId);
      if (!request) {
        if (seedLeaseRequests.some((r) => r.id === entry.id)) continue;
        request = entry.takeoverId
          ? await repo.claimTakeover(entry.tenantId, entry.takeoverId, undefined, entry.id)
          : await repo.createLeaseRequest(
              {
                listingId: entry.listingId,
                tenantId: entry.tenantId,
                moveIn: entry.moveIn,
                customMonths: entry.months,
                termType: entry.termType,
              },
              entry.id,
            );
      }
      if (
        request.status !== "pending" ||
        entry.status === "pending" ||
        entry.listingId !== request.listingId ||
        entry.tenantId !== request.tenantId
      )
        continue;
      if (entry.status === "withdrawn") await repo.decideLeaseRequest(entry.id, request.tenantId, "withdraw");
      else
        await repo.decideLeaseRequest(
          entry.id,
          request.landlordId,
          entry.status === "accepted" ? "accept" : "decline",
          entry.declineReason,
        );
    } catch (e) {
      // An old cookie may refer to a home that is now taken or no longer offered.
      if (!(e instanceof NotFoundError || e instanceof NotAuthorizedError || e instanceof ValidationError)) throw e;
    }
  }
}
