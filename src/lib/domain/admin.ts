import type { LeaseRequestStatus, TermType } from "./lease-request";
import { daysBetween, todayIso } from "./rent";
import type { DegreeLevel, ListingStatus, Role, RoomType } from "./types";

/** What the admin area may read. Leaves out emails, messages, budgets and visa details on purpose. */
export interface AdminAccount {
  id: string;
  role: Role;
  displayName: string;
  identityVerified: boolean;
  createdAt: string;
  /** Student fields are null until a student profile exists. */
  universityId: string | null;
  degreeLevel: DegreeLevel | null;
  nationality: string | null;
  studentVerified: boolean;
}

export interface AdminListing {
  id: string;
  ownerId: string;
  title: string;
  areaLabel: string;
  roomType: RoomType;
  status: ListingStatus;
  suspended: boolean;
  deposit: number;
  monthlyRent: number;
  maintenanceFee: number;
  createdAt: string;
}

export interface AdminRequest {
  id: string;
  listingId: string;
  tenantId: string;
  landlordId: string;
  termType: TermType;
  months: number;
  moveIn: string;
  status: LeaseRequestStatus;
  createdAt: string;
  decidedAt: string | null;
}

export interface AdminSnapshot {
  accounts: AdminAccount[];
  listings: AdminListing[];
  requests: AdminRequest[];
  activeLeases: number;
  pendingViewings: number;
}

/** A pending lease request older than this needs a nudge. */
export const STALE_REQUEST_DAYS = 3;
export const WEEKS_SHOWN = 8;

export interface AdminSummary {
  students: number;
  landlords: number;
  publishedListings: number;
  pendingRequests: number;
  /** Students with at least one accepted request, out of all students who sent one. */
  matched: { students: number; of: number };
  medianDecisionDays: number | null;
  /** Oldest first, weeks start on Monday (KST). */
  weekly: Array<{ weekStart: string; count: number }>;
  universities: Array<{ id: string; count: number }>;
  nationalities: Array<{ id: string; count: number }>;
  /** Longest wait first. */
  staleRequests: Array<{ request: AdminRequest; days: number }>;
  unverifiedLandlords: Array<{ account: AdminAccount; listings: number }>;
}

const DAY = 86_400_000;

function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10);
}

function weekStart(iso: string): string {
  return addDays(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));
}

export function tally(values: Array<string | null>): Array<{ id: string; count: number }> {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Counts per week for the charts, oldest first. */
export function weeklyCounts(createdAt: string[], now: Date): Array<{ weekStart: string; count: number }> {
  const thisWeek = weekStart(todayIso(now));
  const weeks = Array.from({ length: WEEKS_SHOWN }, (_, i) => ({ weekStart: addDays(thisWeek, (i - WEEKS_SHOWN + 1) * 7), count: 0 }));
  for (const at of createdAt) {
    const week = weeks.find((w) => w.weekStart === weekStart(todayIso(new Date(at))));
    if (week) week.count += 1;
  }
  return weeks;
}

/** Whole days since the request was sent, in Korean calendar days. */
export function daysWaiting(request: Pick<AdminRequest, "createdAt">, now: Date): number {
  return daysBetween(todayIso(new Date(request.createdAt)), todayIso(now));
}

export function summarize(snapshot: AdminSnapshot, now: Date): AdminSummary {
  const { accounts, listings, requests } = snapshot;
  const students = accounts.filter((a) => a.role === "tenant");
  const published = listings.filter((l) => l.status === "published");
  const pending = requests.filter((r) => r.status === "pending");

  const decisionDays = requests.flatMap((r) =>
    r.decidedAt && (r.status === "accepted" || r.status === "declined") ? [(Date.parse(r.decidedAt) - Date.parse(r.createdAt)) / DAY] : [],
  );

  return {
    students: students.length,
    landlords: accounts.filter((a) => a.role === "landlord").length,
    publishedListings: published.length,
    pendingRequests: pending.length,
    matched: {
      students: new Set(requests.filter((r) => r.status === "accepted").map((r) => r.tenantId)).size,
      of: new Set(requests.map((r) => r.tenantId)).size,
    },
    medianDecisionDays: median(decisionDays),
    weekly: weeklyCounts(
      requests.map((r) => r.createdAt),
      now,
    ),
    universities: tally(students.map((a) => a.universityId)),
    nationalities: tally(students.map((a) => a.nationality)),
    staleRequests: pending
      .map((request) => ({ request, days: daysWaiting(request, now) }))
      .filter((r) => r.days >= STALE_REQUEST_DAYS)
      .sort((a, b) => b.days - a.days),
    unverifiedLandlords: accounts
      .filter((a) => a.role === "landlord" && !a.identityVerified)
      .map((account) => ({ account, listings: published.filter((l) => l.ownerId === account.id).length }))
      .filter((r) => r.listings > 0)
      .sort((a, b) => b.listings - a.listings),
  };
}
