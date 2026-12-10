"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { getRepository } from "@/lib/data";
import { signUpSchema, studentProfileSchema, type SignUpInput, type StudentProfileInput } from "@/lib/domain/student";
import { UI_LOCALES, type UiLocale } from "@/lib/domain/types";
import { emailMatchesUniversity } from "@/lib/domain/universities";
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
  return Boolean(await getRepository().getUniversity(id));
}

/** Demo sign-up: creates a profile and "signs in" via the demo cookie. Real version: Supabase Auth. */
export async function signUp(input: SignUpInput): Promise<FormResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { ok: false, fieldErrors: flatten(parsed.error) };
  const d = parsed.data;
  if (d.role === "tenant" && !(await universityExists(d.student.universityId))) return { ok: false, fieldErrors: { universityId: ["not_found"] } };

  const repo = getRepository();
  const profile = await repo.createProfile({
    role: d.role,
    displayName: d.displayName,
    preferredLanguage: d.preferredLanguage,
    speaks: d.role === "landlord" ? d.speaks : [d.preferredLanguage],
  });
  if (d.role === "tenant") await repo.saveStudentProfile({ userId: profile.id, ...d.student });

  const store = await cookies();
  store.set(USER_COOKIE, profile.id, { path: "/", maxAge: YEAR, sameSite: "lax" });
  const uiLocale: UiLocale = d.role === "landlord" ? "ko" : (UI_LOCALES as readonly string[]).includes(d.preferredLanguage) ? (d.preferredLanguage as UiLocale) : "en";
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
  await getRepository().saveStudentProfile({ userId: user.id, ...parsed.data });
  revalidatePath("/profile");
  revalidatePath("/");
  return { ok: true, redirectTo: "/profile" };
}

export type VerifyResult = { ok: true; status: "verified" | "pending" } | { ok: false; error: "no_profile" | "domain_mismatch" | "invalid_email" | "invalid_file" };

/**
 * University e-mail check. Demo: a matching domain verifies immediately.
 * TODO(verification): send a one-time code to the address and verify it before marking verified.
 */
export async function verifyByUniversityEmail(email: string): Promise<VerifyResult> {
  if (!z.email().safeParse(email).success) return { ok: false, error: "invalid_email" };
  const user = await getCurrentUser();
  const repo = getRepository();
  const sp = await repo.getStudentProfile(user.id);
  if (!sp) return { ok: false, error: "no_profile" };
  const uni = await repo.getUniversity(sp.universityId);
  if (!uni || !emailMatchesUniversity(email, uni)) return { ok: false, error: "domain_mismatch" };
  const now = new Date().toISOString();
  await repo.setVerification(user.id, { status: "verified", method: "university_email", email: email.trim().toLowerCase(), submittedAt: now, reviewedAt: now });
  revalidatePath("/profile");
  return { ok: true, status: "verified" };
}

const MAX_DOC_BYTES = 10 * 1024 * 1024;
const DOC_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/heic"];

/**
 * Admission letter / student ID upload. Demo keeps only the file name and marks it pending for the
 * concierge to review. TODO(storage): upload to the private `student-documents` bucket
 * (`{user_id}/{uuid}`), readable only by the owner and admins.
 */
export async function submitVerificationDocument(form: FormData): Promise<VerifyResult> {
  const file = form.get("document");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_DOC_BYTES || !DOC_TYPES.includes(file.type)) {
    return { ok: false, error: "invalid_file" };
  }
  const user = await getCurrentUser();
  const repo = getRepository();
  if (!(await repo.getStudentProfile(user.id))) return { ok: false, error: "no_profile" };
  await repo.setVerification(user.id, {
    status: "pending",
    method: "document",
    documentName: file.name.slice(0, 120),
    submittedAt: new Date().toISOString(),
  });
  revalidatePath("/profile");
  revalidatePath("/admin");
  return { ok: true, status: "pending" };
}
