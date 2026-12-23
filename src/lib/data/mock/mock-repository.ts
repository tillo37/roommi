import { matchesFilter, sortListings } from "@/lib/search/listing-filter";
import { buildRentSchedule, todayIso } from "@/lib/domain/rent";
import type {
  LeaseRequest,
  Conversation,
  Deposit,
  Lease,
  Listing,
  Message,
  MessageTranslation,
  MoveOutReport,
  Profile,
  RentPayment,
  MovingRequest,
  StudentProfile,
  University,
  ViewingRequest,
} from "@/lib/domain/types";
import { addDays } from "@/lib/domain/lease-fit";
import { checkTerm, leaseEndDate, LeaseRequestError, nextLeaseRequestStatus, termMonths } from "@/lib/domain/lease-request";
import { ADMIN_NOTES_MAX, canMoveLead, SHORTLIST_MAX, type Lead } from "@/lib/domain/lead";
import { handoverOptions, type NewTakeover, type Takeover, type TakeoverHome } from "@/lib/domain/takeover";
import { MOVE_OUT_ITEM_KEYS } from "@/lib/domain/types";
import { SEED_UNIVERSITIES } from "@/lib/domain/universities";
import { NotAuthorizedError, NotFoundError, ValidationError, type Repository } from "../repository";
import {
  DISTRICTS,
  seedConversations,
  seedFavorites,
  seedListings,
  seedMessages,
  seedProfiles,
  seedRentedHomes,
  seedTakeovers,
  seedStudentProfiles,
  seedLeads,
  seedLeaseRequests,
  seedTranslations,
  seedViewingRequests,
  type DistrictKey,
} from "./seed";

interface Store {
  profiles: Map<string, Profile>;
  listings: Map<string, Listing>;
  favorites: Set<string>; // `${userId}:${listingId}`
  viewingRequests: Map<string, ViewingRequest>;
  movingRequests: Map<string, MovingRequest>;
  universities: Map<string, University>;
  studentProfiles: Map<string, StudentProfile>;
  conversations: Map<string, Conversation>;
  messages: Map<string, Message>;
  translations: Map<string, MessageTranslation>; // `${messageId}:${lang}`
  leases: Map<string, Lease>;
  leaseRequests: Map<string, LeaseRequest>;
  payments: Map<string, RentPayment>;
  deposits: Map<string, Deposit>; // by leaseId
  moveOuts: Map<string, MoveOutReport>; // by leaseId
  leads: Map<string, Lead>;
  takeovers: Map<string, StoredTakeover>;
}

type StoredTakeover = Takeover & Pick<NewTakeover, "note" | "photoUrls">;

/** Keeps one demo visitor from filling the server's memory. */
const DEMO_LEAD_LIMIT = 30;

let counter = 0;
export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}`;
}

const clone = <T>(v: T): T => structuredClone(v);

function addMonths(isoDate: string, months: number): string {
  const [y, m] = isoDate.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`;
}

function lastDayBefore(isoFirstOfMonth: string): string {
  const d = new Date(`${isoFirstOfMonth}T00:00:00Z`);
  d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
}

