import type { DeclineReason, LeaseRequestStatus, TermType } from "./lease-request";
/**
 * Domain types. These mirror the Supabase schema (snake_case in SQL, camelCase here);
 * the Supabase repository implementation maps between the two.
 */

/** Residential room types for 4+ month leases. 하숙 (hasuk) = room + meals in the landlord's home. */
export const ROOM_TYPES = ["one_room", "two_room", "officetel", "share_house", "hasuk"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const LANGUAGES = ["en", "ko", "vi", "zh", "uz", "mn", "ru", "ja"] as const;
export type Language = (typeof LANGUAGES)[number];

export const UI_LOCALES = ["en", "ko", "vi", "zh", "uz", "mn", "ru"] as const;
export type UiLocale = (typeof UI_LOCALES)[number];

/** "tenant" is shown as "Student" in the UI (a tenant with a StudentProfile). */
export type Role = "tenant" | "landlord" | "admin";

export const OPTIONS = [
  "aircon", "washer", "fridge", "bed", "desk", "wardrobe",
  "induction", "microwave", "wifi", "elevator", "parking", "balcony",
] as const;
export type ListingOption = (typeof OPTIONS)[number];

/** Extra landlord promises shown as badges (lease length / furnishing / languages are real fields). */
export const FOREIGNER_FLAGS = ["noGuarantorNeeded", "lowDepositAvailable", "goodForSharing"] as const;
export type ForeignerFlag = (typeof FOREIGNER_FLAGS)[number];

export const MAINTENANCE_INCLUDES = ["water", "internet", "gas", "electricity", "cleaning", "tv", "meals"] as const;
export type MaintenanceInclude = (typeof MAINTENANCE_INCLUDES)[number];

export const DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
export type Direction = (typeof DIRECTIONS)[number];
export type Level3 = "low" | "medium" | "high";
export const HEATING_TYPES = ["floor_gas", "floor_electric", "central", "aircon_heater"] as const;
export type HeatingType = (typeof HEATING_TYPES)[number];
export type InternetType = "included_fiber" | "included_basic" | "tenant_contracts";
export type MoldLevel = "none" | "minor" | "visible";

export interface Profile {
  id: string;
  role: Role;
  displayName: string;
  preferredLanguage: Language;
  avatarColor: string;
  /** Spoken languages, shown on listings so tenants know who they'll talk to. */
  speaks: Language[];
  phoneVerified: boolean;
  /** Landlord identity checked (demo: seeded; real: ID + ownership match). Shown as "Verified landlord". */
  identityVerified: boolean;
  createdAt: string;
}

// ── Universities & students ─────────────────────────────────────────

export interface University {
  id: string;
  nameEn: string;
  nameKo: string;
  city: string;
  /** Campus cluster used for expansion (incheon, sinchon, anam, busan …). Data, not code. */
  cluster: string;
  lat: number;
  lng: number;
  isPartner: boolean;
  /** Student e-mail domains used for the university e-mail check. */
  emailDomains: string[];
  /** Extra names for search / the assistant ("인하대", "IGC" …). */
  aliases: string[];
}

export const DEGREE_LEVELS = ["bachelor", "master", "phd", "exchange", "language"] as const;
export type DegreeLevel = (typeof DEGREE_LEVELS)[number];

/** Informational only — we never decide anything based on visa type. */
export const VISA_TYPES = ["D-2", "D-4", "other"] as const;
export type VisaType = (typeof VISA_TYPES)[number];

/** ISO 3166-1 alpha-2. Names are rendered with Intl.DisplayNames in the user's locale. */
export const NATIONALITIES = ["VN", "CN", "UZ", "MN", "NP", "ID", "KZ", "RU", "JP", "IN", "BD", "PK", "MY", "US", "FR", "DE"] as const;

export type VerificationStatus = "none" | "pending" | "verified" | "rejected";
export type VerificationMethod = "document" | "university_email";

export interface StudentVerification {
  status: VerificationStatus;
  method: VerificationMethod | null;
  /** Private storage path (bucket `student-documents`); demo keeps only the file name. */
  documentName?: string;
  email?: string;
  submittedAt?: string;
  reviewedAt?: string;
}

export interface StudentProfile {
  userId: string;
  universityId: string;
  degreeLevel: DegreeLevel;
  programStart: string; // YYYY-MM-DD
  programEnd: string; // YYYY-MM-DD
  visaType: VisaType;
  nationality: string;
  budgetDeposit: number; // KRW
  budgetMonthly: number; // KRW
  arrivalDate: string | null;
  stillAbroad: boolean;
  /** User-entered, used for reminders only. */
  visaExpiry: string | null;
  verification: StudentVerification;
  updatedAt: string;
}

export interface ViewingChecklist {
  sunlightDirection: Direction;
  waterPressure: Level3;
  moldHumidity: MoldLevel;
  noiseLevel: Level3;
  nearestStation: string;
  walkMinutesToStation: number;
  nearestBusStopMinutes: number;
  heatingType: HeatingType;
  internet: InternetType;
  security: { doorLock: boolean; cctv: boolean; intercom: boolean; securityGuard: boolean };
  notes?: string;
}

export interface ListingPhoto {
  id: string;
  url: string;
  caption?: string;
  position: number;
  /** Credit for stock photos (Unsplash), shown in the gallery. */
  credit?: { name: string | null; sourceUrl: string };
}

export type ListingStatus = "draft" | "published" | "archived";

export interface Listing {
  id: string;
  ownerId: string;
  status: ListingStatus;
  /** Hidden by an admin. The owner can't publish it again until an admin restores it. */
  suspended: boolean;
  title: string;
  description: string;
  roomType: RoomType;
  /** Korean road address, e.g. "인천광역시 미추홀구 인하로 100". */
  addressKo: string;
  /** Romanised neighbourhood for foreigners, e.g. "Yonghyeon-dong, Michuhol-gu". */
  areaLabel: string;
  /** Area key used by filters (see AREAS in ./areas). */
  district: string;
  lat: number;
  lng: number;
  /** All money in KRW (integers). */
  deposit: number;
  monthlyRent: number;
  maintenanceFee: number;
  maintenanceIncludes: MaintenanceInclude[];
  sizeM2: number;
  floor: number;
  totalFloors: number;
  isSemiBasement: boolean;
  availableFrom: string; // ISO date (YYYY-MM-DD)
  /** ≥ 4: Roommi only lists residential leases (no lodging). */
  minLeaseMonths: number;
  /** null = no maximum. */
  maxLeaseMonths: number | null;
  acceptsForeignStudents: boolean;
  /** Accepts a one-semester (≈6 month) lease. */
  acceptsSemesterLease: boolean;
  furnished: boolean;
  depositNegotiable: boolean;
  landlordLanguages: Language[];
  /** Denormalised from the owner's identity verification (a view/join in Supabase). */
  landlordVerified: boolean;
  photos: ListingPhoto[];
  videoUrl?: string;
  options: ListingOption[];
  petsAllowed: boolean;
  smokingAllowed: boolean;
  flags: ForeignerFlag[];
  checklist: ViewingChecklist | null;
  createdAt: string;
}

export type ViewingMode = "in_person" | "video";
export type ViewingRequestStatus = "pending" | "accepted" | "declined" | "cancelled";

export interface ViewingRequest {
  id: string;
  listingId: string;
  tenantId: string;
  landlordId: string;
  mode: ViewingMode;
  slots: string[]; // ISO datetimes proposed by the tenant
  acceptedSlot: string | null;
  status: ViewingRequestStatus;
  note?: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  tenantId: string;
  landlordId: string;
  createdAt: string;
  lastMessageAt: string;
}

export const QUICK_REPLY_TEMPLATES = ["repair_request", "rent_date", "move_out_notice", "viewing_confirm"] as const;
export type QuickReplyTemplateId = (typeof QUICK_REPLY_TEMPLATES)[number];

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  originalText: string;
  originalLanguage: Language;
  /** Set when sent from a quick-reply template so translations can use curated text. */
  templateId?: QuickReplyTemplateId;
  createdAt: string;
}

