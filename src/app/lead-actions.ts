"use server";

import { getLocale } from "next-intl/server";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { getRepository } from "@/lib/data";
import { ValidationError } from "@/lib/data/repository";
import { leadSchema } from "@/lib/domain/lead";
import { todayIso } from "@/lib/domain/rent";

export type LeadFormInput = Omit<z.input<typeof leadSchema>, "language">;
export type LeadFormResult = { ok: true } | { ok: false; fields: string[]; error: "invalid" | "rate_limited" };

/** Public: works without an account. `website` is a hidden field that only bots fill in. */
export async function submitLead(input: LeadFormInput, consent: boolean, website: string): Promise<LeadFormResult> {
  const parsed = leadSchema.safeParse({ ...input, language: await getLocale() });
  const fields = parsed.success ? [] : [...new Set(parsed.error.issues.map((i) => String(i.path[0])))];
  if (parsed.success && parsed.data.moveIn < todayIso()) fields.push("moveIn");
  if (consent !== true) fields.push("consent");
  if (!parsed.success || fields.length) return { ok: false, fields, error: "invalid" };
  if (website) return { ok: true };
  try {
    await (await getRepository()).createLead(parsed.data);
  } catch (e) {
    if (e instanceof ValidationError) return { ok: false, fields: [], error: e.code === "rate_limited" ? "rate_limited" : "invalid" };
    throw e;
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}
