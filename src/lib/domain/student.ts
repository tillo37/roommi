import { z } from "zod";
import { DEGREE_LEVELS, LANGUAGES, NATIONALITIES, VISA_TYPES, type StudentProfile } from "./types";

/** Rental periods needed to cover inclusive dates (2027-03-01 → 2027-08-31 = 6). */
export function monthsBetween(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  let months = (ey - sy) * 12 + (em - sm);
  // An anniversary begins the next period. Clamp it like addMonthsIso and the SQL lease function.
  const lastDayOfEndMonth = new Date(Date.UTC(ey, em, 0)).getUTCDate();
  if (ed >= Math.min(sd, lastDayOfEndMonth)) months += 1;
  return Math.max(0, months);
}

/** Programs shorter than this are out of scope (they'd need lodging, not a lease). */
export const MIN_PROGRAM_MONTHS = 4;

/** "ZZ" = another country (rendered as "Other"). */
export const NATIONALITY_CODES = [...NATIONALITIES, "ZZ"] as const;

export const studentProfileSchema = z
  .object({
    universityId: z.string().min(1).max(64),
    degreeLevel: z.enum(DEGREE_LEVELS),
    programStart: z.iso.date(),
    programEnd: z.iso.date(),
    visaType: z.enum(VISA_TYPES),
    nationality: z.enum(NATIONALITY_CODES),
    budgetDeposit: z.number().int().min(0).max(1_000_000_000),
    budgetMonthly: z.number().int().min(0).max(10_000_000),
    arrivalDate: z.iso.date().nullable(),
    stillAbroad: z.boolean(),
    visaExpiry: z.iso.date().nullable(),
  })
  .refine((v) => v.programEnd > v.programStart, { path: ["programEnd"], message: "end_before_start" })
  .refine((v) => monthsBetween(v.programStart, v.programEnd) >= MIN_PROGRAM_MONTHS, { path: ["programEnd"], message: "too_short" });

export type StudentProfileInput = z.input<typeof studentProfileSchema>;

const base = {
  displayName: z.string().trim().min(2).max(60),
  preferredLanguage: z.enum(LANGUAGES),
};

export const signUpSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("tenant"), ...base, student: studentProfileSchema }),
  z.object({ role: z.literal("landlord"), ...base, speaks: z.array(z.enum(LANGUAGES)).min(1) }),
]);
export type SignUpInput = z.input<typeof signUpSchema>;

export function isVerified(p: Pick<StudentProfile, "verification"> | null | undefined): boolean {
  return p?.verification.status === "verified";
}
