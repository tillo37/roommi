import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables, TablesInsert } from "./database.types";
import type { Repository } from "../repository";
import { NotAuthorizedError, NotFoundError, ValidationError } from "../repository";
import { matchesFilter, sortListings } from "@/lib/search/listing-filter";
import type { AdminSnapshot } from "@/lib/domain/admin";
import type { Lead, Shortlist } from "@/lib/domain/lead";
import type { Takeover, TakeoverHome } from "@/lib/domain/takeover";
import { AREAS, type AreaKey } from "@/lib/domain/areas";
import { checkTerm, termMonths } from "@/lib/domain/lease-request";
import type { Listing, StudentProfile, LeaseRequest, MovingRequest } from "@/lib/domain/types";

type Result<T> = { data: T; error: { message: string; code: string } | null };
function read<T>({ data, error }: Result<T>): NonNullable<T> {
  if (error) {
    if (error.code === "23505") throw new ValidationError("duplicate_request");
    if (error.code === "23P01") throw new ValidationError("unavailable");
    if (["not_allowed", "invalid_transition", "invalid", "unavailable", "rate_limited", "declined_before"].includes(error.message))
      throw new ValidationError(error.message);
    throw new Error("Database operation failed (" + error.code + ")");
  }
  if (data == null) throw new NotFoundError();
  return data;
}
// Only rename top-level columns. JSON fields (security, items) keep their domain shape.
function camel<T>(row: object): T {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v])) as T;
}
function insert<K extends keyof Database["public"]["Tables"]>(row: object): TablesInsert<K> {
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()), v])) as TablesInsert<K>;
}
const uuid = (id: string) => /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id);
function demoOnly(): never {
  throw new NotAuthorizedError("Demo-only operation");
}
export function createSupabaseRepository(db: SupabaseClient<Database>): Repository {
  const media = db.storage.from("listing-media");
  const homes = () =>
    db.from("listings").select("*,listing_photos(*),viewing_checklists(*),profiles!listings_owner_id_fkey(identity_verified)");
  type Home = Tables<"listings"> & {
    listing_photos: Tables<"listing_photos">[];
    viewing_checklists: Tables<"viewing_checklists"> | null;
    profiles: { identity_verified: boolean } | null;
  };
  function listing({ listing_photos, viewing_checklists, profiles, ...row }: Home): Listing {
    return {
      ...camel<Listing>(row),
      landlordVerified: profiles?.identity_verified ?? false,
      photos: listing_photos
        .sort((a, b) => a.position - b.position)
        .map((p) => ({
          id: p.id,
          url: media.getPublicUrl(p.storage_path).data.publicUrl,
          caption: p.caption ?? undefined,
          position: p.position,
        })),
      checklist: viewing_checklists ? camel<NonNullable<Listing["checklist"]>>(viewing_checklists) : null,
    };
  }
  const repo: Repository = {
    createProfile: demoOnly,
    setVerification: demoOnly,
    createLease: demoOnly,
    savePayment: demoOnly,
    saveDeposit: demoOnly,
    saveMoveOutReport: demoOnly,
    async getProfile(id) {
      if (!uuid(id)) return null;
      const r = await db.from("profiles").select("*").eq("id", id).maybeSingle();
      return !r.error && !r.data ? null : camel(read(r));
    },
    async listProfiles() {
      return read(await db.from("profiles").select("*")).map((row) => camel(row));
    },
    async updateProfile(id, patch) {
      return camel(read(await db.from("profiles").update(insert<"profiles">(patch)).eq("id", id).select().single()));
    },
    async listUniversities() {
      return read(await db.from("universities").select("*").order("name_en")).map((row) => camel(row));
    },
    async getUniversity(id) {
      return (await repo.listUniversities()).find((u) => u.id === id) ?? null;
    },
    async listApplicants() {
      return read(await db.rpc("applicant_summaries")).map((row) => camel({ ...row, degreeLevel: row.degree }));
    },
    async getStudentProfile(id) {
      const result = await db.from("student_profiles").select("*").eq("user_id", id).maybeSingle();
      if (!result.data && !result.error) return null;
      const row = read(result);
      const verified = (await repo.listApplicants()).some((a) => a.userId === id && a.verified);
      return {
        ...camel<StudentProfile>({ ...row, degreeLevel: row.degree }),
        verification: verified ? { status: "verified", method: "university_email" } : { status: "none", method: null },
      };
    },
    async saveStudentProfile(input) {
      const { degreeLevel, ...other } = input;
      read(
        await db
          .from("student_profiles")
          .upsert(insert<"student_profiles">({ ...other, degree: degreeLevel }))
          .select()
          .single(),
      );
      return (await repo.getStudentProfile(input.userId))!;
    },
    async listListings(filter = {}, sort = "newest") {
      let q = homes().in("status", filter.statuses ?? ["published"]);
      if (filter.ownerId) q = q.eq("owner_id", filter.ownerId);
      if (filter.foreignStudentsOnly) q = q.eq("accepts_foreign_students", true);
      if (filter.maxDeposit) q = q.lte("deposit", filter.maxDeposit);
      if (filter.maxMonthlyRent) q = q.lte("monthly_rent", filter.maxMonthlyRent);
      return sortListings(
        read(await q)
          .map(listing)
          .filter((l) => matchesFilter(l, filter)),
        sort,
      );
    },
    async getListing(id) {
      return (await repo.getListingsByIds([id]))[0] ?? null;
    },
    async getListingsByIds(ids) {
      const valid = ids.filter(uuid);
      if (!valid.length) return [];
      const list = read(await homes().in("id", valid)).map(listing);
      return list.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    },
    async createListing(ownerId, input) {
      const { photoUrls, checklist, status, ...rest } = input;
      const area = AREAS[input.district as AreaKey];
      const row = insert<"listings">({ ...rest, ownerId, status: "draft", lat: area.lat, lng: area.lng });
      delete row.is_semi_basement;
      const { id } = read(await db.from("listings").insert(row).select("id").single());
      try {
        if (checklist)
          read(
            await db
              .from("viewing_checklists")
              .insert(insert<"viewing_checklists">({ ...checklist, listingId: id }))
              .select(),
          );
        read(
          await db
            .from("listing_photos")
            .insert(photoUrls.map((path, position) => ({ listing_id: id, position, storage_path: path })))
            .select(),
        );
        return await repo.setListingStatus(ownerId, id, status);
      } catch (e) {
        await db.from("listings").delete().eq("id", id);
        throw e;
      }
    },
    async setListingStatus(ownerId, id, status) {
      read(await db.from("listings").update({ status }).eq("id", id).eq("owner_id", ownerId).select().single());
      return (await repo.getListing(id))!;
    },
    async listFavoriteIds(userId) {
      return read(await db.from("favorites").select("listing_id").eq("user_id", userId)).map((f) => f.listing_id);
    },
    async toggleFavorite(userId, listingId) {
      if ((await repo.listFavoriteIds(userId)).includes(listingId)) {
        read(await db.from("favorites").delete().eq("listing_id", listingId).eq("user_id", userId).select());
        return false;
      }
      read(await db.from("favorites").insert({ user_id: userId, listing_id: listingId }).select());
      return true;
    },
    async createViewingRequest(input) {
      const l = await repo.getListing(input.listingId);
      if (!l) throw new NotFoundError();
      return camel(
        read(
          await db
            .from("viewing_requests")
            .insert(insert<"viewing_requests">({ ...input, landlordId: l.ownerId }))
            .select()
            .single(),
        ),
      );
    },
    async listViewingRequests() {
      return read(await db.from("viewing_requests").select("*").order("created_at", { ascending: false })).map((row) => camel(row));
    },
    async respondToViewingRequest(owner, id, response) {
      return camel(
        read(
          await db
            .from("viewing_requests")
            .update("accept" in response ? { status: "accepted", accepted_slot: response.accept } : { status: "declined" })
            .eq("id", id)
            .eq("landlord_id", owner)
            .eq("status", "pending")
            .select()
            .single(),
        ),
      );
    },
    async getOrCreateConversation(listingId, tenantId) {
      const existing = (await repo.listConversations(tenantId)).find((c) => c.listingId === listingId);
      if (existing) return existing;
      const l = await repo.getListing(listingId);
      if (!l) throw new NotFoundError();
      return camel(
        read(
          await db.from("conversations").insert({ listing_id: listingId, tenant_id: tenantId, landlord_id: l.ownerId }).select().single(),
        ),
      );
    },
    async listConversations() {
      return read(await db.from("conversations").select("*").order("last_message_at", { ascending: false })).map((row) => camel(row));
    },
    async getConversation(id) {
      if (!uuid(id)) return null;
      return (
        read(await db.from("conversations").select("*").eq("id", id)).map((row) =>
          camel<Awaited<ReturnType<Repository["getConversation"]>>>(row),
        )[0] ?? null
      );
    },
    async listMessages(id) {
      return read(await db.from("messages").select("*").eq("conversation_id", id).order("created_at", { ascending: false }).limit(100))
        .reverse()
        .map((row) => camel(row));
    },
    async addMessage(input) {
      return camel(read(await db.from("messages").insert(insert<"messages">(input)).select().single()));
    },
    async getTranslation(messageId, target) {
      const [row] = read(await db.from("message_translations").select("*").eq("message_id", messageId).eq("target_language", target));
      return row ? camel(row) : null;
    },
    async saveTranslation(t) {
      // Only the server can populate the cache, after loadThread has checked membership.
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
      const { createClient } = await import("@supabase/supabase-js");
      const cache = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error } = await cache.from("message_translations").upsert(insert<"message_translations">(t), { ignoreDuplicates: true });
      if (error) console.warn("Translation cache unavailable", error.code);
    },
    async listLeases() {
      return read(await db.from("leases").select("*").order("created_at", { ascending: false })).map((row) => camel(row));
    },
    async getLease(id, user) {
      return (await repo.listLeases(user)).find((l) => l.id === id) ?? null;
    },
    async listLeaseRequests() {
      return read(await db.from("lease_requests").select("*").order("created_at", { ascending: false })).map((row) =>
        camel<LeaseRequest>(row),
      );
    },
    async getLeaseRequest(id, user) {
      return (await repo.listLeaseRequests(user)).find((r) => r.id === id) ?? null;
    },
    async createLeaseRequest(input) {
      const [l, student] = await Promise.all([repo.getListing(input.listingId), repo.getStudentProfile(input.tenantId)]);
      if (!l || !student) throw new NotFoundError();
      const months = termMonths(input.termType, { ...input, programEnd: student.programEnd });
      const issues = checkTerm(l, input.termType, months);
      if (issues.length || !months) throw new ValidationError(issues[0] ?? "invalid");
      return camel(
        read(
          await db
            .rpc("request_home", { home: l.id, starts: input.moveIn, duration: months, term: input.termType, note: input.message ?? "" })
            .single(),
        ),
      );
    },
    async decideLeaseRequest(id, _actor, action, reason) {
      return camel(read(await db.rpc("decide_request", { request: id, decision: action, reason: reason ?? "other" }).single()));
    },
    async createTakeover(_tenant, input) {
      if (!uuid(input.leaseId)) throw new NotFoundError();
      return camel<Takeover>(
        read(
          await db
            .rpc("post_takeover", { rental: input.leaseId, starts: input.handover, details: input.note, photos: input.photoUrls })
            .single(),
        ),
      );
    },
    async cancelTakeover(_tenant, id) {
      if (!uuid(id)) throw new ValidationError("invalid_transition");
      read(await db.rpc("cancel_takeover", { takeover: id }));
    },
    async getLeaseTakeover(leaseId) {
      const [row] = read(
        await db
          .from("lease_takeovers")
          .select("*")
          .eq("lease_id", leaseId)
          .neq("status", "cancelled")
          .order("status", { ascending: false })
          .order("created_at", { ascending: false }),
      );
      return row ? camel<Takeover>(row) : null;
    },
    async listTakeovers() {
      const rows = read(await db.rpc("takeovers")) as unknown as (Omit<TakeoverHome, "listing"> & { home: Home })[];
      return rows.map(({ home, photoUrls, ...offer }) => ({
        ...offer,
        photoUrls: photoUrls.map((path) => media.getPublicUrl(path).data.publicUrl),
        listing: listing(home),
      }));
    },
    async claimTakeover(_tenant, id, message) {
      if (!uuid(id)) throw new NotFoundError();
      return camel(read(await db.rpc("claim_takeover", { takeover: id, details: message ?? "" }).single()));
    },
    async listPayments(id) {
      return read(await db.from("payments").select("*").eq("lease_id", id).order("period_month")).map((row) =>
        camel({ ...row, period_month: row.period_month.slice(0, 7) }),
      );
    },
    async getDeposit(id) {
      const [d] = read(await db.from("deposits").select("*").eq("lease_id", id));
      return d ? camel({ ...d, events: [] }) : null;
    },
    async getMoveOutReport() {
      return null;
    },
    async createMovingRequest(input) {
      return camel(read(await db.from("moving_requests").insert(insert<"moving_requests">(input)).select().single()));
    },
    async listMovingRequests() {
      return read(await db.from("moving_requests").select("*").order("created_at", { ascending: false })).map((row) =>
        camel<MovingRequest>(row),
      );
    },
    async cancelMovingRequest(user, id) {
      return camel(
        read(await db.from("moving_requests").update({ status: "cancelled" }).eq("id", id).eq("tenant_id", user).select().single()),
      );
    },
    async createLead(input) {
      read(await db.rpc("submit_lead", { lead: input }));
    },
    async getShortlist(token) {
      if (!uuid(token)) return null;
      const result = await db.rpc("shortlist", { token });
      if (!result.error && !result.data) return null;
      const { homes, ...shortlist } = read(result) as unknown as Omit<Shortlist, "listings"> & { homes: Home[] };
      return { ...shortlist, listings: homes.map(listing) };
    },
    // The database functions check the caller's role, so the admin id isn't sent.
    async getAdminSnapshot() {
      return read(await db.rpc("admin_snapshot")) as unknown as AdminSnapshot;
    },
    async setListingSuspended(_admin, id, suspended) {
      read(await db.rpc("admin_suspend_listing", { home: id, hide: suspended }));
    },
    async setLandlordVerified(_admin, id, verified) {
      read(await db.rpc("admin_verify_landlord", { account: id, verified }));
    },
    async listLeads() {
      return (read(await db.rpc("admin_leads")) as unknown as object[]).map((row) => camel<Lead>(row));
    },
    async updateLead(_admin, id, patch) {
      if (!uuid(id)) throw new ValidationError("invalid");
      const change =
        "to" in patch
          ? { from_status: patch.from, to_status: patch.to, reason: patch.lostReason }
          : "adminNotes" in patch
            ? { notes: patch.adminNotes }
            : { homes: patch.listingIds };
      read(await db.rpc("admin_update_lead", { lead: id, ...change }));
    },
    async deleteLead(_admin, id) {
      if (!uuid(id)) throw new ValidationError("invalid");
      read(await db.rpc("admin_delete_lead", { lead: id }));
    },
  };
  return repo;
}
