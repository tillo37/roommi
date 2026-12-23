import { z } from "zod";
import { addMonthsIso, leaseEndDate, MAX_TERM_MONTHS, MIN_TERM_MONTHS } from "./lease-request";
import type { Lease, Listing, RentPayment } from "./types";

/**
 * Lease takeover (양도): a student who leaves early finds someone for the rest of the lease. The landlord decides.
 * An approved takeover ends the old lease the day before the handover and starts a new one on the same terms.
 */
export type TakeoverStatus = "open" | "done" | "cancelled";
export const TAKEOVER_NOTE_MAX = 1000;
export const TAKEOVER_PHOTOS_MAX = 6;

/** What the two sides of the lease see. */
export interface Takeover {
  id: string;
  leaseId: string;
  status: TakeoverStatus;
  /** First day of the new student's lease. */
  handover: string;
  endDate: string;
  /** Months left from the handover to the end of the lease. */
  months: number;
}

/** What other students see. It never says who lives there or the street address. */
export interface TakeoverHome extends Omit<Takeover, "leaseId"> {
  /** Posted by the reader. */
  mine: boolean;
  note: string;
  photoUrls: string[];
  /** Terms of the lease being handed over. The listing may show newer prices. */
  deposit: number;
  monthlyRent: number;
  maintenanceFee: number;
  listing: Listing;
}

export const takeoverSchema = z.object({
  leaseId: z.string().min(1).max(64),
  handover: z.iso.date(),
  note: z.string().trim().max(TAKEOVER_NOTE_MAX),
  photoUrls: z.array(z.string().max(200)).max(TAKEOVER_PHOTOS_MAX),
});
export type NewTakeover = z.infer<typeof takeoverSchema>;

export interface HandoverOption {
  date: string;
  months: number;
}

/**
 * Days the lease can change hands: the start of a future rental month, so nobody splits a month's rent.
 * The rest must still be long enough for a residential lease, and must not include rent that is already paid.
 */
export function handoverOptions(
  lease: Pick<Lease, "startDate" | "endDate" | "status">,
  payments: Pick<RentPayment, "periodMonth" | "paidAt">[],
  today: string,
): HandoverOption[] {
  if (lease.status !== "active") return [];
  let total = 0;
  while (total < MAX_TERM_MONTHS && leaseEndDate(lease.startDate, total + 1) <= lease.endDate) total += 1;
  const options: HandoverOption[] = [];
  for (let i = 1; total - i >= MIN_TERM_MONTHS; i += 1) {
    const date = addMonthsIso(lease.startDate, i);
    if (date > today && !payments.some((p) => p.paidAt && p.periodMonth >= date.slice(0, 7))) options.push({ date, months: total - i });
  }
  return options;
}
