"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { NotAuthorizedError, ValidationError } from "@/lib/data/repository";
import { ADMIN_NOTES_MAX, LEAD_STATUSES, LOST_REASONS, SHORTLIST_MAX, type LeadPatch } from "@/lib/domain/lead";
import { requireAdmin } from "@/lib/session";

const id = z.string().min(1).max(64);
const patchSchema = z.union([
  z.strictObject({ from: z.enum(LEAD_STATUSES), to: z.enum(LEAD_STATUSES), lostReason: z.enum(LOST_REASONS).optional() }),
  z.strictObject({ adminNotes: z.string().trim().max(ADMIN_NOTES_MAX) }),
  z.strictObject({ listingIds: z.array(id).max(SHORTLIST_MAX) }),
]);

const rejected = (e: unknown) => e instanceof ValidationError || e instanceof NotAuthorizedError;

export async function updateLead(leadId: string, patch: LeadPatch): Promise<{ ok: boolean }> {
  const admin = await requireAdmin();
  const lead = id.safeParse(leadId);
  const change = patchSchema.safeParse(patch);
  if (!lead.success || !change.success) return { ok: false };
  try {
    await (await getRepository()).updateLead(admin.id, lead.data, change.data);
  } catch (e) {
    if (rejected(e)) return { ok: false };
    throw e;
  } finally {
    // Also after a rejection: the page was probably out of date.
    revalidatePath("/admin", "layout");
  }
  revalidatePath("/shortlist", "layout");
  return { ok: true };
}

export async function deleteLead(leadId: string): Promise<{ ok: boolean }> {
  const admin = await requireAdmin();
  const lead = id.safeParse(leadId);
  if (!lead.success) return { ok: false };
  try {
    await (await getRepository()).deleteLead(admin.id, lead.data);
  } catch (e) {
    if (rejected(e)) return { ok: false };
    throw e;
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/leads");
}
