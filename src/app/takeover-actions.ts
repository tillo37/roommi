"use server";

import { revalidatePath } from "next/cache";
import { isConnected } from "@/lib/backend";
import { getRepository } from "@/lib/data";
import { NotAuthorizedError, NotFoundError, ValidationError } from "@/lib/data/repository";
import { takeoverSchema, type NewTakeover } from "@/lib/domain/takeover";
import { getCurrentUser } from "@/lib/session";

/** `error` is a key of `leaseRequest.errors`. */
export type TakeoverResult = { ok: true } | { ok: false; error: string };

async function run(change: () => Promise<unknown>): Promise<TakeoverResult> {
  try {
    await change();
  } catch (e) {
    if (e instanceof ValidationError) return { ok: false, error: e.code };
    if (e instanceof NotAuthorizedError || e instanceof NotFoundError) return { ok: false, error: "not_allowed" };
    throw e;
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function postTakeover(raw: NewTakeover): Promise<TakeoverResult> {
  const parsed = takeoverSchema.safeParse(raw);
  // The demo stores no files, so any photo address in it was made up.
  if (!parsed.success || (!isConnected && parsed.data.photoUrls.length)) return { ok: false, error: "invalid" };
  const user = await getCurrentUser();
  return run(async () => (await getRepository()).createTakeover(user.id, parsed.data));
}

export async function stopTakeover(id: string): Promise<TakeoverResult> {
  if (typeof id !== "string" || id.length > 64) return { ok: false, error: "invalid" };
  const user = await getCurrentUser();
  return run(async () => (await getRepository()).cancelTakeover(user.id, id));
}
