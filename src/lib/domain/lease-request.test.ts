import { describe, expect, it } from "vitest";
import { addMonthsIso, checkTerm, LeaseRequestError, leaseEndDate, nextLeaseRequestStatus, termMonths, termOptions } from "./lease-request";

const flexible = { minLeaseMonths: 6, maxLeaseMonths: null, acceptsSemesterLease: true };
const yearOnly = { minLeaseMonths: 12, maxLeaseMonths: 24, acceptsSemesterLease: false };

describe("lease terms", () => {
  it("adds months and computes the last day of the lease", () => {
    expect(addMonthsIso("2027-01-31", 1)).toBe("2027-02-28");
    expect(leaseEndDate("2027-03-01", 6)).toBe("2027-08-31");
    expect(leaseEndDate("2027-02-25", 12)).toBe("2028-02-24");
  });

  it.each(["2027-03-29", "2027-03-30", "2027-03-31", "2027-08-31", "2028-02-29"])("round-trips a semester starting %s", (moveIn) => {
    const programEnd = leaseEndDate(moveIn, 6);
    expect(termMonths("until_graduation", { moveIn, programEnd })).toBe(6);
    expect(termMonths("until_graduation", { moveIn, programEnd: addMonthsIso(moveIn, 6) })).toBe(7);
  });

  it("derives months per term type", () => {
    const ctx = { moveIn: "2027-03-01", programEnd: "2029-02-28" };
    expect(termMonths("semester", ctx)).toBe(6);
    expect(termMonths("year", ctx)).toBe(12);
    expect(termMonths("until_graduation", ctx)).toBe(24);
    expect(termMonths("until_graduation", { ...ctx, programEnd: null })).toBeNull();
    expect(termMonths("custom", { ...ctx, customMonths: 9 })).toBe(9);
  });

  it("checks a term against the listing's limits", () => {
    expect(checkTerm(flexible, "semester", 6)).toEqual([]);
    expect(checkTerm(yearOnly, "semester", 6)).toEqual(["semester_not_accepted"]);
    expect(checkTerm(yearOnly, "custom", 9)).toEqual(["below_min"]);
    expect(checkTerm(yearOnly, "until_graduation", 30)).toEqual(["above_max"]);
    expect(checkTerm(flexible, "custom", 3)).toContain("too_short");
    expect(checkTerm(flexible, "custom", null)).toEqual(["unknown_length"]);
  });

  it("lists academic-calendar options for a student", () => {
    const opts = termOptions(yearOnly, { moveIn: "2027-03-01", programEnd: "2028-02-29" });
    expect(opts.map((o) => [o.term, o.months, o.issues.length === 0])).toEqual([
      ["semester", 6, false],
      ["year", 12, true],
      ["until_graduation", 12, true],
    ]);
  });
});

describe("lease request state machine", () => {
  it("lets the landlord accept or decline a pending request", () => {
    expect(nextLeaseRequestStatus("pending", "accept", "landlord")).toBe("accepted");
    expect(nextLeaseRequestStatus("pending", "decline", "landlord")).toBe("declined");
  });

  it("lets only the student withdraw", () => {
    expect(nextLeaseRequestStatus("pending", "withdraw", "tenant")).toBe("withdrawn");
    expect(() => nextLeaseRequestStatus("pending", "withdraw", "landlord")).toThrow(LeaseRequestError);
    expect(() => nextLeaseRequestStatus("pending", "accept", "tenant")).toThrow("not_allowed");
  });

  it("treats accepted, declined and withdrawn as final", () => {
    for (const s of ["accepted", "declined", "withdrawn"] as const) {
      for (const a of ["accept", "decline", "withdraw"] as const) {
        expect(() => nextLeaseRequestStatus(s, a, a === "withdraw" ? "tenant" : "landlord")).toThrow("invalid_transition");
      }
    }
  });
});
