"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { isConnected } from "@/lib/backend";
import { getRepository } from "@/lib/data";
import { signUpSchema, studentProfileSchema, type SignUpInput, type StudentProfileInput } from "@/lib/domain/student";
import { UI_LOCALES, type UiLocale } from "@/lib/domain/types";

import { LOCALE_COOKIE, USER_COOKIE, getCurrentUser } from "@/lib/session";

const YEAR = 60 * 60 * 24 * 365;

export type FormResult = { ok: true; redirectTo?: string } | { ok: false; fieldErrors: Record<string, string[]> };

function flatten(error: z.ZodError): Record<string, string[]> {
  // Nested student fields come back as "student.programEnd" style keys.
  const out: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.filter((p) => p !== "student").join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

async function universityExists(id: string): Promise<boolean> {
  return Boolean(await (await getRepository()).getUniversity(id));
}

/** Demo sign-up: creates a profile and "signs in" via the demo cookie. Real version: Supabase Auth. */
export async function signUp(input: SignUpInput): Promise<FormResult> {
  if (isConnected) return { ok: false, fieldErrors: { _: ["invalid"] } };
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: flatten(parsed.error) };
  const d = parsed.data;
  if (d.role === "tenant" && !(await universityExists(d.student.universityId)))
    return { ok: false, fieldErrors: { universityId: ["not_found"] } };

  const repo = await getRepository();
  const profile = await repo.createProfile({
    role: d.role,
    displayName: d.displayName,
    preferredLanguage: d.preferredLanguage,
    speaks: d.role === "landlord" ? d.speaks : [d.preferredLanguage],
  });
  if (d.role === "tenant") await repo.saveStudentProfile({ userId: profile.id, ...d.student });

  const store = await cookies();
  store.set(USER_COOKIE, profile.id, { path: "/", maxAge: YEAR, sameSite: "lax" });
  const uiLocale: UiLocale =
    d.role === "landlord"
      ? "ko"
      : (UI_LOCALES as readonly string[]).includes(d.preferredLanguage)
        ? (d.preferredLanguage as UiLocale)
        : "en";
  store.set(LOCALE_COOKIE, uiLocale, { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
  return { ok: true, redirectTo: d.role === "landlord" ? "/landlord" : "/" };
}

export async function saveStudentProfile(input: StudentProfileInput): Promise<FormResult> {
  const parsed = studentProfileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: flatten(parsed.error) };
  const user = await getCurrentUser();
  if (user.role !== "tenant") return { ok: false, fieldErrors: { _: ["not_student"] } };
  if (!(await universityExists(parsed.data.universityId))) return { ok: false, fieldErrors: { universityId: ["not_found"] } };
  await (await getRepository()).saveStudentProfile({ userId: user.id, ...parsed.data });
  revalidatePath("/profile");
  revalidatePath("/");
  return { ok: true, redirectTo: "/profile" };
}
