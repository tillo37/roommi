import type { AdminSnapshot } from "@/lib/domain/admin";
import type { Lead, LeadPatch, NewLead, Shortlist } from "@/lib/domain/lead";
import type { NewTakeover, Takeover, TakeoverHome } from "@/lib/domain/takeover";
import type { DeclineReason, LeaseRequestAction, TermType } from "@/lib/domain/lease-request";
import type {
  Conversation,
  Deposit,
  ForeignerFlag,
  Language,
  Lease,
  LeaseRequest,
  Listing,
  ListingStatus,
  Message,
  MessageTranslation,
  MoveOutReport,
  Profile,
  RentPayment,
  RoomType,
  MovingRequest,
  StudentProfile,
  StudentVerification,
  University,
  ViewingRequest,
} from "@/lib/domain/types";

/** Filters for browsing published listings. All money in KRW. */
export interface ListingFilter {
  maxDeposit?: number;
  maxMonthlyRent?: number;
  districts?: string[];
  roomTypes?: RoomType[];
  /** Listing must be available on or before this date (YYYY-MM-DD). */
  moveInBy?: string;
  flags?: ForeignerFlag[];
  excludeSemiBasement?: boolean;
  includeJeonse?: boolean;
  furnished?: boolean;
  /** Listing must allow a lease of this many months (6 = one semester, needs acceptsSemesterLease). */
  stayMonths?: number;
  /** Only listings whose landlord passed identity verification. */
  landlordVerified?: boolean;
  /** Hide listings that don't accept foreign students (on for every student-facing search). */
  foreignStudentsOnly?: boolean;
  query?: string;
  ownerId?: string;
  /** Defaults to ["published"]. Owners may request drafts of their own listings. */
  statuses?: ListingStatus[];
}

/** `commute_asc` is applied by the campus-search layer (needs a campus), the repository treats it as newest. */
export type ListingSort = "newest" | "rent_asc" | "deposit_asc" | "total_asc" | "size_desc" | "commute_asc";

export type NewListingInput = Omit<
  Listing,
  "id" | "ownerId" | "createdAt" | "photos" | "lat" | "lng" | "landlordVerified" | "suspended"
> & {
  lat?: number;
  lng?: number;
  photoUrls: string[];
};

export interface NewLeaseRequestInput {
  listingId: string;
  tenantId: string;
  termType: TermType;
  /** Required for `custom`; derived for the other term types. */
  customMonths?: number;
  moveIn: string;
  message?: string;
}

export interface NewViewingRequestInput {
  listingId: string;
  tenantId: string;
  mode: ViewingRequest["mode"];
  slots: string[];
  note?: string;
}

/**
 * The single seam between UI and storage. The mock implementation lives in `./mock`;
 * a Supabase implementation only needs to satisfy this interface (see README).
 * Authorization is enforced by RLS in Supabase; the mock enforces the same rules in code.
 */
export interface NewProfileInput {
  role: "tenant" | "landlord";
  displayName: string;
  preferredLanguage: Language;
  speaks: Language[];
}

export interface Repository {
  // Profiles
  getProfile(id: string): Promise<Profile | null>;
  listProfiles(): Promise<Profile[]>;
  createProfile(input: NewProfileInput): Promise<Profile>;
  updateProfile(id: string, patch: Partial<Pick<Profile, "preferredLanguage" | "displayName">>): Promise<Profile>;

  // Universities & students
  listUniversities(): Promise<University[]>;
  getUniversity(id: string): Promise<University | null>;
  getStudentProfile(userId: string): Promise<StudentProfile | null>;
  /** Admin / concierge use (metrics, roommate matching uses its own opt-in table). */
  listApplicants(): Promise<Array<Pick<StudentProfile, "userId" | "universityId" | "degreeLevel"> & { verified: boolean }>>;
  saveStudentProfile(profile: Omit<StudentProfile, "verification" | "updatedAt">): Promise<StudentProfile>;
  setVerification(userId: string, verification: StudentVerification): Promise<StudentProfile>;

  // Listings
  listListings(filter?: ListingFilter, sort?: ListingSort): Promise<Listing[]>;
  getListing(id: string): Promise<Listing | null>;
  getListingsByIds(ids: string[]): Promise<Listing[]>;
  createListing(ownerId: string, input: NewListingInput): Promise<Listing>;
  setListingStatus(ownerId: string, listingId: string, status: ListingStatus): Promise<Listing>;

  // Favorites
  listFavoriteIds(userId: string): Promise<string[]>;
  toggleFavorite(userId: string, listingId: string): Promise<boolean>;

