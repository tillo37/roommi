import { addDays } from "./lease-fit";
import { monthsBetween } from "./student";
import type { Listing } from "./types";

/** How long a student asks to rent: aligned to the academic calendar. */
export const TERM_TYPES = ["semester", "year", "until_graduation", "custom"] as const;
export type TermType = (typeof TERM_TYPES)[number];

export const SEMESTER_MONTHS = 6;
export const YEAR_MONTHS = 12;
/** Below this, it's lodging (Tourism Promotion Act), not a residential lease. */
export const MIN_TERM_MONTHS = 4;
export const MAX_TERM_MONTHS = 48;

export function addMonthsIso(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, lastDay));
  return target.toISOString().slice(0, 10);
}

/** Last day of a lease that starts on `start` and runs `months` months (2027-03-01 + 6 → 2027-08-31). */
export function leaseEndDate(start: string, months: number): string {
  return addDays(addMonthsIso(start, months), -1);
}

export function termMonths(
  term: TermType,
  ctx: { moveIn: string; programEnd: string | null; customMonths?: number },
): number | null {
  switch (term) {
    case "semester":
      return SEMESTER_MONTHS;
    case "year":
      return YEAR_MONTHS;
    case "until_graduation":
      return ctx.programEnd && ctx.programEnd > ctx.moveIn ? monthsBetween(ctx.moveIn, ctx.programEnd) : null;
    case "custom":
      return ctx.customMonths ?? null;
  }
}

export type TermIssue = "unknown_length" | "too_short" | "too_long" | "below_min" | "above_max" | "semester_not_accepted";

/** Does this term work for this listing? Empty = OK. */
export function checkTerm(
  listing: Pick<Listing, "minLeaseMonths" | "maxLeaseMonths" | "acceptsSemesterLease">,
  term: TermType,
  months: number | null,
): TermIssue[] {
  if (months === null) return ["unknown_length"];
  const issues: TermIssue[] = [];
  if (months < MIN_TERM_MONTHS) issues.push("too_short");
  if (months > MAX_TERM_MONTHS) issues.push("too_long");
  if (term === "semester" && !listing.acceptsSemesterLease) issues.push("semester_not_accepted");
  else if (months < listing.minLeaseMonths) issues.push("below_min");
  if (listing.maxLeaseMonths !== null && months > listing.maxLeaseMonths) issues.push("above_max");
  return issues;
}

export interface TermOption {
  term: TermType;
  months: number | null;
  issues: TermIssue[];
}

/** The fixed options shown to a student (custom is always offered separately). */
export function termOptions(
  listing: Pick<Listing, "minLeaseMonths" | "maxLeaseMonths" | "acceptsSemesterLease">,
  ctx: { moveIn: string; programEnd: string | null },
): TermOption[] {
  return (["semester", "year", "until_graduation"] as const).map((term) => {
    const months = termMonths(term, ctx);
    return { term, months, issues: checkTerm(listing, term, months) };
  });
}

// ---- Request state machine ------------------------------------------------------------------

export const LEASE_REQUEST_STATUSES = ["pending", "accepted", "declined", "withdrawn"] as const;
export type LeaseRequestStatus = (typeof LEASE_REQUEST_STATUSES)[number];
export type LeaseRequestAction = "accept" | "decline" | "withdraw";
export type LeaseRequestActor = "tenant" | "landlord";

const TRANSITIONS: Record<LeaseRequestStatus, Partial<Record<LeaseRequestAction, { to: LeaseRequestStatus; actor: LeaseRequestActor }>>> = {
  pending: {
    accept: { to: "accepted", actor: "landlord" },
    decline: { to: "declined", actor: "landlord" },
    withdraw: { to: "withdrawn", actor: "tenant" },
  },
  accepted: {},
  declined: {},
  withdrawn: {},
};

export class LeaseRequestError extends Error {
  constructor(public readonly code: "invalid_transition" | "not_allowed") {
    super(code);
  }
}

/** pending → accepted | declined (landlord) | withdrawn (tenant); everything else is final. */
export function nextLeaseRequestStatus(
  status: LeaseRequestStatus,
  action: LeaseRequestAction,
  actor: LeaseRequestActor,
): LeaseRequestStatus {
  const t = TRANSITIONS[status][action];
  if (!t) throw new LeaseRequestError("invalid_transition");
  if (t.actor !== actor) throw new LeaseRequestError("not_allowed");
  return t.to;
}

export const DECLINE_REASONS = ["dates_dont_work", "listing_taken", "prefer_longer_lease", "other"] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];
