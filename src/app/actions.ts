"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { todayIso } from "@/lib/domain/rent";
import { isConnected } from "@/lib/backend";
import { getRepository } from "@/lib/data";
import { newListingSchema } from "@/lib/domain/listing-schema";
import { DEPOSIT_ACTORS, applyDepositCommand, canApply, type DepositCommand, type DepositError } from "@/lib/domain/deposit-machine";
import { LANGUAGES, MOVE_OUT_ITEM_KEYS, UI_LOCALES } from "@/lib/domain/types";
import { DISTANCES, HOME_SIZES, MOVE_SERVICES, estimateMove } from "@/lib/moving/estimate";
import { getPaymentProvider } from "@/lib/payments";
import { LOCALE_COOKIE, USER_COOKIE, getCurrentUser } from "@/lib/session";

const YEAR = 60 * 60 * 24 * 365;

// ── Session / settings ────────────────────────────────────────────────

export async function switchDemoUser(userId: string): Promise<void> {
  if (isConnected || !/^(ll-|t-|admin-)/.test(userId)) return;
  const profile = await (await getRepository()).getProfile(userId);
  if (!profile) return;
  const store = await cookies();
  store.set(USER_COOKIE, profile.id, { path: "/", maxAge: YEAR, sameSite: "lax" });
  // Let the locale follow the role default (landlords → Korean) unless explicitly chosen later.
  store.delete(LOCALE_COOKIE);
  redirect(profile.role === "admin" ? "/admin" : profile.role === "landlord" ? "/landlord" : "/");
}

export async function setUiLocale(locale: string): Promise<void> {
  const parsed = z.enum(UI_LOCALES).safeParse(locale);
  if (!parsed.success) return;
  (await cookies()).set(LOCALE_COOKIE, parsed.data, { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setChatLanguage(language: string): Promise<void> {
  const parsed = z.enum(LANGUAGES).safeParse(language);
  if (!parsed.success) return;
  const user = await getCurrentUser();
  // The UI falls back to the chat language when no UI locale was chosen. Pin the UI language the
  // user is looking at right now, so changing the chat language never changes the app language.
  const store = await cookies();
  if (!store.get(LOCALE_COOKIE)) {
    store.set(LOCALE_COOKIE, await getLocale(), { path: "/", maxAge: YEAR, sameSite: "lax" });
  }
  await (await getRepository()).updateProfile(user.id, { preferredLanguage: parsed.data });
  revalidatePath("/", "layout");
}

// ── Favorites & viewings ──────────────────────────────────────────────

export async function toggleFavorite(listingId: string): Promise<boolean> {
  const user = await getCurrentUser();
  const saved = await (await getRepository()).toggleFavorite(user.id, listingId);
  revalidatePath("/saved");
  return saved;
}

const viewingSchema = z.object({
  listingId: z.string().min(1),
  mode: z.enum(["in_person", "video"]),
  slots: z
    .array(z.iso.datetime({ offset: true }).or(z.iso.datetime()))
    .min(1)
    .max(3),
  note: z.string().max(500).optional(),
});

export async function requestViewing(input: z.input<typeof viewingSchema>): Promise<{ ok: boolean }> {
  const parsed = viewingSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const now = Date.now();
  const future = parsed.data.slots.filter((s) => new Date(s).getTime() > now);
  if (!future.length) return { ok: false };
  const user = await getCurrentUser();
  if (user.role !== "tenant") return { ok: false };
  await (
    await getRepository()
  ).createViewingRequest({
    listingId: parsed.data.listingId,
    tenantId: user.id,
    mode: parsed.data.mode,
    slots: future,
    ...(parsed.data.note ? { note: parsed.data.note } : {}),
  });
  revalidatePath("/profile");
  revalidatePath("/landlord");
  return { ok: true };
}

export async function respondToViewing(requestId: string, accept: string | null): Promise<void> {
  const user = await getCurrentUser();
  await (await getRepository()).respondToViewingRequest(user.id, requestId, accept ? { accept } : { decline: true });
  revalidatePath("/landlord");
  revalidatePath("/landlord/requests");
}

// ── Chat ──────────────────────────────────────────────────────────────

export async function startConversation(listingId: string): Promise<void> {
  const user = await getCurrentUser();
  const conv = await (await getRepository()).getOrCreateConversation(listingId, user.id);
  redirect(`/chats/${conv.id}`);
}

// ── Listings (landlord) ───────────────────────────────────────────────

export type CreateListingResult = { ok: true; id: string } | { ok: false; fieldErrors: Record<string, string[]> };

export async function createListing(raw: unknown, uploads: string[] = []): Promise<CreateListingResult> {
  const parsed = newListingSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]> };
  }
  const user = await getCurrentUser();
  const { photoCount, ...input } = parsed.data;
  if (
    user.role !== "landlord" ||
    (isConnected &&
      (!Array.isArray(uploads) ||
        uploads.length !== photoCount ||
        !uploads.every(
          (path) => typeof path === "string" && path.startsWith(user.id + "/") && /^[0-9a-f-]+\/[0-9a-f-]+\.(jpg|png|webp)$/.test(path),
        )))
  )
    return { ok: false, fieldErrors: { photoCount: ["invalid"] } };
  const kinds = ["room", "kitchen", "bathroom", "building", "neighbourhood"];
  const seed = `${user.id}-${Date.now().toString(36)}`;
  const listing = await (
    await getRepository()
  ).createListing(user.id, {
    ...input,
    photoUrls: isConnected
      ? uploads
      : Array.from({ length: photoCount }, (_, i) => `/api/placeholder/${seed}-${i}?kind=${kinds[i % kinds.length]}`),
  });
  revalidatePath("/landlord");
  revalidatePath("/");
  return { ok: true, id: listing.id };
}