export type TranslationProvider = "claude" | "template" | "demo";

export interface MessageTranslation {
  messageId: string;
  targetLanguage: Language;
  translatedText: string;
  provider: TranslationProvider;
  createdAt: string;
}

export type LeaseStatus = "pending_signature" | "active" | "ended";

export interface Lease {
  id: string;
  listingId: string;
  tenantId: string;
  landlordId: string;
  startDate: string;
  endDate: string;
  deposit: number;
  monthlyRent: number;
  maintenanceFee: number;
  rentDueDay: number; // 1..28
  status: LeaseStatus;
  /** Academic-calendar term the student asked for (null for leases made outside a request). */
  termType: TermType | null;
  /** The student's program end when the lease was agreed, so both sides see lease end vs. program end. */
  programEndDate: string | null;
  createdAt: string;
}

export interface LeaseRequest {
  id: string;
  listingId: string;
  tenantId: string;
  landlordId: string;
  termType: TermType;
  months: number;
  moveIn: string;
  endDate: string;
  /** Snapshot of the student's program end at request time. */
  programEndDate: string | null;
  message?: string;
  status: LeaseRequestStatus;
  leaseId: string | null;
  /** Set when the student asks to take over someone's lease instead of starting a new one. */
  takeoverId: string | null;
  /** `takeover_cancelled`: the current tenant stopped looking. Landlords can't pick it. */
  declineReason?: DeclineReason | "takeover_cancelled";
  createdAt: string;
  decidedAt?: string;
}

