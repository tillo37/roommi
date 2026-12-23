import { expect, it } from "vitest";
import { handoverOptions } from "./takeover";

const lease = { startDate: "2026-09-01", endDate: "2027-08-31", status: "active" } as const;

it("offers the start of each future rental month while 4 months are left", () => {
  expect(handoverOptions(lease, [], "2026-12-24")).toEqual([
    { date: "2027-01-01", months: 8 },
    { date: "2027-02-01", months: 7 },
    { date: "2027-03-01", months: 6 },
    { date: "2027-04-01", months: 5 },
    { date: "2027-05-01", months: 4 },
  ]);
  expect(handoverOptions(lease, [], "2027-05-01")).toEqual([]);
  expect(handoverOptions({ ...lease, status: "ended" }, [], "2026-12-24")).toEqual([]);
});

it("starts after the last month that is already paid", () => {
  const payments = [
    { periodMonth: "2027-02", paidAt: "2027-01-28T00:00:00Z" },
    { periodMonth: "2027-03", paidAt: null },
  ];
  expect(handoverOptions(lease, payments, "2026-12-24")[0]).toEqual({ date: "2027-03-01", months: 6 });
});

it("keeps to month ends without drifting", () => {
  const monthEnd = { startDate: "2026-10-31", endDate: "2027-10-30", status: "active" } as const;
  expect(handoverOptions(monthEnd, [], "2027-02-01").map((o) => o.date)).toEqual([
    "2027-02-28",
    "2027-03-31",
    "2027-04-30",
    "2027-05-31",
    "2027-06-30",
  ]);
});
