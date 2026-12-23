import { z } from "zod";
import { median, tally, weeklyCounts } from "./admin";
import { mockTransitEstimate, type CommuteEstimate, type LatLng } from "./geo";
import { addDays, AVAILABILITY_GRACE_DAYS } from "./lease-fit";
import { checkTerm, MAX_TERM_MONTHS, MIN_TERM_MONTHS, SEMESTER_MONTHS } from "./lease-request";
import { NATIONALITY_CODES } from "./student";
import { UI_LOCALES, type Listing } from "./types";

/** The order the team works through. `lost` can follow any open status. */
export const LEAD_STEPS = ["new", "contacted", "viewing_sent", "matched", "lease_signed"] as const;
export const LEAD_STATUSES = [...LEAD_STEPS, "lost"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LOST_REASONS = ["found_elsewhere", "no_fit", "budget", "no_reply", "other"] as const;
export type LostReason = (typeof LOST_REASONS)[number];

export const CONTACT_METHODS = ["email", "kakao", "telegram", "wechat", "whatsapp", "phone"] as const;
export type ContactMethod = (typeof CONTACT_METHODS)[number];

/** Six months is a semester, twelve a year. */
export const LEAD_STAYS = [6, 12, 24, 36] as const;
export const SHORTLIST_MAX = 10;
export const ADMIN_NOTES_MAX = 4000;

export const leadSchema = z
  .object({
    name: z.string().trim().min(1).max(60),
    contactMethod: z.enum(CONTACT_METHODS),
    contact: z.string().trim().min(2).max(120),
    language: z.enum(UI_LOCALES),
    universityId: z.string().min(1).max(64),
    nationality: z.enum(NATIONALITY_CODES),
    moveIn: z.iso.date(),
    stayMonths: z.number().int().min(MIN_TERM_MONTHS).max(MAX_TERM_MONTHS),
    budgetDeposit: z.number().int().min(0).max(1_000_000_000),
    budgetMonthly: z.number().int().min(10_000).max(10_000_000),
    note: z.string().trim().max(1000),
  })
  .refine((v) => v.contactMethod !== "email" || z.email().safeParse(v.contact).success, { path: ["contact"], message: "invalid" })
  .refine((v) => v.contactMethod !== "phone" || /^\+?[\d\s()-]{7,20}$/.test(v.contact), { path: ["contact"], message: "invalid" });

export type NewLead = z.output<typeof leadSchema>;

/** Someone who asked the team to find them a home. They don't need an account. */
export interface Lead extends NewLead {
  id: string;
  status: LeadStatus;
  lostReason: LostReason | null;
  /** Written by the team and never shown to the student. */
  adminNotes: string;
  listingIds: string[];
  /** Whoever has it can open the shortlist, so it must be unguessable. */
  shortlistToken: string;
  createdAt: string;
  matchedAt: string | null;
}

export type LeadPatch = { from: LeadStatus; to: LeadStatus; lostReason?: LostReason } | { adminNotes: string } | { listingIds: string[] };

/** What a shortlist link shows. Leaves out the student's name and contact, because links get forwarded. */
export interface Shortlist extends Pick<Lead, "universityId" | "moveIn" | "stayMonths"> {
  listings: Listing[];
}

export function nextLeadStep(status: LeadStatus): LeadStatus | null {
  if (status === "lost") return null;
  return LEAD_STEPS[LEAD_STEPS.indexOf(status) + 1] ?? null;
}

/** One step at a time, so two admins can't skip a step by clicking at once. A lost lead can be picked up again. */
export function canMoveLead(from: LeadStatus, to: LeadStatus): boolean {
  if (from === "lost") return to === "contacted";
  if (to === "lost") return from !== "lease_signed";
  return nextLeadStep(from) === to;
}

export function summarizeLeads(leads: Lead[], now: Date) {
  const matched = leads.filter((l) => l.status === "matched" || l.status === "lease_signed");
  return {
    waiting: leads.filter((l) => l.status === "new").length,
    open: leads.filter((l) => l.status !== "lost" && l.status !== "lease_signed").length,
    matched: { count: matched.length, of: leads.length },
    medianMatchDays: median(
      matched.flatMap((l) => (l.matchedAt ? [(Date.parse(l.matchedAt) - Date.parse(l.createdAt)) / 86_400_000] : [])),
    ),
    weekly: weeklyCounts(
      leads.map((l) => l.createdAt),
      now,
    ),
    universities: tally(leads.map((l) => l.universityId)),
    nationalities: tally(leads.map((l) => l.nationality)),
  };
}

/** Why a home doesn't match what the student asked for. */
export type HomeIssue = "deposit" | "rent" | "move_in" | "term";

export interface HomeSuggestion {
  listing: Listing;
  commute: CommuteEstimate;
  issues: HomeIssue[];
}

export function homeIssues(lead: Pick<Lead, "budgetDeposit" | "budgetMonthly" | "moveIn" | "stayMonths">, listing: Listing): HomeIssue[] {
  const issues: HomeIssue[] = [];
  if (listing.deposit > lead.budgetDeposit) issues.push("deposit");
  if (listing.monthlyRent > lead.budgetMonthly) issues.push("rent");
  if (listing.availableFrom > addDays(lead.moveIn, AVAILABILITY_GRACE_DAYS)) issues.push("move_in");
  if (checkTerm(listing, lead.stayMonths === SEMESTER_MONTHS ? "semester" : "custom", lead.stayMonths).length) issues.push("term");
  return issues;
}

/** Best matches first, then the shortest commute. */
export function suggestHomes(lead: Lead, listings: Listing[], campus: LatLng): HomeSuggestion[] {
  return listings
    .filter((l) => l.status === "published" && l.acceptsForeignStudents)
    .map((listing) => ({ listing, commute: mockTransitEstimate(listing, campus), issues: homeIssues(lead, listing) }))
    .sort((a, b) => a.issues.length - b.issues.length || a.commute.minutes - b.commute.minutes);
}