export type PaymentStatus = "scheduled" | "due" | "overdue" | "paid";

export interface RentPayment {
  id: string;
  leaseId: string;
  periodMonth: string; // YYYY-MM
  dueDate: string; // YYYY-MM-DD
  amount: number;
  paidAt: string | null;
  receiptNo: string | null;
  providerRef: string | null;
}

export const DEPOSIT_STATUSES = [
  "pending",
  "held",
  "released_to_landlord",
  "refund_requested",
  "refunded",
  "disputed",
] as const;
export type DepositStatus = (typeof DEPOSIT_STATUSES)[number];

export interface DepositEvent {
  id: string;
  at: string;
  actorId: string;
  from: DepositStatus;
  to: DepositStatus;
  note?: string;
  evidenceUrls?: string[];
}

export interface Deposit {
  id: string;
  leaseId: string;
  amount: number;
  status: DepositStatus;
  refundAmount: number | null;
  events: DepositEvent[];
}

export const MOVE_OUT_ITEM_KEYS = ["walls", "floor", "kitchen", "bathroom", "appliances", "keys", "cleaning"] as const;
export type MoveOutItemKey = (typeof MOVE_OUT_ITEM_KEYS)[number];

export interface MoveOutItem {
  key: MoveOutItemKey;
  ok: boolean;
  note?: string;
}

export interface MoveOutReport {
  leaseId: string;
  items: MoveOutItem[];
  photoUrls: string[];
  tenantConfirmedAt: string | null;
  landlordConfirmedAt: string | null;
  proposedDeduction: number;
  updatedAt: string;
}

/** A tenant's request for moving quotes (demo: stored, not yet forwarded to movers). */
export interface MovingRequest {
  id: string;
  tenantId: string;
  leaseId: string | null;
  fromAddress: string;
  toAddress: string;
  moveDate: string; // YYYY-MM-DD
  homeSize: "goshiwon" | "one_room" | "two_room";
  service: "van_only" | "van_helper" | "semi_packing" | "full_packing" | "storage";
  distance: "same_city" | "nearby_city" | "long_distance";
  floorsWithoutElevator: number;
  storageDays: number | null;
  contactLanguage: Language;
  note?: string;
  estimateMin: number;
  estimateMax: number;
  status: "submitted" | "cancelled";
  createdAt: string;
}
