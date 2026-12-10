import { describe, expect, it } from "vitest";
import { addDays, leaseFit, nextSemesterStart, studyWindow } from "./lease-fit";

const listing = (availableFrom: string, minLeaseMonths: number, maxLeaseMonths: number | null) => ({
  availableFrom,
  minLeaseMonths,
  maxLeaseMonths,
});

// One-semester exchange student: March → end of August.
const semester = { moveIn: "2027-02-25", programEnd: "2027-08-31" };
// Two-year master's.
const masters = { moveIn: "2027-02-20", programEnd: "2029-02-28" };

describe("leaseFit (program dates ↔ lease length)", () => {
  it("fits a semester student into a 6-month-minimum listing", () => {
    const fit = leaseFit(listing("2027-02-20", 6, 12), semester);
    expect(fit).toMatchObject({ fits: true, issues: [], monthsNeeded: 7, leaseStart: "2027-02-25" });
  });

  it("rejects a 12-month minimum for a one-semester program", () => {
    const fit = leaseFit(listing("2027-02-01", 12, null), semester);
    expect(fit.fits).toBe(false);
    expect(fit.issues).toEqual(["min_lease_too_long"]);
  });

  it("allows a short availability gap but rejects a late listing", () => {
    expect(leaseFit(listing(addDays(semester.moveIn, 14), 4, null), semester).fits).toBe(true);
    const late = leaseFit(listing(addDays(semester.moveIn, 15), 4, null), semester);
    expect(late.fits).toBe(false);
    expect(late.issues).toContain("available_late");
  });

  it("measures the needed months from the later of move-in and availability", () => {
    const fit = leaseFit(listing("2027-03-01", 6, null), semester);
    expect(fit.leaseStart).toBe("2027-03-01");
    expect(fit.monthsNeeded).toBe(6);
  });

  it("treats a too-short maximum as a soft issue (renew or move), not a mismatch", () => {
    const fit = leaseFit(listing("2027-02-01", 6, 12), masters);
    expect(fit.fits).toBe(true);
    expect(fit.issues).toEqual(["max_lease_too_short"]);
  });

  it("builds the study window from arrival, program start, override — never in the past", () => {
    const student = { arrivalDate: "2027-02-20", programStart: "2027-03-02", programEnd: "2027-08-31" };
    expect(studyWindow(student, "2026-12-10")).toEqual({ moveIn: "2027-02-20", programEnd: "2027-08-31" });
    expect(studyWindow({ ...student, arrivalDate: null }, "2026-12-10").moveIn).toBe("2027-03-02");
    expect(studyWindow(student, "2026-12-10", "2027-02-01").moveIn).toBe("2027-02-01");
    expect(studyWindow(student, "2026-12-10", "2026-11-01").moveIn).toBe("2026-12-10");
    // Arrived early, program not started yet: needs a place now.
    expect(studyWindow(student, "2027-02-25").moveIn).toBe("2027-02-25");
  });

  it("points students already in their program at the next semester start", () => {
    const ongoing = { arrivalDate: "2026-08-20", programStart: "2026-09-01", programEnd: "2028-08-31" };
    expect(studyWindow(ongoing, "2026-12-10").moveIn).toBe("2027-03-01");
    expect(nextSemesterStart("2027-03-01")).toBe("2027-09-01");
    expect(nextSemesterStart("2027-09-15")).toBe("2028-03-01");
    // Last semester: no next semester before the end → today.
    expect(studyWindow({ ...ongoing, programEnd: "2027-02-20" }, "2026-12-10").moveIn).toBe("2026-12-10");
  });
});
