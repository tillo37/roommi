import { createClient } from "@supabase/supabase-js";
import { test, expect } from "vitest";
import { createSupabaseRepository } from "./repository";
import { canMoveLead, LEAD_STATUSES, type NewLead } from "@/lib/domain/lead";
import type { Database } from "./database.types";
import { seedListings, seedStudentProfiles } from "../mock/seed";
import type { NewListingInput } from "../repository";

const endpoint = "http://127.0.0.1:56321";
async function account(role: string) {
  const db = createClient<Database>(endpoint, process.env.ROOMMI_LOCAL_KEY!, { auth: { persistSession: false } });
  const { data, error } = await db.auth.signUp({
    email: crypto.randomUUID() + "@example.org",
    password: crypto.randomUUID(),
    options: { data: { role } },
  });
  if (error) throw error;
  return { db, id: data.user!.id, repo: createSupabaseRepository(db) };
}

test.runIf(process.env.ROOMMI_LOCAL_KEY)(
  "local Supabase persists one lease, protects profiles and isolates parties",
  async () => {
    const [owner, a, b, stranger] = await Promise.all(["landlord", "tenant", "tenant", "landlord"].map(account));
    expect((await a.db.from("profiles").update({ role: "admin" }).eq("id", a.id)).error).toBeTruthy();
    for (const user of [a, b]) {
      const input = { ...seedStudentProfiles[0], userId: user.id, programEnd: "2036-08-31" };
      const profile = await user.repo.saveStudentProfile({
        userId: user.id,
        programStart: input.programStart,
        programEnd: input.programEnd,
        universityId: input.universityId,
        nationality: input.nationality,
        degreeLevel: input.degreeLevel,
        visaType: input.visaType,
        visaExpiry: null,
        arrivalDate: null,
        stillAbroad: false,
        budgetDeposit: 10000000,
        budgetMonthly: 600000,
      });
      expect(profile.verification.status).toBe("none");
    }
    expect(await stranger.repo.getStudentProfile(a.id)).toBeNull();
    const input: NewListingInput = {
      ...seedListings.find((l) => l.id === "l-inha-01")!,
      photoUrls: [owner.id + "/sample.jpg"],
      status: "draft",
    };
    for (const k of ["landlordVerified", "createdAt", "photos", "ownerId", "id"]) Reflect.deleteProperty(input, k);
    const home = await owner.repo.createListing(owner.id, input);
    expect(await a.repo.getListing(home.id)).toBeNull();
    await owner.repo.setListingStatus(owner.id, home.id, "published");
    expect((await a.repo.getListing(home.id))?.photos.length).toBe(1);
    await a.repo.toggleFavorite(a.id, home.id);
    expect(await b.repo.listFavoriteIds(a.id)).toEqual([]);
    const chat = await a.repo.getOrCreateConversation(home.id, a.id);
    await a.repo.addMessage({ conversationId: chat.id, senderId: a.id, originalText: "Hello", originalLanguage: "en" });
    expect(await owner.repo.listMessages(chat.id, owner.id)).toHaveLength(1);
    expect(await b.repo.listMessages(chat.id, b.id)).toHaveLength(0);
    const requests = await Promise.all(
      [a, b].map((u) => u.repo.createLeaseRequest({ tenantId: u.id, listingId: home.id, termType: "semester", moveIn: "2035-03-31" })),
    );
    expect(await stranger.repo.listApplicants()).toHaveLength(0);
    expect(await owner.repo.listApplicants()).toHaveLength(2);
    await expect(stranger.repo.decideLeaseRequest(requests[0].id, stranger.id, "accept")).rejects.toThrow();
    const settled = await Promise.allSettled(requests.map((r) => owner.repo.decideLeaseRequest(r.id, owner.id, "accept")));
    expect(settled.filter((s) => s.status === "fulfilled")).toHaveLength(1);
    const [lease] = await owner.repo.listLeases(owner.id);
    expect(lease.endDate).toBe("2035-09-29");
    expect(await owner.repo.listPayments(lease.id)).toHaveLength(6);
    expect(await stranger.repo.getLease(lease.id, stranger.id)).toBeNull();
    expect(
      (await owner.db.from("move_out_reports").insert({ lease_id: lease.id, tenant_confirmed_at: new Date().toISOString() })).error,
    ).toBeTruthy();
  },
  30000,
);