/** Leases are seeded relative to today so the demo always shows paid, due and upcoming rent. */
function seedLeases(store: Store): void {
  const today = todayIso();
  const thisMonth = `${today.slice(0, 7)}-01`;

  const azizStart = addMonths(thisMonth, -3);
  const aziz: Lease = {
    id: "lease-aziz",
    listingId: "l-inha-06",
    tenantId: "t-aziz",
    landlordId: "ll-kim",
    startDate: azizStart,
    endDate: lastDayBefore(addMonths(azizStart, 12)),
    deposit: 10_000_000,
    monthlyRent: 550_000,
    maintenanceFee: 130_000,
    rentDueDay: 15,
    status: "active",
    termType: "year",
    programEndDate: "2028-08-31",
    createdAt: new Date(`${azizStart}T00:00:00Z`).toISOString(),
  };

  const elenaStart = addMonths(thisMonth, -11);
  const elena: Lease = {
    id: "lease-elena",
    listingId: "l-inha-02",
    tenantId: "t-elena",
    landlordId: "ll-kim",
    startDate: elenaStart,
    endDate: lastDayBefore(addMonths(elenaStart, 12)),
    deposit: 5_000_000,
    monthlyRent: 450_000,
    maintenanceFee: 70_000,
    rentDueDay: 1,
    status: "active",
    termType: "until_graduation",
    programEndDate: "2027-02-28",
    createdAt: new Date(`${elenaStart}T00:00:00Z`).toISOString(),
  };

  const rented = seedTakeovers.map((offer): Lease => {
    const home = store.listings.get(offer.listingId)!;
    const startDate = addMonths(thisMonth, offer.started);
    const lease: Lease = {
      id: offer.id.replace("to-", "lease-"),
      listingId: home.id,
      tenantId: offer.tenantId,
      landlordId: home.ownerId,
      startDate,
      endDate: leaseEndDate(startDate, 12),
      deposit: home.deposit,
      monthlyRent: home.monthlyRent,
      maintenanceFee: home.maintenanceFee,
      rentDueDay: 1,
      status: "active",
      termType: "year",
      programEndDate: store.studentProfiles.get(offer.tenantId)?.programEnd ?? null,
      createdAt: new Date(`${startDate}T00:00:00Z`).toISOString(),
    };
    store.takeovers.set(offer.id, {
      id: offer.id,
      leaseId: lease.id,
      status: "open",
      handover: addMonths(thisMonth, offer.handover),
      endDate: lease.endDate,
      months: 12 + offer.started - offer.handover,
      note: offer.note,
      photoUrls: [],
    });
    return lease;
  });

  for (const lease of [aziz, elena, ...rented]) {
    store.leases.set(lease.id, lease);
    for (const p of buildRentSchedule(lease, (pm) => `pay-${lease.id}-${pm}`)) {
      // Everything before the current month is already paid.
      if (p.dueDate < thisMonth) {
        p.paidAt = new Date(`${p.dueDate}T01:00:00Z`).toISOString();
        p.receiptNo = `DEMO-${p.periodMonth.replace("-", "")}-${lease.id.slice(-4).toUpperCase()}`;
        p.providerRef = `mock_${p.id}`;
      }
      store.payments.set(p.id, p);
    }
  }

  const fundedAt = (lease: Lease) => new Date(new Date(lease.createdAt).getTime() - 7 * 86_400_000).toISOString();
  for (const lease of [aziz, elena, ...rented])
    store.deposits.set(lease.id, {
      id: lease.id.replace("lease-", "dep-"),
      leaseId: lease.id,
      amount: lease.deposit,
      status: "held",
      refundAmount: null,
      events: [
        {
          id: lease.id.replace("lease-", "de-"),
          at: fundedAt(lease),
          actorId: lease.tenantId,
          from: "pending",
          to: "held",
          note: "Deposit paid (demo)",
        },
      ],
    });
  store.moveOuts.set(elena.id, {
    leaseId: elena.id,
    items: MOVE_OUT_ITEM_KEYS.map((key) => ({
      key,
      ok: key !== "walls",
      ...(key === "walls" ? { note: "Small scuff near the desk" } : {}),
    })),
    photoUrls: ["/api/placeholder/moveout-elena-0?kind=room", "/api/placeholder/moveout-elena-1?kind=bathroom"],
    tenantConfirmedAt: new Date(Date.now() - 30 * 3_600_000).toISOString(),
    landlordConfirmedAt: null,
    proposedDeduction: 50_000,
    updatedAt: new Date(Date.now() - 30 * 3_600_000).toISOString(),
  });
}

function createStore(): Store {
  const store: Store = {
    profiles: new Map(seedProfiles.map((p) => [p.id, clone(p)])),
    listings: new Map([...seedListings, ...seedRentedHomes].map((l) => [l.id, clone(l)])),
    favorites: new Set(seedFavorites.map((f) => `${f.userId}:${f.listingId}`)),
    viewingRequests: new Map(seedViewingRequests.map((v) => [v.id, clone(v)])),
    movingRequests: new Map(),
    universities: new Map(SEED_UNIVERSITIES.map((u) => [u.id, clone(u)])),
    studentProfiles: new Map(seedStudentProfiles.map((p) => [p.userId, clone(p)])),
    conversations: new Map(seedConversations.map((c) => [c.id, clone(c)])),
    messages: new Map(seedMessages.map((m) => [m.id, clone(m)])),
    translations: new Map(seedTranslations.map((t) => [`${t.messageId}:${t.targetLanguage}`, clone(t)])),
    leases: new Map(),
    leaseRequests: new Map(seedLeaseRequests.map((r) => [r.id, clone(r)])),
    payments: new Map(),
    deposits: new Map(),
    moveOuts: new Map(),
    leads: new Map(seedLeads.map((l) => [l.id, clone(l)])),
    takeovers: new Map(),
  };
  seedLeases(store);
  return store;
}