export async function setListingStatus(listingId: string, status: "published" | "draft" | "archived"): Promise<void> {
  const user = await getCurrentUser();
  await (await getRepository()).setListingStatus(user.id, listingId, status);
  revalidatePath("/landlord");
  revalidatePath("/");
}

// ── Payments (demo) ───────────────────────────────────────────────────

export async function payRent(leaseId: string, paymentId: string): Promise<{ ok: boolean; receiptNo?: string }> {
  const user = await getCurrentUser();
  const repo = await getRepository();
  const lease = await repo.getLease(leaseId, user.id);
  if (isConnected || !lease || lease.tenantId !== user.id) return { ok: false };
  const payment = (await repo.listPayments(leaseId)).find((p) => p.id === paymentId);
  if (!payment || payment.paidAt) return { ok: false };
  const result = await getPaymentProvider().charge({
    amount: payment.amount,
    orderId: payment.id,
    description: `Rent ${payment.periodMonth}`,
    customerId: user.id,
  });
  if (!result.ok) return { ok: false };
  await repo.savePayment({ ...payment, paidAt: result.paidAt, receiptNo: result.receiptNo, providerRef: result.providerRef });
  revalidatePath(`/leases/${leaseId}`);
  revalidatePath(`/landlord/leases/${leaseId}`);
  return { ok: true, receiptNo: result.receiptNo };
}

const depositCommandSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("fund") }),
  z.object({ type: z.literal("release_on_move_in") }),
  z.object({ type: z.literal("request_refund") }),
  z.object({ type: z.literal("confirm_refund"), refundAmount: z.number().int().nonnegative().optional() }),
  z.object({ type: z.literal("dispute"), reason: z.string().max(1000) }),
  z.object({ type: z.literal("resolve_dispute"), refundAmount: z.number().int().nonnegative(), note: z.string().max(500).optional() }),
]);

export async function runDepositCommand(
  leaseId: string,
  raw: z.input<typeof depositCommandSchema>,
): Promise<{ ok: true } | { ok: false; error: DepositError | "forbidden" }> {
  const parsed = depositCommandSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid_transition" };
  const user = await getCurrentUser();
  const repo = await getRepository();
  const lease = await repo.getLease(leaseId, user.id);
  if (isConnected) return { ok: false, error: "forbidden" };
  const deposit = await repo.getDeposit(leaseId);
  if (!lease || !deposit) return { ok: false, error: "forbidden" };
  const side = lease.tenantId === user.id ? "tenant" : "landlord";
  if (!DEPOSIT_ACTORS[parsed.data.type].includes(side)) return { ok: false, error: "forbidden" };

  if (!canApply(deposit.status, parsed.data.type)) return { ok: false, error: "invalid_transition" };
  if (parsed.data.type === "fund") {
    const charge = await getPaymentProvider().charge({
      amount: deposit.amount,
      orderId: deposit.id,
      description: "Deposit",
      customerId: user.id,
    });
    if (!charge.ok) return { ok: false, error: "invalid_transition" };
  }

  const command: DepositCommand =
    parsed.data.type === "request_refund" ? { type: "request_refund", moveOut: await repo.getMoveOutReport(leaseId) } : parsed.data;
  const result = applyDepositCommand(deposit, command, {
    actorId: user.id,
    now: new Date().toISOString(),
    eventId: `de-${Date.now().toString(36)}`,
  });
  if (!result.ok) return { ok: false, error: result.error };
  await repo.saveDeposit(result.deposit);
  revalidatePath(`/leases/${leaseId}`);
  revalidatePath(`/landlord/leases/${leaseId}`);
  return { ok: true };
}