test.runIf(process.env.ROOMMI_LOCAL_KEY && process.env.ROOMMI_LOCAL_SERVICE_KEY)(
  "local Supabase limits moderation to admins and keeps hidden homes hidden",
  async () => {
    const [owner, student, admin] = await Promise.all(["landlord", "tenant", "admin"].map(account));
    // Asking for the admin role at sign-up creates a student.
    expect((await admin.repo.getProfile(admin.id))?.role).toBe("tenant");
    await expect(admin.repo.getAdminSnapshot(admin.id)).rejects.toThrow("not_allowed");
    const service = createClient<Database>(endpoint, process.env.ROOMMI_LOCAL_SERVICE_KEY!, { auth: { persistSession: false } });
    expect((await service.from("profiles").update({ role: "admin" }).eq("id", admin.id)).error).toBeNull();

    const sample: NewListingInput = { ...seedListings.find((l) => l.id === "l-inha-01")!, photoUrls: [owner.id + "/sample.jpg"] };
    for (const k of ["landlordVerified", "createdAt", "photos", "ownerId", "id", "suspended"]) Reflect.deleteProperty(sample, k);
    const home = await owner.repo.createListing(owner.id, { ...sample, status: "published" });

    for (const user of [owner, student]) {
      await expect(user.repo.getAdminSnapshot(user.id)).rejects.toThrow("not_allowed");
      await expect(user.repo.setListingSuspended(user.id, home.id, true)).rejects.toThrow("not_allowed");
      await expect(user.repo.setLandlordVerified(user.id, owner.id, true)).rejects.toThrow("not_allowed");
    }

    const snapshot = await admin.repo.getAdminSnapshot(admin.id);
    expect(snapshot.listings.find((l) => l.id === home.id)).toMatchObject({ ownerId: owner.id, status: "published", suspended: false });
    expect(snapshot.accounts.find((a) => a.id === student.id)).toMatchObject({
      role: "tenant",
      universityId: null,
      studentVerified: false,
    });
    expect(JSON.stringify(snapshot)).not.toContain("@example.org");
    // The admin role adds no direct table access.
    expect((await admin.db.from("lease_requests").select("id")).data).toEqual([]);

    await admin.repo.setLandlordVerified(admin.id, owner.id, true);
    expect((await student.repo.getListing(home.id))?.landlordVerified).toBe(true);

    await admin.repo.setListingSuspended(admin.id, home.id, true);
    expect(await student.repo.getListing(home.id)).toBeNull();
    await expect(owner.repo.setListingStatus(owner.id, home.id, "published")).rejects.toThrow();
    expect((await owner.db.from("listings").update({ suspended: false }).eq("id", home.id)).error).toBeTruthy();
    expect((await owner.repo.getListing(home.id))?.suspended).toBe(true);

    await admin.repo.setListingSuspended(admin.id, home.id, false);
    expect((await student.repo.getListing(home.id))?.status).toBe("published");
    await expect(admin.repo.setListingSuspended(admin.id, home.id, false)).rejects.toThrow("invalid_transition");
  },
  30000,
);