  // Viewing requests
  createViewingRequest(input: NewViewingRequestInput): Promise<ViewingRequest>;
  listViewingRequests(userId: string): Promise<ViewingRequest[]>;
  respondToViewingRequest(landlordId: string, requestId: string, response: { accept: string } | { decline: true }): Promise<ViewingRequest>;

  // Chat
  getOrCreateConversation(listingId: string, tenantId: string): Promise<Conversation>;
  listConversations(userId: string): Promise<Conversation[]>;
  getConversation(id: string, userId: string): Promise<Conversation | null>;
  listMessages(conversationId: string, userId: string): Promise<Message[]>;
  addMessage(input: Omit<Message, "id" | "createdAt">): Promise<Message>;
  getTranslation(messageId: string, target: Language): Promise<MessageTranslation | null>;
  saveTranslation(t: MessageTranslation): Promise<void>;

  // Leases & payments (demo)
  listLeases(userId: string): Promise<Lease[]>;
  getLease(id: string, userId: string): Promise<Lease | null>;
  createLease(input: Omit<Lease, "id" | "createdAt" | "status">): Promise<Lease>;

  // Lease requests (student asks for a term → landlord accepts → lease)
  createLeaseRequest(input: NewLeaseRequestInput): Promise<LeaseRequest>;
  /** Requests where the user is the student or the landlord, newest first. */
  listLeaseRequests(userId: string): Promise<LeaseRequest[]>;
  getLeaseRequest(id: string, userId: string): Promise<LeaseRequest | null>;
  /** Applies the state machine; accepting creates the lease and declines other pending requests for the home. */
  decideLeaseRequest(id: string, actorId: string, action: LeaseRequestAction, reason?: DeclineReason): Promise<LeaseRequest>;

  // Lease takeovers. A claim is a lease request, so the landlord answers it with `decideLeaseRequest`.
  createTakeover(tenantId: string, input: NewTakeover): Promise<Takeover>;
  /** Also declines the claims that are still waiting. */
  cancelTakeover(tenantId: string, takeoverId: string): Promise<void>;
  /** The open or completed takeover of a lease, for the tenant and the landlord. */
  getLeaseTakeover(leaseId: string, userId: string): Promise<Takeover | null>;
  /** Open offers by earliest handover, plus closed ones this user asked for. */
  listTakeovers(userId: string): Promise<TakeoverHome[]>;
  claimTakeover(tenantId: string, takeoverId: string, message?: string): Promise<LeaseRequest>;

  listPayments(leaseId: string): Promise<RentPayment[]>;
  savePayment(p: RentPayment): Promise<void>;
  getDeposit(leaseId: string): Promise<Deposit | null>;
  saveDeposit(d: Deposit): Promise<void>;
  getMoveOutReport(leaseId: string): Promise<MoveOutReport | null>;
  saveMoveOutReport(r: MoveOutReport): Promise<void>;

  // Moving
  createMovingRequest(input: Omit<MovingRequest, "id" | "createdAt" | "status">): Promise<MovingRequest>;
  listMovingRequests(tenantId: string): Promise<MovingRequest[]>;
  cancelMovingRequest(tenantId: string, id: string): Promise<MovingRequest>;

  // Concierge. These two work without an account.
  createLead(input: NewLead): Promise<void>;
  getShortlist(token: string): Promise<Shortlist | null>;

  // Admin. Every method rejects a caller who isn't an admin.
  getAdminSnapshot(adminId: string): Promise<AdminSnapshot>;
  /** Hides a published listing, or publishes a hidden one again. */
  setListingSuspended(adminId: string, listingId: string, suspended: boolean): Promise<void>;
  setLandlordVerified(adminId: string, landlordId: string, verified: boolean): Promise<void>;
  /** Newest first. */
  listLeads(adminId: string): Promise<Lead[]>;
  updateLead(adminId: string, leadId: string, patch: LeadPatch): Promise<void>;
  deleteLead(adminId: string, leadId: string): Promise<void>;
}

export class NotAuthorizedError extends Error {
  constructor(message = "Not authorized") {
    super(message);
    this.name = "NotAuthorizedError";
  }
}

export class NotFoundError extends Error {
  constructor(message = "Not found") {
    super(message);
    this.name = "NotFoundError";
  }
}

/** A business-rule rejection with a machine-readable code (mapped to an i18n message in the UI). */
export class ValidationError extends Error {
  constructor(public readonly code: string) {
    super(code);
    this.name = "ValidationError";
  }
}
