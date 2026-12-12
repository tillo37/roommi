import { monthsBetween } from "./student";
import type { Listing } from "./types";

/**
 * Program dates ↔ lease length. A student needs a home from `moveIn` until `programEnd`;
 * a listing fits when it's free in time and its lease limits allow that length.
 */

/** Days a listing may become free after the student's move-in date and still "fit" (short hostel/dorm bridge). */
export const AVAILABILITY_GRACE_DAYS = 14;

export type LeaseFitIssue =
  /** Not free until well after the student wants to move in. Hard. */
  | "available_late"
  /** The landlord's minimum lease runs past the program end. Hard (unless the student hands it over via takeover). */
  | "min_lease_too_long"
  /** The landlord's maximum lease ends before the program does: the student must renew or move. A renewal is required. */
  | "max_lease_too_short";

export const HARD_FIT_ISSUES: readonly LeaseFitIssue[] = ["available_late", "min_lease_too_long", "max_lease_too_short"];

export interface StudyWindow {
  /** Desired move-in (arrival date or program start). */
  moveIn: string;
  programEnd: string;
}

export interface LeaseFit {
  fits: boolean;
  /** Months from the actual lease start to the program end. */
  monthsNeeded: number;
  /** Actual lease start: the later of move-in and the listing's availability. */
  leaseStart: string;
  issues: LeaseFitIssue[];
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function leaseFit(listing: Pick<Listing, "availableFrom" | "minLeaseMonths" | "maxLeaseMonths">, window: StudyWindow): LeaseFit {
  const leaseStart = listing.availableFrom > window.moveIn ? listing.availableFrom : window.moveIn;
  const monthsNeeded = monthsBetween(leaseStart, window.programEnd);
  const issues: LeaseFitIssue[] = [];
  if (listing.availableFrom > addDays(window.moveIn, AVAILABILITY_GRACE_DAYS)) issues.push("available_late");
  if (listing.minLeaseMonths > monthsNeeded) issues.push("min_lease_too_long");
  if (listing.maxLeaseMonths !== null && listing.maxLeaseMonths < monthsNeeded) issues.push("max_lease_too_short");
  return { fits: !issues.some((i) => HARD_FIT_ISSUES.includes(i)), monthsNeeded, leaseStart, issues };
}

/** Korean academic year: spring semester starts 1 March, fall semester 1 September. */
export const SEMESTER_STARTS = ["03-01", "09-01"] as const;

export function nextSemesterStart(today: string): string {
  const year = Number(today.slice(0, 4));
  for (const y of [year, year + 1]) {
    for (const md of SEMESTER_STARTS) {
      const d = `${y}-${md}`;
      if (d > today) return d;
    }
  }
  return `${year + 1}-${SEMESTER_STARTS[0]}`;
}

/**
 * The window a student needs housing for, ending at the program end. Move-in is, in order:
 * an explicit date (never in the past); the arrival date or program start if still ahead;
 * today if they've arrived but the program hasn't started; otherwise — the program is under way,
 * so they're looking for their *next* home — the next semester start.
 */
export function studyWindow(
  student: { arrivalDate: string | null; programStart: string; programEnd: string },
  today: string,
  moveInOverride?: string,
): StudyWindow {
  const end = student.programEnd;
  if (moveInOverride) return { moveIn: moveInOverride < today ? today : moveInOverride, programEnd: end };
  const planned = student.arrivalDate ?? student.programStart;
  if (planned >= today) return { moveIn: planned, programEnd: end };
  if (student.programStart > today) return { moveIn: today, programEnd: end };
  const next = nextSemesterStart(today);
  return { moveIn: next < end ? next : today, programEnd: end };
}
