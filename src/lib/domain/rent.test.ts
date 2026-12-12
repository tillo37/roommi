import { describe, expect, it } from "vitest";
import { buildRentSchedule, nextUnpaid, paymentStatus, rentReminders } from "./rent";
import type { Lease } from "./types";

const lease: Lease = {
  id: "lease-1",
  listingId: "l",
  tenantId: "t",
  landlordId: "ll",
  startDate: "2026-09-01",
  endDate: "2027-08-31",
  deposit: 10_000_000,
  monthlyRent: 550_000,
  maintenanceFee: 130_000,
  rentDueDay: 15,
  status: "active",
  termType: "year",
  programEndDate: null,
  createdAt: "2026-09-01",
};

describe("rent schedule", () => {
  const schedule = buildRentSchedule(lease, (pm) => `p-${pm}`);

  it("creates one payment per month including maintenance fee", () => {
    expect(schedule).toHaveLength(12);
    expect(schedule[0]).toMatchObject({ periodMonth: "2026-09", dueDate: "2026-09-15", amount: 680_000 });
    expect(schedule[11].periodMonth).toBe("2027-08");
  });

  it("derives status from due date and payment", () => {
    const dec = schedule.find((p) => p.periodMonth === "2026-12")!;
    expect(paymentStatus(dec, "2026-12-01")).toBe("scheduled");
    expect(paymentStatus(dec, "2026-12-10")).toBe("due");
    expect(paymentStatus(dec, "2026-12-16")).toBe("overdue");
    expect(paymentStatus({ ...dec, paidAt: "2026-12-14T00:00:00Z" }, "2026-12-20")).toBe("paid");
  });

  it("produces reminders for due and overdue payments only", () => {
    const paid = schedule.map((p) => (p.periodMonth < "2026-11" ? { ...p, paidAt: "x" } : p));
    const reminders = rentReminders(paid, "2026-12-12");
    expect(reminders).toEqual([
      { paymentId: "p-2026-11", kind: "overdue", days: 27 },
      { paymentId: "p-2026-12", kind: "upcoming", days: 3 },
    ]);
    expect(nextUnpaid(paid)?.periodMonth).toBe("2026-11");
  });

  it("does not bill a month whose due day falls after the lease end", () => {
    const short = buildRentSchedule({ ...lease, startDate: "2026-09-20", endDate: "2026-11-10" }, (pm) => pm);
    expect(short.map((p) => p.periodMonth)).toEqual(["2026-09", "2026-10"]);
    expect(short[0].dueDate).toBe("2026-09-20");
  });
});

it.each([29, 30, 31])("bills exactly six months from March %i", async (day) => {
  const { leaseEndDate } = await import("./lease-request");
  const startDate = "2027-03-" + day;
  const payments = buildRentSchedule({ ...lease, startDate, endDate: leaseEndDate(startDate, 6), rentDueDay: 28 }, (x) => x);
  expect(payments).toHaveLength(6);
  expect(payments[0].dueDate).toBe(startDate);
});