const moveOutSchema = z.object({
  revision: z.string().nullable(),
  items: z.array(z.object({ key: z.enum(MOVE_OUT_ITEM_KEYS), ok: z.boolean(), note: z.string().max(300).optional() })),
  photoUrls: z.array(z.string().max(500)).max(20),
  proposedDeduction: z.number().int().nonnegative(),
  confirm: z.boolean(),
});

export async function saveMoveOut(leaseId: string, raw: z.input<typeof moveOutSchema>): Promise<{ ok: boolean }> {
  const parsed = moveOutSchema.safeParse(raw);
  if (!parsed.success) return { ok: false };
  const user = await getCurrentUser();
  const repo = await getRepository();
  const lease = await repo.getLease(leaseId, user.id);
  if (isConnected || !lease) return { ok: false };
  const existing = await repo.getMoveOutReport(leaseId);
  if ((existing?.updatedAt ?? null) !== parsed.data.revision) return { ok: false };
  const isTenant = lease.tenantId === user.id;
  const now = new Date().toISOString();
  const changed =
    !existing ||
    JSON.stringify(existing.items) !== JSON.stringify(parsed.data.items) ||
    existing.proposedDeduction !== parsed.data.proposedDeduction ||
    JSON.stringify(existing.photoUrls) !== JSON.stringify(parsed.data.photoUrls);
  // Any change to the report invalidates the other side's confirmation.
  const tenantConfirmedAt = isTenant
    ? parsed.data.confirm
      ? now
      : changed
        ? null
        : (existing?.tenantConfirmedAt ?? null)
    : changed
      ? null
      : changed
        ? null
        : (existing?.tenantConfirmedAt ?? null);
  const landlordConfirmedAt = !isTenant
    ? parsed.data.confirm
      ? now
      : changed
        ? null
        : (existing?.landlordConfirmedAt ?? null)
    : changed
      ? null
      : changed
        ? null
        : (existing?.landlordConfirmedAt ?? null);
  await repo.saveMoveOutReport({
    leaseId,
    items: parsed.data.items,
    photoUrls: parsed.data.photoUrls,
    proposedDeduction: parsed.data.proposedDeduction,
    tenantConfirmedAt,
    landlordConfirmedAt,
    updatedAt: now,
  });
  revalidatePath(`/leases/${leaseId}`);
  revalidatePath(`/landlord/leases/${leaseId}`);
  return { ok: true };
}

// ── Moving ────────────────────────────────────────────────────────────

const movingSchema = z.object({
  leaseId: z.string().max(64).nullable(),
  fromAddress: z.string().trim().min(2).max(200),
  toAddress: z.string().trim().min(2).max(200),
  moveDate: z.iso.date(),
  homeSize: z.enum(HOME_SIZES),
  service: z.enum(MOVE_SERVICES),
  distance: z.enum(DISTANCES),
  floorsWithoutElevator: z.number().int().min(0).max(30),
  storageDays: z.number().int().min(1).max(365).nullable(),
  contactLanguage: z.enum(LANGUAGES),
  note: z.string().trim().max(500).optional(),
});

export type MovingRequestResult = { ok: true } | { ok: false; fieldErrors: Record<string, string[]> };

/**
 * Demo: stores the request with the estimate. TODO(partners): forward to partner movers' quote
 * APIs (or email) and collect their quotes back into the request.
 */
export async function requestMovingQuotes(input: z.input<typeof movingSchema>): Promise<MovingRequestResult> {
  const parsed = movingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors };
  const today = todayIso();
  if (parsed.data.moveDate < today) return { ok: false, fieldErrors: { moveDate: ["past"] } };
  const user = await getCurrentUser();
  const repo = await getRepository();
  if (parsed.data.leaseId && !(await repo.getLease(parsed.data.leaseId, user.id))) {
    return { ok: false, fieldErrors: { leaseId: ["not_found"] } };
  }
  const estimate = estimateMove({
    service: parsed.data.service,
    size: parsed.data.homeSize,
    distance: parsed.data.distance,
    floorsWithoutElevator: parsed.data.floorsWithoutElevator,
    date: parsed.data.moveDate,
    storageDays: parsed.data.storageDays ?? undefined,
  });
  const { note, ...rest } = parsed.data;
  await repo.createMovingRequest({
    ...rest,
    ...(!isConnected ? { fromAddress: "Demo A", toAddress: "Demo B" } : {}),
    ...(note ? { note } : {}),
    tenantId: user.id,
    estimateMin: estimate.min,
    estimateMax: estimate.max,
  });
  revalidatePath("/moving");
  return { ok: true };
}

export async function cancelMovingRequest(id: string): Promise<void> {
  const user = await getCurrentUser();
  await (await getRepository()).cancelMovingRequest(user.id, id);
  revalidatePath("/moving");
}
