"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRepository, type Repository } from "@/lib/data";
import { NotAuthorizedError, NotFoundError, ValidationError } from "@/lib/data/repository";
import { requireAdmin } from "@/lib/session";

const schema = z.object({ id: z.string().min(1).max(64), on: z.boolean() });

async function moderate(
  id: string,
  on: boolean,
  run: (repo: Repository, adminId: string, input: z.infer<typeof schema>) => Promise<void>,
): Promise<{ ok: boolean }> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse({ id, on });
  if (!parsed.success) return { ok: false };
  try {
    await run(await getRepository(), admin.id, parsed.data);
  } catch (e) {
    if (e instanceof ValidationError || e instanceof NotAuthorizedError || e instanceof NotFoundError) return { ok: false };
    throw e;
  }
  // Listings and badges appear across the student, landlord and admin areas.
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function suspendListing(listingId: string, suspended: boolean): Promise<{ ok: boolean }> {
  return moderate(listingId, suspended, (repo, admin, { id, on }) => repo.setListingSuspended(admin, id, on));
}

export async function verifyLandlord(landlordId: string, verified: boolean): Promise<{ ok: boolean }> {
  return moderate(landlordId, verified, (repo, admin, { id, on }) => repo.setLandlordVerified(admin, id, on));
}