test.runIf(process.env.ROOMMI_LOCAL_KEY && process.env.ROOMMI_LOCAL_SERVICE_KEY)(
  "local Supabase takes leads from anyone and shows them to admins only",
  async () => {
    const visitorDb = createClient<Database>(endpoint, process.env.ROOMMI_LOCAL_KEY!, { auth: { persistSession: false } });
    const visitor = createSupabaseRepository(visitorDb);
    const [owner, student, admin] = await Promise.all(["landlord", "tenant", "tenant"].map(account));
    const service = createClient<Database>(endpoint, process.env.ROOMMI_LOCAL_SERVICE_KEY!, { auth: { persistSession: false } });
    expect((await service.from("profiles").update({ role: "admin" }).eq("id", admin.id)).error).toBeNull();

    const input: NewLead = {
      name: "Sample Visitor",
      contactMethod: "email",
      contact: crypto.randomUUID() + "@example.org",
      language: "uz",
      universityId: "inu",
      nationality: "UZ",
      moveIn: "2035-03-01",
      stayMonths: 6,
      budgetDeposit: 5_000_000,
      budgetMonthly: 600_000,
      note: "",
    };
    await visitor.createLead(input);
    await expect(visitor.createLead({ ...input, moveIn: "2020-01-01" })).rejects.toThrow("invalid");
    await visitor.createLead(input);
    await visitor.createLead(input);
    await expect(visitor.createLead(input)).rejects.toThrow("rate_limited");

    const mine = async () => (await admin.repo.listLeads(admin.id)).filter((l) => l.contact === input.contact);
    const [lead, , other] = await mine();
    expect(lead).toMatchObject({ ...input, status: "new", lostReason: null, adminNotes: "", listingIds: [], matchedAt: null });

    // Nobody reads the table directly, and only admins can use the functions.
    for (const db of [visitorDb, student.db, admin.db]) expect((await db.from("leads").select("id")).error).toBeTruthy();
    await expect(visitor.listLeads("")).rejects.toThrow();
    for (const user of [owner, student]) {
      await expect(user.repo.listLeads(user.id)).rejects.toThrow("not_allowed");
      await expect(user.repo.updateLead(user.id, lead.id, { adminNotes: "x" })).rejects.toThrow("not_allowed");
      await expect(user.repo.deleteLead(user.id, lead.id)).rejects.toThrow("not_allowed");
    }

    const sample: NewListingInput = { ...seedListings.find((l) => l.id === "l-inha-01")!, photoUrls: [owner.id + "/sample.jpg"] };
    for (const k of ["landlordVerified", "createdAt", "photos", "ownerId", "id", "suspended"]) Reflect.deleteProperty(sample, k);
    const homes = [];
    for (const title of ["First", "Second"])
      homes.push(await owner.repo.createListing(owner.id, { ...sample, title, status: "published" }));
    const picked = [homes[1].id, homes[0].id];
    await admin.repo.updateLead(admin.id, lead.id, { listingIds: picked });
    await expect(admin.repo.updateLead(admin.id, lead.id, { listingIds: [picked[0], picked[0]] })).rejects.toThrow("invalid");
    await admin.repo.updateLead(admin.id, lead.id, { adminNotes: "Call after six" });

    const shared = (await visitor.getShortlist(lead.shortlistToken))!;
    expect(shared).toMatchObject({ universityId: "inu", moveIn: "2035-03-01", stayMonths: 6 });
    expect(shared.listings.map((l) => l.id)).toEqual(picked);
    expect(shared.listings[0]).toMatchObject({ title: "Second", addressKo: "", landlordVerified: false });
    expect(shared.listings[0].photos).toHaveLength(1);
    expect(JSON.stringify(shared)).not.toMatch(/Sample Visitor|example\.org|Call after six/);
    await owner.repo.setListingStatus(owner.id, homes[1].id, "archived");
    expect((await visitor.getShortlist(lead.shortlistToken))!.listings.map((l) => l.id)).toEqual([homes[0].id]);
    expect(await visitor.getShortlist(crypto.randomUUID())).toBeNull();

    // Two clicks at once move the lead one step.
    const clicks = await Promise.allSettled([1, 2].map(() => admin.repo.updateLead(admin.id, lead.id, { from: "new", to: "contacted" })));
    expect(clicks.filter((c) => c.status === "fulfilled")).toHaveLength(1);
    // The database and the app agree on every possible move.
    for (const from of LEAD_STATUSES)
      for (const to of LEAD_STATUSES) {
        const reset = { status: from, lost_reason: from === "lost" ? "other" : null };
        expect((await service.from("leads").update(reset).eq("id", other.id)).error).toBeNull();
        const move = admin.repo.updateLead(admin.id, other.id, { from, to, ...(to === "lost" ? { lostReason: "budget" as const } : {}) });
        if (canMoveLead(from, to)) await move;
        else await expect(move, `${from} > ${to}`).rejects.toThrow("invalid_transition");
      }
    await admin.repo.deleteLead(admin.id, lead.id);
    expect(await visitor.getShortlist(lead.shortlistToken)).toBeNull();
    expect(await mine()).toHaveLength(2);
  },
  30000,
);

