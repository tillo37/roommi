import { z } from "zod";
import { FOREIGNER_FLAGS, ROOM_TYPES } from "@/lib/domain/types";

export const MUST_HAVES = [
  "sunlight",
  "quiet",
  "near_station",
  "furnished",
  "washer",
  "aircon",
  "pets",
  "elevator",
  "security",
  "internet_included",
  "low_maintenance_fee",
  "large_space",
] as const;
export type MustHave = (typeof MUST_HAVES)[number];

export const DEAL_BREAKERS = ["semi_basement", "jeonse", "shared_facilities", "noisy", "north_facing", "mold"] as const;
export type DealBreaker = (typeof DEAL_BREAKERS)[number];

/**
 * Structured tenant preferences. Used as the Claude structured-output schema, so it avoids
 * constraints that JSON-schema structured outputs don't support (min/max, formats) — those are
 * enforced by `normalizePreferences` after parsing.
 */
export const preferencesSchema = z.object({
  maxDeposit: z.number().nullable().describe("Maximum deposit (보증금) in KRW. 500만 = 5000000."),
  maxMonthlyRent: z.number().nullable().describe("Maximum monthly rent (월세) in KRW, excluding maintenance fee. 45만 = 450000."),
  anchor: z
    .object({
      anchorId: z.string().nullable().describe("id from the known anchors list if it matches, else null"),
      name: z.string().describe("place the tenant commutes to, e.g. 'Inha University'"),
    })
    .nullable(),
  maxCommuteMinutes: z.number().nullable().describe("Maximum door-to-door commute in minutes, if stated"),
  roomTypes: z.array(z.enum(ROOM_TYPES)),
  mustHaves: z.array(z.enum(MUST_HAVES)),
  dealBreakers: z.array(z.enum(DEAL_BREAKERS)),
  moveInDate: z.string().nullable().describe("Desired move-in date as YYYY-MM-DD (first of month if only a month is given)"),
  leaseMonths: z.number().nullable().describe("Desired lease length in months, if stated"),
  flags: z.array(z.enum(FOREIGNER_FLAGS)).describe("Foreigner-specific needs"),
  question: z
    .string()
    .nullable()
    .describe("If the user asks about Korean rental concepts or risks, the question restated in one sentence; else null"),
});

export type Preferences = z.infer<typeof preferencesSchema>;

export const EMPTY_PREFERENCES: Preferences = {
  maxDeposit: null,
  maxMonthlyRent: null,
  anchor: null,
  maxCommuteMinutes: null,
  roomTypes: [],
  mustHaves: [],
  dealBreakers: [],
  moveInDate: null,
  leaseMonths: null,
  flags: [],
  question: null,
};

const uniq = <T>(xs: T[]): T[] => [...new Set(xs)];

/** Clamp and clean values coming from the model or user edits. */
export function normalizePreferences(p: Preferences): Preferences {
  const money = (v: number | null, max: number) => (v === null || !Number.isFinite(v) || v <= 0 ? null : Math.min(Math.round(v), max));
  const small = (v: number | null, max: number) => (v === null || !Number.isFinite(v) || v <= 0 ? null : Math.min(Math.round(v), max));
  return {
    ...p,
    maxDeposit: money(p.maxDeposit, 2_000_000_000),
    maxMonthlyRent: money(p.maxMonthlyRent, 20_000_000),
    maxCommuteMinutes: small(p.maxCommuteMinutes, 240),
    leaseMonths: small(p.leaseMonths, 60),
    moveInDate: p.moveInDate && z.iso.date().safeParse(p.moveInDate).success ? p.moveInDate : null,
    roomTypes: uniq(p.roomTypes),
    mustHaves: uniq(p.mustHaves),
    dealBreakers: uniq(p.dealBreakers),
    flags: uniq(p.flags),
    question: p.question?.trim() || null,
  };
}

/** Follow-up messages refine earlier preferences: new scalar values win, lists are unioned. */
export function mergePreferences(prev: Preferences, next: Preferences): Preferences {
  return normalizePreferences({
    maxDeposit: next.maxDeposit ?? prev.maxDeposit,
    maxMonthlyRent: next.maxMonthlyRent ?? prev.maxMonthlyRent,
    anchor: next.anchor ?? prev.anchor,
    maxCommuteMinutes: next.maxCommuteMinutes ?? prev.maxCommuteMinutes,
    roomTypes: next.roomTypes.length ? next.roomTypes : prev.roomTypes,
    mustHaves: [...prev.mustHaves, ...next.mustHaves],
    dealBreakers: [...prev.dealBreakers, ...next.dealBreakers],
    moveInDate: next.moveInDate ?? prev.moveInDate,
    leaseMonths: next.leaseMonths ?? prev.leaseMonths,
    flags: [...prev.flags, ...next.flags],
    question: next.question,
  });
}

export function hasSearchCriteria(p: Preferences): boolean {
  return (
    Boolean(p.maxDeposit ?? p.maxMonthlyRent ?? p.anchor ?? p.maxCommuteMinutes ?? p.moveInDate ?? p.leaseMonths) ||
    p.roomTypes.length + p.mustHaves.length + p.dealBreakers.length + p.flags.length > 0
  );
}