// Replay IDs are available only on this in-memory implementation.
export type MockRepository = Repository & {
  createLeaseRequest(input: Parameters<Repository["createLeaseRequest"]>[0], id: string): Promise<LeaseRequest>;
  claimTakeover(tenantId: string, takeoverId: string, message: string | undefined, id: string): Promise<LeaseRequest>;
};
export function createMockRepository(yearShift = 0): MockRepository {
  const s = createStore();
  // Keep the demo's academic calendar current. Tests use the fixed seed year.
  if (yearShift) {
    const shift = (date: string) => {
      const y = Number(date.slice(0, 4)) + yearShift;
      const month = Number(date.slice(5, 7));
      const day = Math.min(Number(date.slice(8, 10)), new Date(Date.UTC(y, month, 0)).getUTCDate());
      return y + date.slice(4, 8) + String(day).padStart(2, "0") + date.slice(10);
    };
    for (const l of s.listings.values()) l.availableFrom = shift(l.availableFrom);
    for (const p of s.studentProfiles.values()) {
      p.programStart = shift(p.programStart);
      p.programEnd = shift(p.programEnd);
      if (p.arrivalDate) p.arrivalDate = shift(p.arrivalDate);
    }
    for (const l of s.leads.values()) l.moveIn = shift(l.moveIn);
    for (const r of s.leaseRequests.values()) {
      r.moveIn = shift(r.moveIn);
      r.endDate = leaseEndDate(r.moveIn, r.months);
      if (r.programEndDate) r.programEndDate = shift(r.programEndDate);
    }
  }

  function assertAdmin(userId: string) {
    if (s.profiles.get(userId)?.role !== "admin") throw new NotAuthorizedError();
  }

  const isParticipant = (c: { tenantId: string; landlordId: string }, userId: string) => c.tenantId === userId || c.landlordId === userId;

  function assertAvailable(listingId: string, start: string, end: string) {
    const listing = s.listings.get(listingId);
    if (!listing || listing.status !== "published" || !listing.acceptsForeignStudents) throw new NotFoundError();
    if (
      start < listing.availableFrom ||
      [...s.leases.values()].some((l) => l.listingId === listingId && l.status !== "ended" && start <= l.endDate && end >= l.startDate)
    )
      throw new ValidationError("unavailable");
  }

  const paidFrom = (leaseId: string, date: string) =>
    [...s.payments.values()].some((p) => p.leaseId === leaseId && p.paidAt && p.periodMonth >= date.slice(0, 7));

  /** Ends the old lease the day before the handover and moves the installments that are left to the new one. */
  function handOver(r: LeaseRequest): Lease {
    const offer = s.takeovers.get(r.takeoverId!);
    const old = offer && s.leases.get(offer.leaseId);
    if (
      !old ||
      offer.status !== "open" ||
      old.status !== "active" ||
      r.moveIn < todayIso() ||
      paidFrom(old.id, r.moveIn) ||
      s.listings.get(r.listingId)?.suspended
    )
      throw new ValidationError("unavailable");
    const lease: Lease = {
      ...old,
      id: "lease-" + r.id,
      tenantId: r.tenantId,
      startDate: r.moveIn,
      termType: r.termType,
      programEndDate: r.programEndDate,
      createdAt: new Date().toISOString(),
    };
    old.endDate = addDays(r.moveIn, -1);
    s.leases.set(lease.id, lease);
    for (const p of s.payments.values()) {
      if (p.leaseId !== old.id || p.periodMonth < r.moveIn.slice(0, 7)) continue;
      p.leaseId = lease.id;
      if (p.dueDate < r.moveIn) p.dueDate = r.moveIn;
    }
    s.deposits.set(lease.id, {
      id: newId("dep"),
      leaseId: lease.id,
      amount: lease.deposit,
      status: "pending",
      refundAmount: null,
      events: [],
    });
    offer.status = "done";
    return lease;
  }

  const repo = {
    async createProfile(input) {
      const palette = ["#2563eb", "#db2777", "#16a34a", "#ea580c", "#7c3aed", "#0891b2"];
      const profile: Profile = {
        id: newId(input.role === "landlord" ? "ll" : "t"),
        role: input.role,
        displayName: input.displayName,
        preferredLanguage: input.preferredLanguage,
        speaks: input.speaks,
        avatarColor: palette[s.profiles.size % palette.length],
        phoneVerified: false,
        identityVerified: false,
        createdAt: new Date().toISOString(),
      };
      s.profiles.set(profile.id, profile);
      return clone(profile);
    },
    async listUniversities() {
      return [...s.universities.values()].map(clone);
    },
    async getUniversity(id) {
      const u = s.universities.get(id);
      return u ? clone(u) : null;
    },
    async getStudentProfile(userId) {
      const p = s.studentProfiles.get(userId);
      return p ? clone(p) : null;
    },
    async listApplicants() {
      return [...s.studentProfiles.values()].map(({ userId, universityId, degreeLevel, verification }) => ({
        userId,
        universityId,
        degreeLevel,
        verified: verification.status === "verified",
      }));
    },
    async saveStudentProfile(input) {
      if (s.profiles.get(input.userId)?.role !== "tenant") throw new NotAuthorizedError("Only students have a student profile");
      if (!s.universities.has(input.universityId)) throw new NotFoundError("University not found");
      const prev = s.studentProfiles.get(input.userId);
      // Changing university invalidates an earlier verification.
      const verification = prev && prev.universityId === input.universityId ? prev.verification : { status: "none" as const, method: null };
      const next: StudentProfile = { ...clone(input), verification, updatedAt: new Date().toISOString() };
      s.studentProfiles.set(input.userId, next);
      return clone(next);
    },
    async setVerification(userId, verification) {
      const prev = s.studentProfiles.get(userId);
      if (!prev) throw new NotFoundError("Student profile not found");
      prev.verification = clone(verification);
      prev.updatedAt = new Date().toISOString();
      return clone(prev);
    },
    async getProfile(id) {
      const p = s.profiles.get(id);
      return p ? clone(p) : null;
    },
    async listProfiles() {
      return [...s.profiles.values()].map(clone);
    },
    async updateProfile(id, patch) {
      const p = s.profiles.get(id);
      if (!p) throw new NotFoundError("Profile not found");
      Object.assign(p, patch);
      return clone(p);
    },

    async listListings(filter = {}, sort = "newest") {
      return sortListings(
        [...s.listings.values()].filter((l) => matchesFilter(l, filter)),
        sort,
      ).map(clone);
    },
    async getListing(id) {
      const l = s.listings.get(id);
      return l ? clone(l) : null;
    },
    async getListingsByIds(ids) {
      return ids
        .map((id) => s.listings.get(id))
        .filter((l): l is Listing => Boolean(l))
        .map(clone);
    },
    async createListing(ownerId, input) {
      const owner = s.profiles.get(ownerId);
      if (owner?.role !== "landlord") throw new NotAuthorizedError("Only landlords can create listings");
      const id = newId("l");
      const district = (input.district in DISTRICTS ? input.district : "inha") as DistrictKey;
      const base = DISTRICTS[district];
      const { photoUrls, ...rest } = input;
      const listing: Listing = {
        ...rest,
        id,
        ownerId,
        suspended: false,
        district,
        landlordVerified: owner.identityVerified,
        lat: input.lat ?? base.lat + (Math.random() - 0.5) * 0.01,
        lng: input.lng ?? base.lng + (Math.random() - 0.5) * 0.01,
        photos: (photoUrls.length ? photoUrls : [`/api/placeholder/${id}-0?kind=room`]).map((url, position) => ({
          id: `${id}-p${position}`,
          url,
          position,
        })),
        createdAt: new Date().toISOString(),
      };
      s.listings.set(id, listing);
      return clone(listing);
    },
    async setListingStatus(ownerId, listingId, status) {
      const l = s.listings.get(listingId);
      if (!l) throw new NotFoundError("Listing not found");
      if (l.ownerId !== ownerId) throw new NotAuthorizedError();
      if (l.suspended && status !== l.status) throw new ValidationError("not_allowed");
      l.status = status;
      return clone(l);
    },

    async listFavoriteIds(userId) {
      return [...s.favorites].filter((k) => k.startsWith(`${userId}:`)).map((k) => k.split(":")[1]);
    },
    async toggleFavorite(userId, listingId) {
      const key = `${userId}:${listingId}`;
      if (s.favorites.has(key)) {
        s.favorites.delete(key);
        return false;
      }
      s.favorites.add(key);
      return true;
    },

    async createViewingRequest(input) {
      const listing = s.listings.get(input.listingId);
      if (!listing || listing.status !== "published") throw new NotFoundError("Listing not found");
      const req: ViewingRequest = {
        id: newId("v"),
        listingId: input.listingId,
        tenantId: input.tenantId,
        landlordId: listing.ownerId,
        mode: input.mode,
        slots: input.slots,
        acceptedSlot: null,
        status: "pending",
        ...(input.note ? { note: input.note } : {}),
        createdAt: new Date().toISOString(),
      };
      s.viewingRequests.set(req.id, req);
      return clone(req);
    },
    async listViewingRequests(userId) {
      return [...s.viewingRequests.values()]
        .filter((v) => isParticipant(v, userId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(clone);
    },
    async respondToViewingRequest(landlordId, requestId, response) {
      const v = s.viewingRequests.get(requestId);
      if (!v) throw new NotFoundError();
      if (v.landlordId !== landlordId) throw new NotAuthorizedError();
      if (v.status !== "pending") return clone(v);
      if ("accept" in response) {
        if (!v.slots.includes(response.accept)) throw new Error("Slot was not proposed by the tenant");
        v.status = "accepted";
        v.acceptedSlot = response.accept;
      } else {
        v.status = "declined";
      }
      return clone(v);
    },

    async getOrCreateConversation(listingId, tenantId) {
      const listing = s.listings.get(listingId);
      if (!listing || listing.status !== "published") throw new NotFoundError("Listing not found");
      const existing = [...s.conversations.values()].find((c) => c.listingId === listingId && c.tenantId === tenantId);
      if (existing) return clone(existing);
      const now = new Date().toISOString();
      const conv: Conversation = {
        id: newId("c"),
        listingId,
        tenantId,
        landlordId: listing.ownerId,
        createdAt: now,
        lastMessageAt: now,
      };
      s.conversations.set(conv.id, conv);
      return clone(conv);
    },
    async listConversations(userId) {
      return [...s.conversations.values()]
        .filter((c) => isParticipant(c, userId))
        .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
        .map(clone);
    },
    async getConversation(id, userId) {
      const c = s.conversations.get(id);
      return c && isParticipant(c, userId) ? clone(c) : null;
    },
    async listMessages(conversationId, userId) {
      const c = s.conversations.get(conversationId);
      if (!c || !isParticipant(c, userId)) throw new NotAuthorizedError();
      return [...s.messages.values()]
        .filter((m) => m.conversationId === conversationId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map(clone);
    },
    async addMessage(input) {
      const c = s.conversations.get(input.conversationId);
      if (!c || !isParticipant(c, input.senderId)) throw new NotAuthorizedError();
      const msg: Message = { ...input, id: newId("m"), createdAt: new Date().toISOString() };
      s.messages.set(msg.id, msg);
      c.lastMessageAt = msg.createdAt;
      return clone(msg);
    },
    async getTranslation(messageId, target) {
      const t = s.translations.get(`${messageId}:${target}`);
      return t ? clone(t) : null;
    },
    async saveTranslation(t) {
      s.translations.set(`${t.messageId}:${t.targetLanguage}`, clone(t));
    },

    async listLeases(userId) {
      return [...s.leases.values()].filter((l) => isParticipant(l, userId)).map(clone);
    },
    async getLease(id, userId) {
      const l = s.leases.get(id);
      return l && isParticipant(l, userId) ? clone(l) : null;
    },
    async createLease(input, id = newId("lease")) {
      assertAvailable(input.listingId, input.startDate, input.endDate);
      const lease: Lease = { ...input, id, status: "active", createdAt: new Date().toISOString() };
      s.leases.set(lease.id, lease);
      for (const p of buildRentSchedule(lease, (pm) => `pay-${lease.id}-${pm}`)) s.payments.set(p.id, p);
      s.deposits.set(lease.id, {
        id: newId("dep"),
        leaseId: lease.id,
        amount: lease.deposit,
        status: "pending",
        refundAmount: null,
        events: [],
      });
      return clone(lease);
    },
    async createLeaseRequest(input, id = newId("lr")) {
      const tenant = s.profiles.get(input.tenantId);
      if (tenant?.role !== "tenant") throw new NotAuthorizedError("Only students can request a lease");
      const listing = s.listings.get(input.listingId);
      if (!listing || listing.status !== "published") throw new NotFoundError("Listing not found");
      const dup = [...s.leaseRequests.values()].some(
        (r) => r.listingId === input.listingId && r.tenantId === input.tenantId && r.status === "pending",
      );
      if (dup) throw new ValidationError("duplicate_request");
      const student = s.studentProfiles.get(input.tenantId) ?? null;
      const programEnd = student?.programEnd ?? null;
      const months = termMonths(input.termType, { moveIn: input.moveIn, programEnd, customMonths: input.customMonths });
      const issues = checkTerm(listing, input.termType, months);
      if (issues.length || months === null) throw new ValidationError(issues[0] ?? "unknown_length");
      assertAvailable(listing.id, input.moveIn, leaseEndDate(input.moveIn, months));
      const req: LeaseRequest = {
        id,
        listingId: listing.id,
        tenantId: input.tenantId,
        landlordId: listing.ownerId,
        termType: input.termType,
        months,
        moveIn: input.moveIn,
        endDate: leaseEndDate(input.moveIn, months),
        programEndDate: programEnd,
        ...(input.message ? { message: input.message } : {}),
        status: "pending",
        leaseId: null,
        takeoverId: null,
        createdAt: new Date().toISOString(),
      };
      s.leaseRequests.set(req.id, req);
      return clone(req);
    },
    async createTakeover(tenantId, input) {
      const lease = s.leases.get(input.leaseId);
      if (!lease || lease.tenantId !== tenantId) throw new NotAuthorizedError();
      if ([...s.takeovers.values()].some((x) => x.leaseId === lease.id && x.status === "open")) throw new ValidationError("invalid");
      if (s.listings.get(lease.listingId)?.suspended) throw new ValidationError("unavailable");
      const payments = [...s.payments.values()].filter((p) => p.leaseId === lease.id);
      const option = handoverOptions(lease, payments, todayIso()).find((o) => o.date === input.handover);
      if (!option) throw new ValidationError("invalid");
      const offer: Takeover = {
        id: newId("to"),
        leaseId: lease.id,
        status: "open",
        handover: option.date,
        endDate: lease.endDate,
        months: option.months,
      };
      s.takeovers.set(offer.id, { ...offer, note: input.note, photoUrls: input.photoUrls });
      return offer;
    },
    async cancelTakeover(tenantId, takeoverId) {
      const offer = s.takeovers.get(takeoverId);
      if (!offer || offer.status !== "open" || s.leases.get(offer.leaseId)?.tenantId !== tenantId)
        throw new ValidationError("invalid_transition");
      offer.status = "cancelled";
      for (const r of s.leaseRequests.values())
        if (r.takeoverId === takeoverId && r.status === "pending")
          Object.assign(r, { status: "declined", declineReason: "takeover_cancelled", decidedAt: new Date().toISOString() });
    },
    async getLeaseTakeover(leaseId, userId) {
      const lease = s.leases.get(leaseId);
      if (!lease || !isParticipant(lease, userId)) return null;
      // Newest first, and an open one before a completed one.
      const offers = [...s.takeovers.values()].filter((x) => x.leaseId === leaseId && x.status !== "cancelled").reverse();
      const offer = offers.find((x) => x.status === "open") ?? offers[0];
      if (!offer) return null;
      const { id, status, handover, endDate, months } = offer;
      return { id, leaseId, status, handover, endDate, months };
    },
    async listTakeovers(userId) {
      const today = todayIso();
      return [...s.takeovers.values()]
        .flatMap(({ leaseId, ...offer }): TakeoverHome[] => {
          const lease = s.leases.get(leaseId)!;
          const listing = s.listings.get(lease.listingId)!;
          const open = offer.status === "open" && offer.handover >= today && !listing.suspended;
          const asked = [...s.leaseRequests.values()].some((r) => r.takeoverId === offer.id && r.tenantId === userId);
          if (!open && !asked) return [];
          const { deposit, monthlyRent, maintenanceFee } = lease;
          return [
            clone({
              ...offer,
              mine: lease.tenantId === userId,
              deposit,
              monthlyRent,
              maintenanceFee,
              listing: { ...listing, addressKo: "" },
            }),
          ];
        })
        .sort((a, b) => a.handover.localeCompare(b.handover));
    },
    async claimTakeover(tenantId, takeoverId, message, id = newId("lr")) {
      const offer = s.takeovers.get(takeoverId);
      const lease = offer && s.leases.get(offer.leaseId);
      if (!lease || offer.status !== "open" || offer.handover < todayIso() || s.listings.get(lease.listingId)?.suspended)
        throw new ValidationError("unavailable");
      if (s.profiles.get(tenantId)?.role !== "tenant" || lease.tenantId === tenantId) throw new NotAuthorizedError();
      const student = s.studentProfiles.get(tenantId);
      if (!student) throw new NotAuthorizedError();
      for (const r of s.leaseRequests.values()) {
        if (r.tenantId !== tenantId) continue;
        if (r.listingId === lease.listingId && r.status === "pending") throw new ValidationError("duplicate_request");
        if (r.takeoverId === takeoverId && r.status === "declined") throw new ValidationError("declined_before");
      }
      const req: LeaseRequest = {
        id,
        listingId: lease.listingId,
        tenantId,
        landlordId: lease.landlordId,
        termType: "custom",
        months: offer.months,
        moveIn: offer.handover,
        endDate: offer.endDate,
        programEndDate: student.programEnd,
        ...(message ? { message } : {}),
        status: "pending",
        leaseId: null,
        takeoverId,
        createdAt: new Date().toISOString(),
      };
      s.leaseRequests.set(req.id, req);
      return clone(req);
    },
    async listLeaseRequests(userId) {
      return [...s.leaseRequests.values()]
        .filter((r) => r.tenantId === userId || r.landlordId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(clone);
    },
    async getLeaseRequest(id, userId) {
      const r = s.leaseRequests.get(id);
      return r && (r.tenantId === userId || r.landlordId === userId) ? clone(r) : null;
    },
    async decideLeaseRequest(id, actorId, action, reason) {
      const r = s.leaseRequests.get(id);
      if (!r) throw new NotFoundError("Lease request not found");
      const actor = actorId === r.landlordId ? "landlord" : actorId === r.tenantId ? "tenant" : null;
      if (!actor) throw new NotAuthorizedError();
      let next;
      try {
        next = nextLeaseRequestStatus(r.status, action, actor);
      } catch (e) {
        if (e instanceof LeaseRequestError) throw new ValidationError(e.code);
        throw e;
      }
      const now = new Date().toISOString();
      if (next === "accepted") {
        const listing = s.listings.get(r.listingId);
        if (!listing || listing.ownerId !== actorId) throw new NotFoundError();
        if (!r.takeoverId && checkTerm(listing, r.termType, r.months).length) throw new ValidationError("unavailable");
        const lease = r.takeoverId
          ? handOver(r)
          : await repo.createLease(
              {
                listingId: r.listingId,
                tenantId: r.tenantId,
                landlordId: r.landlordId,
                startDate: r.moveIn,
                endDate: r.endDate,
                deposit: listing.deposit,
                monthlyRent: listing.monthlyRent,
                maintenanceFee: listing.maintenanceFee,
                rentDueDay: Math.min(28, Number(r.moveIn.slice(8, 10))),
                termType: r.termType,
                programEndDate: r.programEndDate,
              },
              "lease-" + r.id,
            );
        r.leaseId = lease.id;
        // The home is taken for that period: close the other pending requests for it.
        for (const other of s.leaseRequests.values()) {
          if (
            other.id !== r.id &&
            other.listingId === r.listingId &&
            other.status === "pending" &&
            other.moveIn <= r.endDate &&
            other.endDate >= r.moveIn
          ) {
            Object.assign(other, { status: "declined", declineReason: "listing_taken", decidedAt: now });
          }
        }
      }
      r.status = next;
      r.decidedAt = now;
      if (next === "declined") r.declineReason = reason ?? "other";
      return clone(r);
    },
    async listPayments(leaseId) {
      return [...s.payments.values()]
        .filter((p) => p.leaseId === leaseId)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .map(clone);
    },
    async savePayment(p) {
      s.payments.set(p.id, clone(p));
    },
    async getDeposit(leaseId) {
      const d = s.deposits.get(leaseId);
      return d ? clone(d) : null;
    },
    async saveDeposit(d) {
      s.deposits.set(d.leaseId, clone(d));
    },
    async getMoveOutReport(leaseId) {
      const r = s.moveOuts.get(leaseId);
      return r ? clone(r) : null;
    },
    async saveMoveOutReport(r) {
      s.moveOuts.set(r.leaseId, clone(r));
    },

    async createMovingRequest(input) {
      const req: MovingRequest = { ...clone(input), id: newId("mv"), status: "submitted", createdAt: new Date().toISOString() };
      s.movingRequests.set(req.id, req);
      return clone(req);
    },
    async listMovingRequests(tenantId) {
      return [...s.movingRequests.values()]
        .filter((r) => r.tenantId === tenantId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(clone);
    },
    async cancelMovingRequest(tenantId, id) {
      const req = s.movingRequests.get(id);
      if (!req) throw new NotFoundError("Moving request not found");
      if (req.tenantId !== tenantId) throw new NotAuthorizedError();
      req.status = "cancelled";
      return clone(req);
    },

    async createLead(input) {
      if (input.moveIn < todayIso() || !s.universities.has(input.universityId)) throw new ValidationError("invalid");
      if (s.leads.size >= DEMO_LEAD_LIMIT) throw new ValidationError("rate_limited");
      const id = newId("lead");
      s.leads.set(id, {
        ...clone(input),
        id,
        status: "new",
        lostReason: null,
        adminNotes: "",
        listingIds: [],
        shortlistToken: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        matchedAt: null,
      });
    },
    async getShortlist(token) {
      const lead = [...s.leads.values()].find((l) => l.shortlistToken === token);
      if (!lead) return null;
      const listings = lead.listingIds.flatMap((id) => s.listings.get(id) ?? []).filter((l) => l.status === "published");
      return clone({ universityId: lead.universityId, moveIn: lead.moveIn, stayMonths: lead.stayMonths, listings });
    },
    async listLeads(adminId) {
      assertAdmin(adminId);
      return [...s.leads.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(clone);
    },
    async updateLead(adminId, leadId, patch) {
      assertAdmin(adminId);
      const lead = s.leads.get(leadId);
      if (!lead) throw new ValidationError("invalid");
      if ("to" in patch) {
        if (lead.status !== patch.from || !canMoveLead(patch.from, patch.to) || (patch.to === "lost" && !patch.lostReason))
          throw new ValidationError("invalid_transition");
        lead.status = patch.to;
        lead.lostReason = patch.to === "lost" ? patch.lostReason! : null;
        if (patch.to === "matched") lead.matchedAt = new Date().toISOString();
        if (patch.to === "contacted") lead.matchedAt = null;
      } else if ("adminNotes" in patch) {
        if (patch.adminNotes.length > ADMIN_NOTES_MAX) throw new ValidationError("invalid");
        lead.adminNotes = patch.adminNotes;
      } else {
        const ids = patch.listingIds;
        if (ids.length > SHORTLIST_MAX || new Set(ids).size !== ids.length || ids.some((id) => !s.listings.has(id)))
          throw new ValidationError("invalid");
        lead.listingIds = [...ids];
      }
    },
    async deleteLead(adminId, leadId) {
      assertAdmin(adminId);
      if (!s.leads.delete(leadId)) throw new ValidationError("invalid");
    },

    async getAdminSnapshot(adminId) {
      assertAdmin(adminId);
      const today = todayIso();
      const newest = (a: { createdAt: string }, b: { createdAt: string }) => b.createdAt.localeCompare(a.createdAt);
      return {
        accounts: [...s.profiles.values()].sort(newest).map((p) => {
          const student = s.studentProfiles.get(p.id);
          return {
            id: p.id,
            role: p.role,
            displayName: p.displayName,
            identityVerified: p.identityVerified,
            createdAt: p.createdAt,
            universityId: student?.universityId ?? null,
            degreeLevel: student?.degreeLevel ?? null,
            nationality: student?.nationality ?? null,
            studentVerified: student?.verification.status === "verified",
          };
        }),
        listings: [...s.listings.values()].sort(newest).map((l) => ({
          id: l.id,
          ownerId: l.ownerId,
          title: l.title,
          areaLabel: l.areaLabel,
          roomType: l.roomType,
          status: l.status,
          suspended: l.suspended,
          deposit: l.deposit,
          monthlyRent: l.monthlyRent,
          maintenanceFee: l.maintenanceFee,
          createdAt: l.createdAt,
        })),
        requests: [...s.leaseRequests.values()].sort(newest).map((r) => ({
          id: r.id,
          listingId: r.listingId,
          tenantId: r.tenantId,
          landlordId: r.landlordId,
          termType: r.termType,
          months: r.months,
          moveIn: r.moveIn,
          status: r.status,
          createdAt: r.createdAt,
          decidedAt: r.decidedAt ?? null,
        })),
        activeLeases: [...s.leases.values()].filter((l) => l.status === "active" && l.endDate >= today).length,
        pendingViewings: [...s.viewingRequests.values()].filter((v) => v.status === "pending").length,
      };
    },
    async setListingSuspended(adminId, listingId, suspended) {
      assertAdmin(adminId);
      const l = s.listings.get(listingId);
      if (!l || l.suspended === suspended || (suspended && l.status !== "published")) throw new ValidationError("invalid_transition");
      l.suspended = suspended;
      l.status = suspended ? "archived" : "published";
    },
    async setLandlordVerified(adminId, landlordId, verified) {
      assertAdmin(adminId);
      const p = s.profiles.get(landlordId);
      if (p?.role !== "landlord") throw new ValidationError("invalid");
      p.identityVerified = verified;
      for (const l of s.listings.values()) if (l.ownerId === landlordId) l.landlordVerified = verified;
    },
  } satisfies Repository;
  return repo;
}
