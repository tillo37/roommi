import { describe, expect, it } from "vitest";
import { monthsBetween, studentProfileSchema } from "./student";
import { emailMatchesUniversity, findUniversity, SEED_UNIVERSITIES } from "./universities";

const valid = {
  universityId: "inha",
  degreeLevel: "master" as const,
  programStart: "2027-03-01",
  programEnd: "2029-02-28",
  visaType: "D-2" as const,
  nationality: "UZ" as const,
  budgetDeposit: 5_000_000,
  budgetMonthly: 500_000,
  arrivalDate: null,
  stillAbroad: true,
  visaExpiry: null,
};

function issues(input: unknown): string[] {
  const r = studentProfileSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.message);
}

describe("student profile", () => {
  it("counts whole months between program dates", () => {
    expect(monthsBetween("2027-03-01", "2027-08-31")).toBe(6);
    expect(monthsBetween("2027-03-01", "2029-02-28")).toBe(24);
  });

  it("accepts a 2-year master's program", () => {
    expect(issues(valid)).toEqual([]);
  });

  it("rejects an end date before the start", () => {
    expect(issues({ ...valid, programEnd: "2027-01-01" })).toContain("end_before_start");
  });

  it("rejects programs shorter than 4 months (short-stay is out of scope)", () => {
    expect(issues({ ...valid, programEnd: "2027-05-15" })).toContain("too_short");
  });
});

describe("universities", () => {
  it("finds Incheon pilot campuses by alias", () => {
    expect(findUniversity("I study at 인하대")?.id).toBe("inha");
    expect(findUniversity("exchange at SUNY Korea in Songdo")?.id).toBe("suny-korea");
  });

  it("matches university e-mail domains, including subdomains", () => {
    const inha = SEED_UNIVERSITIES.find((u) => u.id === "inha");
    expect(inha).toBeDefined();
    if (!inha) return;
    expect(emailMatchesUniversity(`student@${inha.emailDomains[0]}`, inha)).toBe(true);
    expect(emailMatchesUniversity(`student@mail.${inha.emailDomains[0]}`, inha)).toBe(true);
    expect(emailMatchesUniversity("student@gmail.com", inha)).toBe(false);
  });
});