test.runIf(process.env.ROOMMI_LOCAL_KEY && process.env.ROOMMI_LOCAL_SERVICE_KEY)(
  "local Supabase hands a lease over once the landlord approves",
  async () => {
    const [owner, leaver, next, rival, stranger] = await Promise.all(["landlord", "tenant", "tenant", "tenant", "tenant"].map(account));
    const service = createClient<Database>(endpoint, process.env.ROOMMI_LOCAL_SERVICE_KEY!, { auth: { persistSession: false } });
    const studies = { ...seedStudentProfiles[0] };
    for (const k of ["verification", "updatedAt"]) Reflect.deleteProperty(studies, k);
    for (const user of [leaver, next, rival])
      await user.repo.saveStudentProfile({
        ...studies,
        userId: user.id,
        programStart: "2034-03-01",
        programEnd: "2037-02-28",
      });
    const sample: NewListingInput = { ...seedListings.find((l) => l.id === "l-inha-01")!, photoUrls: [owner.id + "/sample.jpg"] };
    for (const k of ["landlordVerified", "createdAt", "photos", "ownerId", "id", "suspended"]) Reflect.deleteProperty(sample, k);
    const home = await owner.repo.createListing(owner.id, { ...sample, status: "published" });
    const asked = await leaver.repo.createLeaseRequest({ listingId: home.id, tenantId: leaver.id, termType: "year", moveIn: "2035-03-15" });
    const leaseId = (await owner.repo.decideLeaseRequest(asked.id, owner.id, "accept")).leaseId!;
    // Prices and visibility can change after a lease starts. The takeover keeps the lease's own terms.
    expect((await service.from("listings").update({ monthly_rent: 990_000 }).eq("id", home.id)).error).toBeNull();
    await owner.repo.setListingStatus(owner.id, home.id, "archived");
    expect((await leaver.repo.getListing(home.id))?.title).toBe(home.title);
    expect(await stranger.repo.getListing(home.id)).toBeNull();

    const post = { leaseId, handover: "2035-09-15", note: "  The desk can stay  ", photoUrls: [`${leaver.id}/${crypto.randomUUID()}.jpg`] };
    await expect(next.repo.createTakeover(next.id, post)).rejects.toThrow("not_allowed");
    // Mid-month, too little time left, before the lease, someone else's photo folder.
    for (const bad of [
      { handover: "2035-09-01" },
      { handover: "2035-12-15" },
      { handover: "2035-03-15" },
      { photoUrls: [`${owner.id}/a.jpg`] },
    ])
      await expect(leaver.repo.createTakeover(leaver.id, { ...post, ...bad })).rejects.toThrow("invalid");
    const cancelled = await leaver.repo.createTakeover(leaver.id, post);
    await expect(leaver.repo.createTakeover(leaver.id, post)).rejects.toThrow();
    const dropped = await next.repo.claimTakeover(next.id, cancelled.id);
    await expect(next.repo.cancelTakeover(next.id, cancelled.id)).rejects.toThrow("invalid_transition");
    await leaver.repo.cancelTakeover(leaver.id, cancelled.id);
    expect(await next.repo.getLeaseRequest(dropped.id, next.id)).toMatchObject({ status: "declined", declineReason: "takeover_cancelled" });

    const offer = await leaver.repo.createTakeover(leaver.id, post);
    expect(offer).toMatchObject({ leaseId, status: "open", handover: "2035-09-15", endDate: "2036-03-14", months: 6 });
    expect(await owner.repo.getLeaseTakeover(leaseId, owner.id)).toMatchObject({ id: offer.id });
    expect(await next.repo.getLeaseTakeover(leaseId, next.id)).toBeNull();
    const seen = (await next.repo.listTakeovers(next.id)).find((x) => x.id === offer.id)!;
    expect(seen).toMatchObject({
      mine: false,
      months: 6,
      monthlyRent: 400_000,
      note: "The desk can stay",
      listing: { id: home.id, addressKo: "" },
    });
    expect(seen.photoUrls).toEqual([expect.stringContaining(post.photoUrls[0])]);
    // The photo folder is the only trace of who lives there.
    expect(JSON.stringify({ ...seen, photoUrls: [] })).not.toContain(leaver.id);
    expect((await next.db.from("lease_takeovers").select("*")).data).toEqual([]);
    const anon = createClient<Database>(endpoint, process.env.ROOMMI_LOCAL_KEY!, { auth: { persistSession: false } });
    expect((await anon.rpc("takeovers")).error).toBeTruthy();
    expect((await next.db.rpc("hand_over_lease" as "takeovers", { r: {} } as never)).error).toBeTruthy();

    await expect(leaver.repo.claimTakeover(leaver.id, offer.id)).rejects.toThrow("not_allowed");
    await expect(stranger.repo.claimTakeover(stranger.id, offer.id)).rejects.toThrow("not_allowed");
    const [claim, other] = [
      await next.repo.claimTakeover(next.id, offer.id, "I start in September"),
      await rival.repo.claimTakeover(rival.id, offer.id),
    ];
    await expect(next.repo.claimTakeover(next.id, offer.id)).rejects.toThrow("duplicate_request");
    expect(claim).toMatchObject({ termType: "custom", months: 6, moveIn: "2035-09-15", endDate: "2036-03-14", takeoverId: offer.id });
    await expect(leaver.repo.decideLeaseRequest(claim.id, leaver.id, "accept")).rejects.toThrow("not_allowed");
    await expect(next.repo.decideLeaseRequest(claim.id, next.id, "accept")).rejects.toThrow("not_allowed");
    await owner.repo.decideLeaseRequest(other.id, owner.id, "decline", "other");
    await expect(rival.repo.claimTakeover(rival.id, offer.id)).rejects.toThrow("declined_before");

    const decisions = await Promise.allSettled([1, 2].map(() => owner.repo.decideLeaseRequest(claim.id, owner.id, "accept")));
    expect(decisions.filter((d) => d.status === "fulfilled")).toHaveLength(1);
    const { leaseId: newLease } = (await next.repo.getLeaseRequest(claim.id, next.id))!;
    expect(await leaver.repo.getLease(leaseId, leaver.id)).toMatchObject({
      startDate: "2035-03-15",
      endDate: "2035-09-14",
      status: "active",
    });
    expect(await next.repo.getLease(newLease!, next.id)).toMatchObject({
      startDate: "2035-09-15",
      endDate: "2036-03-14",
      monthlyRent: 400_000,
      deposit: 3_000_000,
      rentDueDay: 15,
    });
    const [paidByLeaver, paidByNext] = [await leaver.repo.listPayments(leaseId), await next.repo.listPayments(newLease!)];
    expect(paidByLeaver.map((p) => p.periodMonth)).toEqual(["2035-03", "2035-04", "2035-05", "2035-06", "2035-07", "2035-08"]);
    expect(paidByNext.map((p) => p.periodMonth)).toEqual(["2035-09", "2035-10", "2035-11", "2035-12", "2036-01", "2036-02"]);
    expect(await next.repo.getDeposit(newLease!)).toMatchObject({ amount: 3_000_000, status: "pending" });
    expect(await leaver.repo.getLeaseTakeover(leaseId, leaver.id)).toMatchObject({ status: "done" });
    expect((await stranger.repo.listTakeovers(stranger.id)).map((x) => x.id)).not.toContain(offer.id);
    expect((await next.repo.listTakeovers(next.id)).find((x) => x.id === offer.id)?.status).toBe("done");
  },
  40000,
);
