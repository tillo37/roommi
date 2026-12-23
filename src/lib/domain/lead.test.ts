import { describe, expect, it } from "vitest";
import { createMockRepository } from "@/lib/data/mock/mock-repository";
import { DEMO_ADMIN_ID, seedLeads, seedListings } from "@/lib/data/mock/seed";
import { NotAuthorizedError } from "@/lib/data/repository";
import { canMoveLead, homeIssues, LEAD_STATUSES, leadSchema, suggestHomes, summarizeLeads, type Lead, type NewLead } from "./lead";
import { SEED_UNIVERSITIES } from "./universities";

const input: NewLead = {
  name: "Sample Student",
  contactMethod: "email",
  contact: "sample@example.org",
  language: "en",
  universityId: "inha",
  nationality: "VN",
  moveIn: "2099-03-01",
  stayMonths: 6,
  budgetDeposit: 5_000_000,
  budgetMonthly: 500_000,
  note: "",
};
const lead = (patch: Partial<Lead>): Lead => ({ ...seedLeads[0], ...patch });

describe("lead form", () => {
  it("checks the contact against its method", () => {
    const ok = (patch: Partial<NewLead>) => leadSchema.safeParse({ ...input, ...patch }).success;
    expect(ok({})).toBe(true);
    expect(ok({ contact: "not an email" })).toBe(false);
    expect(ok({ contactMethod: "kakao", contact: "my-id" })).toBe(true);
    expect(ok({ contactMethod: "phone", contact: "+82 10-1234-5678" })).toBe(true);
    expect(ok({ contactMethod: "phone", contact: "call me" })).toBe(false);
    expect(ok({ stayMonths: 3 })).toBe(false);
  });
});

describe("lead status", () => {
  it("moves one step at a time, and only a lost lead goes back", () => {
    const allowed = LEAD_STATUSES.flatMap((from) => LEAD_STATUSES.filter((to) => canMoveLead(from, to)).map((to) => `${from}>${to}`));
    expect(allowed).toEqual([
      "new>contacted",
      "new>lost",
      "contacted>viewing_sent",
      "contacted>lost",
      "viewing_sent>matched",
      "viewing_sent>lost",
      "matched>lease_signed",
      "matched>lost",
      "lost>contacted",
    ]);
  });
});

describe("lead metrics", () => {
  it("counts matches and the median days to a match", () => {
    const created = "2026-12-01T00:00:00Z";
    const s = summarizeLeads(
      [
        lead({ status: "new", createdAt: "2026-12-22T00:00:00Z" }),
        lead({ status: "matched", createdAt: created, matchedAt: "2026-12-05T00:00:00Z" }),
        lead({ status: "lease_signed", createdAt: created, matchedAt: "2026-12-11T00:00:00Z" }),
        // Matched once, then fell through.
        lead({ status: "lost", lostReason: "other", createdAt: created, matchedAt: "2026-12-02T00:00:00Z" }),
      ],
      new Date("2026-12-23T03:00:00Z"),
    );
    expect(s).toMatchObject({ waiting: 1, open: 2, matched: { count: 2, of: 4 }, medianMatchDays: 7 });
    expect(s.weekly.at(-1)).toEqual({ weekStart: "2026-12-21", count: 1 });
    expect(s.weekly.reduce((n, w) => n + w.count, 0)).toBe(4);
  });
});

describe("suggested homes", () => {
  const campus = SEED_UNIVERSITIES.find((u) => u.id === "inu")!;
  it("puts full matches first and explains the others", () => {
    const wanted = lead({ universityId: "inu", moveIn: "2027-03-01", stayMonths: 6, budgetDeposit: 5_000_000, budgetMonthly: 700_000 });
    const homes = suggestHomes(wanted, seedListings, campus);
    expect(homes[0].issues).toEqual([]);
    const counts = homes.map((h) => h.issues.length);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    const home = {
      ...homes[0].listing,
      deposit: 6_000_000,
      monthlyRent: 800_000,
      availableFrom: "2027-04-01",
      acceptsSemesterLease: false,
    };
    expect(homeIssues(wanted, home)).toEqual(["deposit", "rent", "move_in", "term"]);
  });
});

describe("leads in the demo store", () => {
  it("takes a lead without an account and keeps it from everyone but admins", async () => {
    const repo = createMockRepository();
    await repo.createLead(input);
    for (const run of [
      () => repo.listLeads("t-aziz"),
      () => repo.updateLead("ll-kim", "lead-linh", { adminNotes: "x" }),
      () => repo.deleteLead("t-aziz", "lead-linh"),
    ])
      await expect(run()).rejects.toThrow(NotAuthorizedError);
    const [added] = await repo.listLeads(DEMO_ADMIN_ID);
    expect(added).toMatchObject({ name: "Sample Student", status: "new", listingIds: [] });
    await expect(repo.createLead({ ...input, moveIn: "2020-01-01" })).rejects.toThrow("invalid");
  });

  it("shares only published homes, in order, without the student's details", async () => {
    const repo = createMockRepository();
    const homes = ["l-songdo-06", "l-songdo-05"];
    await repo.updateLead(DEMO_ADMIN_ID, "lead-linh", { listingIds: homes });
    const { shortlistToken } = (await repo.listLeads(DEMO_ADMIN_ID)).find((l) => l.id === "lead-linh")!;
    const shared = (await repo.getShortlist(shortlistToken))!;
    expect(shared.listings.map((l) => l.id)).toEqual(homes);
    expect(Object.keys(shared).sort()).toEqual(["listings", "moveIn", "stayMonths", "universityId"]);
    await repo.setListingSuspended(DEMO_ADMIN_ID, "l-songdo-06", true);
    expect((await repo.getShortlist(shortlistToken))!.listings.map((l) => l.id)).toEqual(["l-songdo-05"]);
    expect(await repo.getShortlist("nope")).toBeNull();
    await expect(repo.updateLead(DEMO_ADMIN_ID, "lead-linh", { listingIds: ["l-songdo-05", "l-songdo-05"] })).rejects.toThrow("invalid");
  });

  it("rejects a move from an outdated page and needs a reason to close a lead", async () => {
    const repo = createMockRepository();
    const move = (from: Lead["status"], to: Lead["status"], lostReason?: Lead["lostReason"]) =>
      repo.updateLead(DEMO_ADMIN_ID, "lead-linh", { from, to, ...(lostReason ? { lostReason } : {}) });
    await move("new", "contacted");
    await expect(move("new", "contacted")).rejects.toThrow("invalid_transition");
    await expect(move("contacted", "lost")).rejects.toThrow("invalid_transition");
    await move("contacted", "lost", "no_reply");
    await move("lost", "contacted");
    expect((await repo.listLeads(DEMO_ADMIN_ID)).find((l) => l.id === "lead-linh")).toMatchObject({
      status: "contacted",
      lostReason: null,
    });
  });
});
