"use server";

import { cookies } from "next/headers";
import { DEMO_LEASES, isConnected } from "@/lib/backend";
import { saveDemoLease } from "@/lib/data/mock/demo-leases";
import type { LeaseRequest } from "@/lib/domain/types";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { todayIso } from "@/lib/domain/rent";
import { getRepository } from "@/lib/data";
import { NotAuthorizedError, NotFoundError, ValidationError } from "@/lib/data/repository";
import { DECLINE_REASONS, MAX_TERM_MONTHS, MIN_TERM_MONTHS, TERM_TYPES } from "@/lib/domain/lease-request";
import { getCurrentUser } from "@/lib/session";

export type LeaseRequestResult = { ok: true; id: string; leaseId?: string | null } | { ok: false; error: string };

const requestSchema = z
  .object({
    listingId: z.string().min(1).max(64),
    termType: z.enum(TERM_TYPES),
    customMonths: z.number().int().min(MIN_TERM_MONTHS).max(MAX_TERM_MONTHS).optional(),
    moveIn: z.iso.date(),
    message: z.string().trim().max(1000).optional(),
  })
  .refine((v) => v.termType !== "custom" || v.customMonths !== undefined, { message: "unknown_length" });

function fail(e: unknown): LeaseRequestResult {
  if (e instanceof ValidationError) return { ok: false, error: e.code };
  if (e instanceof NotAuthorizedError) return { ok: false, error: "not_allowed" };
  if (e instanceof NotFoundError) return { ok: false, error: "not_found" };
  throw e;
}

async function refresh(request: LeaseRequest) {
  const { listingId } = request;
  if (!isConnected) {
    const jar = await cookies();
    const value = saveDemoLease(jar.get(DEMO_LEASES)?.value, request);
    if (value)
      jar.set(DEMO_LEASES, value, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 3600, secure: process.env.VERCEL === "1" });
  }
  revalidatePath(`/listings/${listingId}`);
  revalidatePath("/leases");
  revalidatePath("/landlord");
  revalidatePath("/landlord/requests");
  revalidatePath("/landlord/leases");
  revalidatePath("/takeovers", "layout");
}

export async function requestLease(raw: z.input<typeof requestSchema>): Promise<LeaseRequestResult> {
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message === "unknown_length" ? "unknown_length" : "invalid" };
  const today = todayIso();
  if (parsed.data.moveIn < today) return { ok: false, error: "move_in_past" };
  const user = await getCurrentUser();
  try {
    const req = await (
      await getRepository()
    ).createLeaseRequest({ ...parsed.data, message: parsed.data.message || undefined, tenantId: user.id });
    await refresh(req);
    return { ok: true, id: req.id };
  } catch (e) {
    return fail(e);
  }
}

const claimSchema = z.object({ takeoverId: z.string().min(1).max(64), message: z.string().trim().max(1000) });

/** Asks to take over someone's lease. The landlord answers it like any other request. */
export async function claimTakeover(raw: z.input<typeof claimSchema>): Promise<LeaseRequestResult> {
  const parsed = claimSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await getCurrentUser();
  try {
    const { takeoverId, message } = parsed.data;
    const req = await (await getRepository()).claimTakeover(user.id, takeoverId, message || undefined);
    await refresh(req);
    return { ok: true, id: req.id };
  } catch (e) {
    return fail(e);
  }
}

const decisionSchema = z.object({
  id: z.string().min(1).max(64),
  action: z.enum(["accept", "decline", "withdraw"]),
  reason: z.enum(DECLINE_REASONS).optional(),
});

export async function decideLeaseRequest(raw: z.input<typeof decisionSchema>): Promise<LeaseRequestResult> {
  const parsed = decisionSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const user = await getCurrentUser();
  try {
    const r = await (await getRepository()).decideLeaseRequest(parsed.data.id, user.id, parsed.data.action, parsed.data.reason);
    await refresh(r);
    return { ok: true, id: r.id, leaseId: r.leaseId };
  } catch (e) {
    return fail(e);
  }
}
