import { addMonthsIso } from "./lease-request";
import type { Lease, PaymentStatus, RentPayment } from "./types";

/** Build one rent payment per month of the lease, due on `rentDueDay`. */
export function buildRentSchedule(lease: Lease, makeId: (periodMonth: string) => string): RentPayment[] {
  const start = parseDate(lease.startDate);
  const end = parseDate(lease.endDate);
  const payments: RentPayment[] = [];
  let y = start.y;
  let m = start.m;
  while (y < end.y || (y === end.y && m <= end.m)) {
    // A final partial month that starts after the end date is not billed.
    const due = isoDate(y, m, Math.min(lease.rentDueDay, 28));
    const index = (y - start.y) * 12 + m - start.m;
    // Clamping the due day must never create an extra installment.
    if (addMonthsIso(lease.startDate, index) > lease.endDate || (index > 0 && due > lease.endDate)) break;
    const periodMonth = `${y}-${pad(m)}`;
    payments.push({
      id: makeId(periodMonth),
      leaseId: lease.id,
      periodMonth,
      dueDate: due < lease.startDate ? lease.startDate : due,
      amount: lease.monthlyRent + lease.maintenanceFee,
      paidAt: null,
      receiptNo: null,
      providerRef: null,
    });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return payments;
}

/** Days before the due date when a payment becomes "due" (and a reminder fires). */
export const DUE_WINDOW_DAYS = 5;

export function paymentStatus(p: RentPayment, today: string): PaymentStatus {
  if (p.paidAt) return "paid";
  if (today > p.dueDate) return "overdue";
  if (daysBetween(today, p.dueDate) <= DUE_WINDOW_DAYS) return "due";
  return "scheduled";
}

export interface RentReminder {
  paymentId: string;
  kind: "upcoming" | "due_today" | "overdue";
  days: number;
}

/** Reminders a tenant should see today (in-app; a cron + push/email would deliver them later). */
export function rentReminders(payments: RentPayment[], today: string): RentReminder[] {
  const out: RentReminder[] = [];
  for (const p of payments) {
    const status = paymentStatus(p, today);
    if (status === "overdue") out.push({ paymentId: p.id, kind: "overdue", days: daysBetween(p.dueDate, today) });
    else if (status === "due") {
      const d = daysBetween(today, p.dueDate);
      out.push({ paymentId: p.id, kind: d === 0 ? "due_today" : "upcoming", days: d });
    }
  }
  return out;
}

export function nextUnpaid(payments: RentPayment[]): RentPayment | null {
  return [...payments].filter((p) => !p.paidAt).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = Date.UTC(...ymd(fromIso));
  const b = Date.UTC(...ymd(toIso));
  return Math.round((b - a) / 86_400_000);
}

function ymd(iso: string): [number, number, number] {
  const { y, m, d } = parseDate(iso);
  return [y, m - 1, d];
}

function parseDate(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function isoDate(y: number, m: number, d: number): string {
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function todayIso(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}
