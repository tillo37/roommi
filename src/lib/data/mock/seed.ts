import { leaseEndDate } from "@/lib/domain/lease-request";
import { CITY_PHOTOS, ENTRANCE_PHOTOS, KITCHEN_PHOTOS, ROOM_PHOTOS, unsplashPage, type StockPhoto } from "./stock-photos";
import { sizedPhoto } from "@/lib/photo-url";
import type { ContactMethod, Lead, LeadStatus, LostReason } from "@/lib/domain/lead";
import type {
  Conversation,
  LeaseRequest,
  Direction,
  ForeignerFlag,
  HeatingType,
  Language,
  Listing,
  ListingOption,
  MaintenanceInclude,
  Message,
  MessageTranslation,
  Profile,
  RoomType,
  StudentProfile,
  ViewingChecklist,
  ViewingRequest,
} from "@/lib/domain/types";
import { AREAS } from "@/lib/domain/areas";

/**
 * Demo data for the Incheon pilot (Inha, INU Songdo, Incheon Global Campus) plus a few Sinchon
 * listings to show a second campus cluster. Prices are in 만원 in the table, converted to KRW.
 */

export const DEMO_TENANT_ID = "t-aziz";
export const DEMO_LANDLORD_ID = "ll-kim";
export const DEMO_ADMIN_ID = "admin-soyeon";

const created = "2026-10-01T09:00:00.000Z";

type P = [id: string, name: string, lang: Language, color: string, speaks: Language[]];
const student = ([id, displayName, preferredLanguage, avatarColor, speaks]: P): Profile => ({
  id, role: "tenant", displayName, preferredLanguage, avatarColor, speaks, phoneVerified: true, identityVerified: false, createdAt: created,
});

export const seedProfiles: Profile[] = [
  ...([
    ["t-aziz", "Aziz Karimov", "en", "#2563eb", ["uz", "ru", "en"]],
    ["t-mai", "Nguyen Thi Mai", "vi", "#db2777", ["vi", "en"]],
    ["t-elena", "Elena Sokolova", "ru", "#7c3aed", ["ru", "en"]],
    ["t-wei", "Li Wei", "zh", "#ea580c", ["zh", "en"]],
    ["t-bat", "Batbayar Gantulga", "mn", "#0891b2", ["mn", "ru"]],
    ["t-oyun", "Oyunchimeg Bold", "mn", "#9333ea", ["mn", "en"]],
    ["t-dilnoza", "Dilnoza Rakhimova", "uz", "#16a34a", ["uz", "ru"]],
    ["t-jasur", "Jasur Toshmatov", "uz", "#ca8a04", ["uz", "ru", "en"]],
    ["t-duc", "Tran Minh Duc", "vi", "#dc2626", ["vi", "en"]],
    ["t-hoa", "Pham Thu Hoa", "vi", "#e11d48", ["vi"]],
    ["t-zhang", "Zhang Yutong", "zh", "#d97706", ["zh", "en"]],
    ["t-chen", "Chen Jiahui", "zh", "#4f46e5", ["zh", "en", "ko"]],
    ["t-siti", "Siti Rahma", "en", "#059669", ["en"]],
    ["t-bikash", "Bikash Thapa", "en", "#2563eb", ["en"]],
    ["t-aigerim", "Aigerim Nurlanovna", "ru", "#c026d3", ["ru", "en"]],
    ["t-tuan", "Le Anh Tuan", "vi", "#0d9488", ["vi", "en"]],
    ["t-sarnai", "Sarnai Erdene", "mn", "#be185d", ["mn"]],
    ["t-farrukh", "Farrukh Aliev", "uz", "#65a30d", ["uz", "ru", "en"]],
    ["t-yuki", "Sato Yuki", "ja", "#f97316", ["ja", "en"]],
    ["t-emma", "Emma Laurent", "en", "#6366f1", ["en"]],
  ] satisfies P[]).map(student),
  { id: "ll-kim", role: "landlord", displayName: "김민수", preferredLanguage: "ko", avatarColor: "#0f766e", speaks: ["ko"], phoneVerified: true, identityVerified: true, createdAt: created },
  { id: "ll-park", role: "landlord", displayName: "박지영", preferredLanguage: "ko", avatarColor: "#0369a1", speaks: ["ko", "ja"], phoneVerified: true, identityVerified: true, createdAt: created },
  { id: "ll-lee", role: "landlord", displayName: "이준호 (Jun)", preferredLanguage: "ko", avatarColor: "#4d7c0f", speaks: ["ko", "en"], phoneVerified: true, identityVerified: true, createdAt: created },
  { id: "ll-choi", role: "landlord", displayName: "최은경", preferredLanguage: "ko", avatarColor: "#b45309", speaks: ["ko", "en", "zh"], phoneVerified: true, identityVerified: true, createdAt: created },
  { id: "ll-jung", role: "landlord", displayName: "정하늘", preferredLanguage: "ko", avatarColor: "#be123c", speaks: ["ko"], phoneVerified: true, identityVerified: false, createdAt: created },
  { id: "ll-han", role: "landlord", displayName: "한정숙", preferredLanguage: "ko", avatarColor: "#a16207", speaks: ["ko"], phoneVerified: true, identityVerified: false, createdAt: created },
  { id: DEMO_ADMIN_ID, role: "admin", displayName: "정소연 (Roommi concierge)", preferredLanguage: "ko", avatarColor: "#111827", speaks: ["ko", "en"], phoneVerified: true, identityVerified: true, createdAt: created },
];

function daysBefore(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

type S = [userId: string, uni: string, degree: StudentProfile["degreeLevel"], start: string, end: string, nat: string, dep: number, rent: number, verified: StudentProfile["verification"]["status"], abroad?: boolean];
export const seedStudentProfiles: StudentProfile[] = ([
  ["t-aziz", "inha", "master", "2026-09-01", "2028-08-31", "UZ", 1000, 60, "verified"],
  ["t-mai", "inha", "bachelor", "2025-03-01", "2029-02-28", "VN", 500, 50, "verified"],
  ["t-elena", "inu", "exchange", "2026-03-01", "2027-02-28", "RU", 500, 50, "verified"],
  ["t-wei", "inu", "phd", "2026-09-01", "2030-08-31", "CN", 1000, 60, "pending"],
  ["t-bat", "inha", "bachelor", "2027-03-01", "2031-02-28", "MN", 300, 45, "none", true],
  ["t-oyun", "suny-korea", "master", "2027-03-01", "2029-02-28", "MN", 500, 60, "pending", true],
  ["t-dilnoza", "inha", "language", "2027-03-01", "2028-02-29", "UZ", 300, 40, "none", true],
  ["t-jasur", "inu", "bachelor", "2026-03-01", "2030-02-28", "UZ", 500, 45, "verified"],
  ["t-duc", "inha", "master", "2027-03-01", "2029-02-28", "VN", 500, 55, "verified", true],
  ["t-hoa", "yonsei-intl", "language", "2027-03-01", "2027-08-31", "VN", 300, 50, "none", true],
  ["t-zhang", "inha", "master", "2026-09-01", "2028-08-31", "CN", 1000, 70, "verified"],
  ["t-chen", "gmu-korea", "bachelor", "2027-03-01", "2031-02-28", "CN", 1000, 80, "pending", true],
  ["t-siti", "inu", "master", "2027-03-01", "2029-02-28", "ID", 500, 50, "none", true],
  ["t-bikash", "inha", "phd", "2025-09-01", "2029-08-31", "NP", 300, 45, "verified"],
  ["t-aigerim", "utah-asia", "bachelor", "2026-09-01", "2030-08-31", "KZ", 1000, 70, "verified"],
  ["t-tuan", "inu", "exchange", "2027-03-01", "2027-08-31", "VN", 300, 50, "none", true],
  ["t-sarnai", "inha", "language", "2026-09-01", "2027-08-31", "MN", 200, 40, "verified"],
  ["t-farrukh", "ghent-korea", "bachelor", "2026-09-01", "2030-08-31", "UZ", 500, 55, "verified"],
  ["t-yuki", "inha", "exchange", "2027-03-01", "2027-12-31", "JP", 300, 50, "none", true],
  ["t-emma", "yonsei-intl", "exchange", "2027-03-01", "2027-08-31", "FR", 500, 70, "pending", true],
] satisfies S[]).map(([userId, universityId, degreeLevel, programStart, programEnd, nationality, dep, rent, status, abroad]) => ({
  userId, universityId, degreeLevel, programStart, programEnd, nationality,
  visaType: degreeLevel === "language" ? "D-4" : "D-2",
  budgetDeposit: dep * 10_000, budgetMonthly: rent * 10_000,
  arrivalDate: abroad ? daysBefore(programStart, 10) : null,
  stillAbroad: abroad ?? false,
  visaExpiry: null,
  verification: status === "none"
    ? { status, method: null }
    : { status, method: status === "verified" ? "university_email" : "document", ...(status === "pending" ? { documentName: "admission-letter.pdf" } : { email: `${userId.slice(2)}@student.example` }), submittedAt: created, ...(status === "verified" ? { reviewedAt: created } : {}) },
  updatedAt: created,
}));

export const DISTRICTS = AREAS;
export type DistrictKey = keyof typeof DISTRICTS;

interface Row {
  id: string;
  d: DistrictKey;
  type: RoomType;
  title: string;
  addr: string;
  area: string;
  dLat: number;
  dLng: number;
  dep: number; // 만원
  rent: number; // 만원
  fee: number; // 만원
  incl: MaintenanceInclude[];
  m2: number;
  floor: number;
  floors: number;
  avail: string;
  minLease: number;
  maxLease: number | null;
  semester: boolean;
  furnished: boolean;
  depNeg?: boolean;
  foreign?: boolean;
  opts: ListingOption[];
  flags: ForeignerFlag[];
  pets?: boolean;
  owner: string;
  sun: Direction;
  noise: "low" | "medium" | "high";
  station: string;
  walk: number;
  heat?: HeatingType;
  desc: string;
}

const BASIC: ListingOption[] = ["aircon", "washer", "fridge", "induction", "wifi"];
const FULL: ListingOption[] = ["aircon", "washer", "fridge", "bed", "desk", "wardrobe", "induction", "microwave", "wifi"];
const INHA_STN = "Inha Univ. Stn (Suin-Bundang Line)";

const rows: Row[] = [
  // ── Michuhol-gu, around Inha University ───────────────────────────
  { id: "l-inha-01", d: "inha", type: "one_room", title: "Bright one-room 5 min from Inha main gate", addr: "인천광역시 미추홀구 인하로 67번길 12", area: "Yonghyeon-dong, Michuhol-gu", dLat: 0.0012, dLng: -0.0021, dep: 300, rent: 40, fee: 5, incl: ["water", "internet"], m2: 19.8, floor: 3, floors: 5, avail: "2027-02-15", minLease: 6, maxLease: 24, semester: true, furnished: true, depNeg: true, opts: FULL, flags: ["lowDepositAvailable"], owner: "ll-kim", sun: "S", noise: "medium", station: INHA_STN, walk: 7, desc: "South-facing room on the 3rd floor, fully furnished. Many international students live in this building. Landlord lives on the 5th floor and responds quickly." },
  { id: "l-inha-02", d: "inha", type: "one_room", title: "Quiet studio with loft, newly renovated", addr: "인천광역시 미추홀구 경인남길 102", area: "Yonghyeon-dong, Michuhol-gu", dLat: -0.0018, dLng: 0.0015, dep: 500, rent: 45, fee: 7, incl: ["water", "internet", "cleaning"], m2: 23.1, floor: 4, floors: 6, avail: "2027-02-25", minLease: 12, maxLease: null, semester: false, furnished: true, opts: [...FULL, "elevator"], flags: ["noGuarantorNeeded"], owner: "ll-kim", sun: "SE", noise: "low", station: INHA_STN, walk: 9, desc: "Renovated in 2025: new floors, wallpaper and bathroom. Loft space for storage. Elevator building. One-year lease minimum." },
  { id: "l-inha-03", d: "inha", type: "one_room", title: "Budget semi-basement room near Inha back gate", addr: "인천광역시 미추홀구 인항로 41", area: "Hakik-dong, Michuhol-gu", dLat: 0.0031, dLng: 0.0028, dep: 200, rent: 30, fee: 3, incl: ["water"], m2: 16.5, floor: -1, floors: 4, avail: "2027-01-10", minLease: 6, maxLease: 12, semester: true, furnished: true, depNeg: true, opts: BASIC, flags: ["lowDepositAvailable"], owner: "ll-kim", sun: "N", noise: "medium", station: INHA_STN, walk: 12, desc: "Cheapest option near campus. Dehumidifier provided. Semester leases welcome." },
  { id: "l-inha-04", d: "inha", type: "two_room", title: "Two-room for two students sharing, sunny balcony", addr: "인천광역시 미추홀구 소성로 185", area: "Yonghyeon-dong, Michuhol-gu", dLat: -0.0035, dLng: -0.0012, dep: 1000, rent: 60, fee: 8, incl: ["water", "internet"], m2: 39.6, floor: 2, floors: 4, avail: "2027-03-01", minLease: 12, maxLease: 24, semester: false, furnished: false, opts: [...BASIC, "balcony", "wardrobe"], flags: ["noGuarantorNeeded", "goodForSharing"], owner: "ll-kim", sun: "S", noise: "low", station: INHA_STN, walk: 11, desc: "Separate bedroom and living room, big south balcony for drying laundry. Two equal rooms — good for two students sharing." },
  { id: "l-inha-05", d: "inha", type: "hasuk", title: "하숙 with breakfast & dinner, 3 min to Inha", addr: "인천광역시 미추홀구 인하로 105번길 8", area: "Yonghyeon-dong, Michuhol-gu", dLat: 0.0006, dLng: 0.0009, dep: 50, rent: 58, fee: 0, incl: ["water", "internet", "electricity", "gas", "meals"], m2: 11.6, floor: 2, floors: 3, avail: "2027-02-20", minLease: 4, maxLease: null, semester: true, furnished: true, opts: ["aircon", "bed", "desk", "wardrobe", "wifi", "washer"], flags: ["lowDepositAvailable", "noGuarantorNeeded"], owner: "ll-han", sun: "E", noise: "low", station: INHA_STN, walk: 5, desc: "Traditional 하숙: private room, Korean breakfast and dinner on weekdays, laundry included. The owner has hosted Inha students for 15 years." },
  { id: "l-inha-06", d: "juan", type: "officetel", title: "Officetel near Juan station, gym in building", addr: "인천광역시 미추홀구 주안로 95", area: "Juan-dong, Michuhol-gu", dLat: 0.0, dLng: 0.0, dep: 1000, rent: 55, fee: 13, incl: ["water", "internet", "cleaning"], m2: 26.4, floor: 9, floors: 15, avail: "2027-01-05", minLease: 12, maxLease: 24, semester: false, furnished: true, opts: [...FULL, "elevator", "parking"], flags: [], owner: "ll-kim", sun: "W", noise: "high", station: "Juan Stn (Line 1)", walk: 3, desc: "Above Juan station — 2 stops to Inha Univ. on Line 1/Suin-Bundang. 24h security, gym and parcel lockers." },
  { id: "l-inha-07", d: "inha", type: "share_house", title: "International share house by Inha station, private room", addr: "인천광역시 미추홀구 인하로 21", area: "Yonghyeon-dong, Michuhol-gu", dLat: -0.0042, dLng: 0.0035, dep: 100, rent: 38, fee: 4, incl: ["water", "internet", "electricity", "gas", "cleaning"], m2: 12.2, floor: 3, floors: 4, avail: "2027-02-10", minLease: 6, maxLease: null, semester: true, furnished: true, opts: ["aircon", "bed", "desk", "wardrobe", "washer", "wifi"], flags: ["lowDepositAvailable", "noGuarantorNeeded"], owner: "ll-lee", sun: "SE", noise: "medium", station: INHA_STN, walk: 2, desc: "Five private rooms, two bathrooms, big shared kitchen. Housemates from Vietnam, Uzbekistan and Korea. All bills included." },
  { id: "l-inha-08", d: "inha", type: "officetel", title: "Furnished officetel at Inha Univ. station", addr: "인천광역시 미추홀구 인하로 37", area: "Yonghyeon-dong, Michuhol-gu", dLat: -0.0038, dLng: 0.0026, dep: 500, rent: 52, fee: 10, incl: ["water", "internet"], m2: 22.5, floor: 7, floors: 12, avail: "2027-02-28", minLease: 12, maxLease: 24, semester: false, furnished: true, opts: [...FULL, "elevator"], flags: ["noGuarantorNeeded"], owner: "ll-lee", sun: "S", noise: "medium", station: INHA_STN, walk: 1, desc: "Right at the station exit. Landlord Jun speaks English and can explain the contract line by line." },
  { id: "l-inha-09", d: "inha", type: "one_room", title: "Older one-room in Hakik-dong, 1-year lease", addr: "인천광역시 미추홀구 학익소로 30", area: "Hakik-dong, Michuhol-gu", dLat: 0.0055, dLng: 0.004, dep: 500, rent: 35, fee: 5, incl: ["water"], m2: 18.2, floor: 2, floors: 3, avail: "2027-02-01", minLease: 12, maxLease: 24, semester: false, furnished: false, foreign: false, opts: BASIC, flags: [], owner: "ll-jung", sun: "SW", noise: "low", station: INHA_STN, walk: 15, desc: "Owner currently rents to Korean tenants only." },
  { id: "l-inha-10", d: "inha", type: "hasuk", title: "Family homestay (하숙) — Korean dinners, quiet house", addr: "인천광역시 미추홀구 용현동 625-3", area: "Yonghyeon-dong, Michuhol-gu", dLat: -0.0062, dLng: -0.0031, dep: 60, rent: 60, fee: 0, incl: ["water", "internet", "electricity", "gas", "meals", "cleaning"], m2: 13.2, floor: 1, floors: 2, avail: "2027-03-01", minLease: 6, maxLease: null, semester: true, furnished: true, opts: ["aircon", "bed", "desk", "wardrobe", "wifi"], flags: ["noGuarantorNeeded"], owner: "ll-han", sun: "S", noise: "low", station: INHA_STN, walk: 10, desc: "Live with a Korean family, dinner every day, good for language-program students who want to practise Korean." },

  // ── Songdo: INU + Incheon Global Campus ───────────────────────────
  { id: "l-songdo-01", d: "songdo", type: "officetel", title: "Songdo officetel with park view, 10 min to IGC", addr: "인천광역시 연수구 송도과학로 32", area: "Songdo-dong, Yeonsu-gu", dLat: -0.004, dLng: 0.006, dep: 1000, rent: 75, fee: 15, incl: ["water", "internet"], m2: 29.7, floor: 14, floors: 30, avail: "2027-02-01", minLease: 12, maxLease: 24, semester: false, furnished: true, opts: [...FULL, "elevator", "parking"], flags: ["noGuarantorNeeded"], owner: "ll-jung", sun: "S", noise: "low", station: "Campus Town Stn (Incheon Line 1)", walk: 6, desc: "High floor, Central Park view. Close to Incheon Global Campus, Yonsei International Campus and Costco." },
  { id: "l-songdo-02", d: "songdo", type: "officetel", title: "Modern studio by Central Park station", addr: "인천광역시 연수구 컨벤시아대로 165", area: "Songdo-dong, Yeonsu-gu", dLat: 0.008, dLng: -0.004, dep: 1000, rent: 85, fee: 18, incl: ["water", "internet", "cleaning"], m2: 33, floor: 21, floors: 40, avail: "2027-01-10", minLease: 12, maxLease: null, semester: false, furnished: true, opts: [...FULL, "elevator", "parking"], flags: ["noGuarantorNeeded"], owner: "ll-jung", sun: "SE", noise: "medium", station: "Central Park Stn (Incheon Line 1)", walk: 2, desc: "Brand-new building (2024). Smart door lock, built-in appliances, rooftop lounge." },
  { id: "l-songdo-03", d: "songdo", type: "share_house", title: "International share house, private room", addr: "인천광역시 연수구 해돋이로 84", area: "Songdo-dong, Yeonsu-gu", dLat: 0.002, dLng: 0.011, dep: 100, rent: 48, fee: 5, incl: ["water", "internet", "electricity", "gas", "cleaning"], m2: 13.2, floor: 7, floors: 20, avail: "2026-12-28", minLease: 4, maxLease: null, semester: true, furnished: true, opts: ["aircon", "bed", "desk", "wardrobe", "wifi", "washer", "elevator"], flags: ["lowDepositAvailable", "noGuarantorNeeded"], owner: "ll-jung", sun: "S", noise: "low", station: "Technopark Stn (Incheon Line 1)", walk: 8, desc: "4 private rooms, shared kitchen and living room. Housemates from Germany, Vietnam and Korea. All bills included." },
  { id: "l-songdo-04", d: "songdo", type: "two_room", title: "Jeonse two-room in Songdo apartment complex", addr: "인천광역시 연수구 송도국제대로 261", area: "Songdo-dong, Yeonsu-gu", dLat: -0.009, dLng: -0.007, dep: 15000, rent: 0, fee: 20, incl: ["water"], m2: 59.4, floor: 11, floors: 25, avail: "2027-03-15", minLease: 24, maxLease: 24, semester: false, furnished: false, opts: ["aircon", "induction", "elevator", "parking", "balcony"], flags: ["goodForSharing"], owner: "ll-jung", sun: "S", noise: "low", station: "Incheon Nat'l Univ. Stn (Incheon Line 1)", walk: 10, desc: "Jeonse contract (no monthly rent). Two bedrooms in a large apartment complex — check deposit insurance (HUG) before signing." },
  { id: "l-songdo-05", d: "songdo", type: "officetel", title: "Furnished officetel next to Incheon Nat'l Univ", addr: "인천광역시 연수구 아카데미로 51", area: "Songdo-dong, Yeonsu-gu", dLat: -0.008, dLng: -0.022, dep: 500, rent: 65, fee: 12, incl: ["water", "internet"], m2: 26.4, floor: 6, floors: 18, avail: "2027-02-20", minLease: 6, maxLease: 24, semester: true, furnished: true, opts: [...FULL, "elevator"], flags: ["noGuarantorNeeded"], owner: "ll-kim", sun: "E", noise: "low", station: "Incheon Nat'l Univ. Stn (Incheon Line 1)", walk: 4, desc: "Walk to INU. Six-month lease possible for exchange students." },
  { id: "l-songdo-06", d: "songdo", type: "one_room", title: "Studio 8 min walk to INU, semester lease OK", addr: "인천광역시 연수구 아카데미로 119", area: "Songdo-dong, Yeonsu-gu", dLat: -0.0115, dLng: -0.0205, dep: 300, rent: 50, fee: 8, incl: ["water", "internet"], m2: 20.5, floor: 4, floors: 10, avail: "2027-02-15", minLease: 6, maxLease: 12, semester: true, furnished: true, depNeg: true, opts: [...FULL, "elevator"], flags: ["lowDepositAvailable"], owner: "ll-choi", sun: "S", noise: "low", station: "Incheon Nat'l Univ. Stn (Incheon Line 1)", walk: 6, desc: "Landlord speaks English and Chinese. Many INU exchange students have stayed here." },
  { id: "l-songdo-07", d: "songdo", type: "two_room", title: "Two-bedroom officetel for 2 students, Campus Town", addr: "인천광역시 연수구 송도문화로 28", area: "Songdo-dong, Yeonsu-gu", dLat: -0.0045, dLng: 0.0085, dep: 1000, rent: 90, fee: 15, incl: ["water", "internet"], m2: 42.2, floor: 12, floors: 24, avail: "2027-02-25", minLease: 12, maxLease: 24, semester: false, furnished: true, opts: [...FULL, "elevator", "parking"], flags: ["goodForSharing", "noGuarantorNeeded"], owner: "ll-choi", sun: "SE", noise: "low", station: "Campus Town Stn (Incheon Line 1)", walk: 4, desc: "Two bedrooms with their own desks; 45만 each when shared. Walk to SUNY Korea, GMU, Ghent and Utah." },
  { id: "l-songdo-08", d: "songdo", type: "officetel", title: "Exchange-semester officetel next to IGC", addr: "인천광역시 연수구 송도문화로 119", area: "Songdo-dong, Yeonsu-gu", dLat: -0.0062, dLng: 0.0105, dep: 300, rent: 70, fee: 12, incl: ["water", "internet", "cleaning"], m2: 23.1, floor: 9, floors: 20, avail: "2027-02-20", minLease: 5, maxLease: 12, semester: true, furnished: true, depNeg: true, opts: [...FULL, "elevator"], flags: ["lowDepositAvailable", "noGuarantorNeeded"], owner: "ll-choi", sun: "S", noise: "low", station: "Campus Town Stn (Incheon Line 1)", walk: 5, desc: "Set up for one-semester stays: bedding, kitchenware and Wi-Fi ready on day one." },
  { id: "l-songdo-09", d: "songdo", type: "share_house", title: "Women-only share house, 7 min to IGC", addr: "인천광역시 연수구 인천타워대로 99", area: "Songdo-dong, Yeonsu-gu", dLat: -0.0021, dLng: 0.0072, dep: 100, rent: 52, fee: 6, incl: ["water", "internet", "electricity", "gas", "cleaning"], m2: 12.6, floor: 5, floors: 15, avail: "2027-02-15", minLease: 4, maxLease: null, semester: true, furnished: true, opts: ["aircon", "bed", "desk", "wardrobe", "washer", "wifi", "elevator"], flags: ["lowDepositAvailable", "noGuarantorNeeded"], owner: "ll-park", sun: "SW", noise: "low", station: "Campus Town Stn (Incheon Line 1)", walk: 7, desc: "Four housemates, cleaned twice a week. Quiet hours after 11 PM." },
  { id: "l-songdo-10", d: "songdo", type: "officetel", title: "반전세 officetel — bigger deposit, lower rent", addr: "인천광역시 연수구 센트럴로 194", area: "Songdo-dong, Yeonsu-gu", dLat: 0.0045, dLng: 0.0015, dep: 5000, rent: 35, fee: 14, incl: ["water", "internet"], m2: 26.4, floor: 16, floors: 33, avail: "2027-03-01", minLease: 12, maxLease: 24, semester: false, furnished: true, depNeg: true, opts: [...FULL, "elevator", "parking"], flags: [], owner: "ll-jung", sun: "S", noise: "low", station: "Central Park Stn (Incheon Line 1)", walk: 6, desc: "Semi-jeonse: 5,000만 deposit with 35만 monthly rent. Ask for the property register before paying the deposit." },

  // ── Yeonsu / Dongchun: cheaper, one bus to Songdo ─────────────────
  { id: "l-yeonsu-01", d: "yeonsu", type: "one_room", title: "Cheaper one-room in Dongchun, 20 min bus to INU", addr: "인천광역시 연수구 동춘동 931", area: "Dongchun-dong, Yeonsu-gu", dLat: 0.002, dLng: -0.004, dep: 300, rent: 35, fee: 5, incl: ["water"], m2: 19.8, floor: 3, floors: 4, avail: "2027-02-01", minLease: 6, maxLease: 24, semester: true, furnished: true, opts: FULL, flags: ["lowDepositAvailable"], owner: "ll-kim", sun: "S", noise: "low", station: "Dongchun Stn (Incheon Line 1)", walk: 6, desc: "Quiet residential street, supermarket downstairs. Direct line to INU and Campus Town." },
  { id: "l-yeonsu-02", d: "yeonsu", type: "two_room", title: "Two-room villa near Dongchun station, for sharing", addr: "인천광역시 연수구 앵고개로 120", area: "Dongchun-dong, Yeonsu-gu", dLat: -0.003, dLng: 0.002, dep: 500, rent: 55, fee: 5, incl: ["water"], m2: 46.2, floor: 2, floors: 4, avail: "2027-02-25", minLease: 12, maxLease: 24, semester: false, furnished: false, opts: [...BASIC, "balcony"], flags: ["goodForSharing"], owner: "ll-han", sun: "SE", noise: "low", station: "Dongchun Stn (Incheon Line 1)", walk: 8, desc: "Two bedrooms and a living room. Unfurnished — good for two students staying 1–2 years." },
  { id: "l-yeonsu-03", d: "yeonsu", type: "one_room", title: "Large one-room in Yeonsu-dong, pets OK", addr: "인천광역시 연수구 청능대로 98", area: "Yeonsu-dong, Yeonsu-gu", dLat: 0.006, dLng: 0.003, dep: 500, rent: 40, fee: 6, incl: ["water"], m2: 26.4, floor: 3, floors: 5, avail: "2027-01-20", minLease: 12, maxLease: null, semester: false, furnished: false, opts: BASIC, flags: [], pets: true, owner: "ll-han", sun: "E", noise: "low", station: "Woninjae Stn (Suin-Bundang / Incheon Line 1)", walk: 9, desc: "Spacious for a one-room. Small pets allowed with an extra cleaning fee at move-out." },

  // ── Sinchon (second cluster) ──────────────────────────────────────
  { id: "l-sinchon-01", d: "sinchon", type: "one_room", title: "Cozy one-room 7 min from Yonsei front gate", addr: "서울특별시 서대문구 연세로 7안길 24", area: "Changcheon-dong, Seodaemun-gu", dLat: 0.002, dLng: -0.002, dep: 1000, rent: 62, fee: 7, incl: ["water", "internet"], m2: 19.8, floor: 3, floors: 5, avail: "2027-02-25", minLease: 12, maxLease: 24, semester: false, furnished: true, opts: FULL, flags: ["noGuarantorNeeded"], owner: "ll-park", sun: "SE", noise: "medium", station: "Sinchon Stn (Line 2)", walk: 6, desc: "Classic student one-room in a quiet alley off Yonsei-ro. Landlady speaks some Japanese." },
  { id: "l-sinchon-03", d: "sinchon", type: "share_house", title: "Women-only share house near Ewha", addr: "서울특별시 서대문구 이화여대길 52", area: "Daehyeon-dong, Seodaemun-gu", dLat: 0.0021, dLng: 0.0045, dep: 50, rent: 52, fee: 6, incl: ["water", "internet", "electricity", "gas", "cleaning"], m2: 12.6, floor: 2, floors: 3, avail: "2027-01-03", minLease: 6, maxLease: null, semester: true, furnished: true, opts: ["aircon", "bed", "desk", "wardrobe", "washer", "wifi"], flags: ["lowDepositAvailable", "noGuarantorNeeded"], owner: "ll-park", sun: "SW", noise: "low", station: "Ewha Womans Univ. Stn (Line 2)", walk: 5, desc: "Four housemates, cleaned twice a week. Close to Ewha and Yonsei." },
  { id: "l-sinchon-04", d: "sinchon", type: "officetel", title: "Officetel near Sinchon station, high floor", addr: "서울특별시 서대문구 신촌로 129", area: "Nogosan-dong, Mapo-gu", dLat: -0.004, dLng: -0.003, dep: 1000, rent: 80, fee: 14, incl: ["water", "internet"], m2: 26.4, floor: 12, floors: 17, avail: "2027-01-20", minLease: 12, maxLease: 24, semester: false, furnished: true, opts: [...FULL, "elevator"], flags: ["noGuarantorNeeded"], owner: "ll-park", sun: "S", noise: "medium", station: "Sinchon Stn (Line 2)", walk: 2, desc: "Next to Hyundai Department Store. Security desk, parcel room." },
  { id: "l-sinchon-05", d: "sinchon", type: "one_room", title: "Large one-room near Sogang", addr: "서울특별시 마포구 백범로 20길 9", area: "Sinsu-dong, Mapo-gu", dLat: -0.0075, dLng: -0.0045, dep: 2000, rent: 55, fee: 6, incl: ["water"], m2: 26.4, floor: 2, floors: 4, avail: "2027-02-10", minLease: 12, maxLease: null, semester: false, furnished: false, opts: BASIC, flags: [], owner: "ll-park", sun: "E", noise: "low", station: "Gwangheungchang Stn (Line 6)", walk: 6, desc: "Spacious for a one-room, unfurnished." },
];

/** 3–5 photos per listing: a room cover, kitchen, a second room, entrance, neighbourhood. */
function stockPhotosFor(i: number): { photo: StockPhoto; caption: string }[] {
  const at = <T,>(list: T[], n: number): T => list[n % list.length];
  const all = [
    { photo: at(ROOM_PHOTOS, i), caption: "Room" },
    { photo: at(KITCHEN_PHOTOS, i), caption: "Kitchen" },
    { photo: at(ROOM_PHOTOS, i + 5), caption: "Room" },
    { photo: at(ENTRANCE_PHOTOS, i), caption: "Entrance" },
    { photo: at(CITY_PHOTOS, i), caption: "Neighbourhood" },
  ];
  return all.slice(0, 3 + (i % 3));
}

function checklistFor(r: Row): ViewingChecklist {
  const semi = r.floor < 0;
  return {
    sunlightDirection: r.sun,
    waterPressure: r.floor >= 10 || semi ? "medium" : "high",
    moldHumidity: semi ? "minor" : "none",
    noiseLevel: r.noise,
    nearestStation: r.station,
    walkMinutesToStation: r.walk,
    nearestBusStopMinutes: Math.max(1, Math.round(r.walk / 2)),
    heatingType: r.heat ?? (r.type === "officetel" ? "floor_electric" : "floor_gas"),
    internet: r.incl.includes("internet") ? "included_fiber" : "tenant_contracts",
    security: {
      doorLock: true,
      cctv: r.type !== "hasuk",
      intercom: r.type === "officetel" || r.type === "two_room",
      securityGuard: r.type === "officetel",
    },
    ...(semi ? { notes: "Semi-basement: dehumidifier provided, no flooding in the last 5 years." } : {}),
  };
}

const toListing = (r: Row, i: number): Listing => {
  const base = DISTRICTS[r.d];
  return {
    id: r.id,
    ownerId: r.owner,
    status: "published",
    suspended: false,
    title: r.title,
    description: r.desc,
    roomType: r.type,
    addressKo: r.addr,
    areaLabel: r.area,
    district: r.d,
    lat: Math.round((base.lat + r.dLat) * 1e6) / 1e6,
    lng: Math.round((base.lng + r.dLng) * 1e6) / 1e6,
    deposit: r.dep * 10_000,
    monthlyRent: r.rent * 10_000,
    maintenanceFee: r.fee * 10_000,
    maintenanceIncludes: r.incl,
    sizeM2: r.m2,
    floor: r.floor,
    totalFloors: r.floors,
    isSemiBasement: r.floor < 0,
    availableFrom: r.avail,
    minLeaseMonths: r.minLease,
    maxLeaseMonths: r.maxLease,
    acceptsForeignStudents: r.foreign ?? true,
    acceptsSemesterLease: r.semester,
    furnished: r.furnished,
    depositNegotiable: r.depNeg ?? false,
    landlordLanguages: seedProfiles.find((p) => p.id === r.owner)?.speaks ?? ["ko"],
    landlordVerified: seedProfiles.find((p) => p.id === r.owner)?.identityVerified ?? false,
    photos: stockPhotosFor(i).map((s, n) => ({
      id: `${r.id}-p${n}`,
      url: sizedPhoto(s.photo.src, 1200),
      caption: s.caption,
      position: n,
      credit: { name: s.photo.photographer, sourceUrl: unsplashPage(s.photo.id) },
    })),
    options: r.opts,
    petsAllowed: r.pets ?? false,
    smokingAllowed: false,
    flags: r.flags,
    checklist: checklistFor(r),
    createdAt: new Date(Date.UTC(2026, 10, 1 + i)).toISOString(),
  };
};

export const seedListings: Listing[] = rows.map(toListing);

/** Rented homes whose tenants are looking for someone to take over. Archived, so they are not in the normal search. */
const rentedRows: Row[] = [
  { id: "l-rented-inha", d: "inha", type: "officetel", title: "Officetel with a desk nook, 6 min to Inha", addr: "인천광역시 미추홀구 인하로 77", area: "Yonghyeon-dong, Michuhol-gu", dLat: -0.0009, dLng: 0, dep: 300, rent: 42, fee: 8, incl: ["water", "internet"], m2: 21.4, floor: 6, floors: 11, avail: "2026-08-01", minLease: 12, maxLease: 24, semester: false, furnished: true, opts: [...FULL, "elevator"], flags: [], owner: "ll-kim", sun: "SE", noise: "low", station: INHA_STN, walk: 7, desc: "Furnished officetel on a quiet street behind the main road." },
  { id: "l-rented-songdo", d: "songdo", type: "share_house", title: "Share house room with a big kitchen, near INU", addr: "인천광역시 연수구 아카데미로 87", area: "Songdo-dong, Yeonsu-gu", dLat: -0.0098, dLng: -0.0188, dep: 100, rent: 39, fee: 6, incl: ["water", "internet", "electricity", "gas", "cleaning"], m2: 13.6, floor: 3, floors: 6, avail: "2026-07-01", minLease: 6, maxLease: 24, semester: true, furnished: true, opts: FULL, flags: [], owner: "ll-choi", sun: "S", noise: "low", station: "Incheon Nat'l Univ. Stn (Incheon Line 1)", walk: 9, desc: "Four private rooms share a kitchen and a laundry room." },
];
export const seedRentedHomes: Listing[] = rentedRows.map((r, i) => ({ ...toListing(r, rows.length + i), status: "archived" }));

/** Leases that go with them. Months count from the current one, so the offers never expire. */
export const seedTakeovers = [
  { id: "to-zhang", listingId: "l-rented-inha", tenantId: "t-zhang", started: -4, handover: 2, note: "I got a place in the dorm. The desk and the chair can stay. The room is warm in winter." },
  { id: "to-jasur", listingId: "l-rented-songdo", tenantId: "t-jasur", started: -5, handover: 1, note: "I'm moving in with a friend. My three housemates are INU students and speak English." },
];

// ── Conversations & messages with pre-seeded translations ─────────────

type Tr = Record<Language, string>;

const seededText: Array<{ id: string; conv: string; sender: string; lang: Language; minutesAgo: number; tr: Tr }> = [
  {
    id: "m-1", conv: "c-aziz-kim", sender: "t-aziz", lang: "en", minutesAgo: 60 * 26,
    tr: {
      en: "Hello! Is the room near Inha main gate still available from January?",
      ko: "안녕하세요! 인하대 정문 근처 방 1월부터 아직 입주 가능한가요?",
      uz: "Salom! Inha bosh darvozasi yaqinidagi xona yanvardan hali bo'shmi?",
      ru: "Здравствуйте! Комната у главных ворот Инха ещё свободна с января?",
      zh: "您好！仁荷大学正门附近的房间一月起还能入住吗？",
      vi: "Xin chào! Phòng gần cổng chính Inha còn trống từ tháng 1 không ạ?",
      mn: "Сайн байна уу! Инха их сургуулийн гол хаалганы ойролцоох өрөө 1-р сараас сул хэвээр байна уу?",
      ja: "こんにちは！仁荷大学正門近くの部屋は1月からまだ空いていますか？",
    },
  },
  {
    id: "m-2", conv: "c-aziz-kim", sender: "ll-kim", lang: "ko", minutesAgo: 60 * 25,
    tr: {
      ko: "네, 1월 15일부터 입주 가능합니다. 외국인등록증 없어도 여권으로 계약 가능해요.",
      en: "Yes, you can move in from January 15. You can sign with your passport even without an ARC.",
      uz: "Ha, 15-yanvardan ko'chib kirishingiz mumkin. ID karta (ARC) bo'lmasa ham pasport bilan shartnoma tuzsa bo'ladi.",
      ru: "Да, заселиться можно с 15 января. Договор можно подписать по паспорту, даже без ID-карты (ARC).",
      zh: "是的，1月15日起可以入住。即使没有外国人登录证，也可以用护照签约。",
      vi: "Vâng, có thể vào ở từ ngày 15 tháng 1. Không có thẻ ARC vẫn ký hợp đồng bằng hộ chiếu được.",
      mn: "Тийм, 1-р сарын 15-наас нүүж орж болно. Гадаад иргэний үнэмлэх (ARC) байхгүй ч паспортоор гэрээ байгуулж болно.",
      ja: "はい、1月15日から入居できます。外国人登録証がなくてもパスポートで契約できます。",
    },
  },
  {
    id: "m-3", conv: "c-aziz-kim", sender: "t-aziz", lang: "en", minutesAgo: 60 * 3,
    tr: {
      en: "Great. The shower in my current room is leaking a little — could you check it this week?",
      ko: "좋아요. 지금 방 샤워기에서 물이 조금 새는데, 이번 주에 확인해 주실 수 있나요?",
      uz: "Zo'r. Hozirgi xonamdagi dush biroz oqyapti — shu hafta tekshirib bera olasizmi?",
      ru: "Отлично. В моей нынешней комнате немного протекает душ — можете проверить на этой неделе?",
      zh: "好的。我现在房间的淋浴有点漏水——这周能来检查一下吗？",
      vi: "Tuyệt. Vòi sen trong phòng hiện tại của tôi bị rò rỉ một chút — tuần này anh kiểm tra giúp được không?",
      mn: "Сайн байна. Одоогийн өрөөний шүршүүр бага зэрэг гоожиж байна — энэ долоо хоногт шалгаж өгөх боломжтой юу?",
      ja: "わかりました。今の部屋のシャワーが少し水漏れしています。今週見ていただけますか？",
    },
  },
  {
    id: "m-4", conv: "c-aziz-kim", sender: "ll-kim", lang: "ko", minutesAgo: 60 * 2,
    tr: {
      ko: "네, 목요일 오후 3시에 방문해서 수리하겠습니다.",
      en: "Sure, I'll come by on Thursday at 3 PM to fix it.",
      uz: "Albatta, payshanba kuni soat 15:00 da kelib tuzatib beraman.",
      ru: "Хорошо, приду в четверг в 15:00 и починю.",
      zh: "好的，我周四下午3点过来修理。",
      vi: "Vâng, tôi sẽ đến sửa vào thứ Năm lúc 3 giờ chiều.",
      mn: "Тэгье, пүрэв гарагт 15:00 цагт ирж засна.",
      ja: "はい、木曜日の午後3時に伺って修理します。",
    },
  },
  {
    id: "m-5", conv: "c-elena-kim", sender: "t-elena", lang: "ru", minutesAgo: 60 * 30,
    tr: {
      ru: "Я заполнила чек-лист выезда и загрузила фото. Подтвердите, пожалуйста.",
      en: "I filled in the move-out checklist and uploaded photos. Please confirm.",
      ko: "퇴실 체크리스트를 작성하고 사진을 올렸어요. 확인 부탁드립니다.",
      uz: "Ko'chib chiqish ro'yxatini to'ldirdim va rasmlarni yukladim. Iltimos, tasdiqlang.",
      zh: "我已填写退房清单并上传了照片，请确认。",
      vi: "Tôi đã điền danh sách trả phòng và tải ảnh lên. Vui lòng xác nhận.",
      mn: "Би гарах үеийн шалгах хуудсыг бөглөж, зургуудаа байршууллаа. Баталгаажуулна уу.",
      ja: "退去チェックリストを記入し、写真をアップロードしました。確認をお願いします。",
    },
  },
];

const now = Date.now();
const iso = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

export const seedConversations: Conversation[] = [
  { id: "c-aziz-kim", listingId: "l-inha-01", tenantId: "t-aziz", landlordId: "ll-kim", createdAt: iso(60 * 27), lastMessageAt: iso(60 * 2) },
  { id: "c-elena-kim", listingId: "l-inha-02", tenantId: "t-elena", landlordId: "ll-kim", createdAt: iso(60 * 31), lastMessageAt: iso(60 * 30) },
];

export const seedMessages: Message[] = seededText.map((m) => ({
  id: m.id,
  conversationId: m.conv,
  senderId: m.sender,
  originalText: m.tr[m.lang],
  originalLanguage: m.lang,
  createdAt: iso(m.minutesAgo),
}));

export const seedTranslations: MessageTranslation[] = seededText.flatMap((m) =>
  (Object.keys(m.tr) as Language[])
    .filter((lang) => lang !== m.lang)
    .map((lang) => ({
      messageId: m.id,
      targetLanguage: lang,
      translatedText: m.tr[lang],
      provider: "claude" as const,
      createdAt: iso(m.minutesAgo),
    })),
);

export const seedViewingRequests: ViewingRequest[] = [
  { id: "v-1", listingId: "l-songdo-01", tenantId: "t-aziz", landlordId: "ll-jung", mode: "video", slots: [iso(-60 * 24 * 2), iso(-60 * 24 * 3)], acceptedSlot: null, status: "pending", note: "Video call is fine, I'm in class until 4 PM.", createdAt: iso(60 * 5) },
  { id: "v-2", listingId: "l-inha-04", tenantId: "t-mai", landlordId: "ll-kim", mode: "in_person", slots: [iso(-60 * 24 * 1 - 120), iso(-60 * 24 * 2 - 300)], acceptedSlot: null, status: "pending", note: "My friend and I want to share this two-room.", createdAt: iso(60 * 8) },
  { id: "v-3", listingId: "l-inha-06", tenantId: "t-wei", landlordId: "ll-kim", mode: "video", slots: [iso(-60 * 24 * 4)], acceptedSlot: null, status: "pending", createdAt: iso(60 * 20) },
];

export const seedFavorites: Array<{ userId: string; listingId: string }> = [
  { userId: "t-aziz", listingId: "l-inha-02" },
  { userId: "t-aziz", listingId: "l-songdo-03" },
];

// ---- Lease requests (student asks for an academic-calendar term) ------------------------------
type R = [id: string, listingId: string, tenantId: string, term: LeaseRequest["termType"], months: number, moveIn: string, status: LeaseRequest["status"], message?: string];
/** Relative to today, so the admin overview always has recent activity. */
const REQUEST_AGE_DAYS = [6, 2, 1, 9, 16];
export const seedLeaseRequests: LeaseRequest[] = ([
  ["lr-bat", "l-inha-01", "t-bat", "year", 12, "2027-02-25", "pending", "Hello! I start my bachelor's at Inha in March. Could I rent for the first year?"],
  ["lr-dilnoza", "l-inha-07", "t-dilnoza", "until_graduation", 12, "2027-02-26", "pending", "Korean language program, one year. I don't smoke and I'm quiet."],
  ["lr-tuan", "l-songdo-05", "t-tuan", "semester", 6, "2027-02-27", "pending", "Exchange semester at INU (Mar–Aug)."],
  ["lr-yuki", "l-inha-01", "t-yuki", "custom", 10, "2027-03-01", "pending"],
  ["lr-siti", "l-songdo-02", "t-siti", "semester", 6, "2027-02-25", "declined"],
] satisfies R[]).map(([id, listingId, tenantId, termType, months, moveIn, status, message], i) => {
  const listing = seedListings.find((l) => l.id === listingId)!;
  const student = seedStudentProfiles.find((s) => s.userId === tenantId);
  return {
    id, listingId, tenantId, landlordId: listing.ownerId, termType, months, moveIn,
    endDate: leaseEndDate(moveIn, months),
    programEndDate: student?.programEnd ?? null,
    ...(message ? { message } : {}),
    status,
    leaseId: null,
    takeoverId: null,
    ...(status === "declined" ? { declineReason: "prefer_longer_lease" as const, decidedAt: iso(60 * 24 * (REQUEST_AGE_DAYS[i] - 2)) } : {}),
    createdAt: iso(60 * 24 * REQUEST_AGE_DAYS[i]),
  };
});

// ---- Concierge leads (people without an account) ----------------------------------------------
type L = {
  id: string; name: string; via: [ContactMethod, string]; lang: Lead["language"]; from: Lead["nationality"]; campus: string;
  moveIn: string; months: number; /** 만원: deposit, monthly */ budget: [number, number]; note?: string;
  status: LeadStatus; daysAgo: number; matchedAfter?: number; lost?: LostReason; homes?: string[]; adminNotes?: string;
};
export const seedLeads: Lead[] = ([
  { id: "lead-linh", name: "Vo Khanh Linh", via: ["email", "linh@example.org"], lang: "vi", from: "VN", campus: "inha", moveIn: "2027-03-01", months: 6, budget: [300, 45], note: "I'm still in Hanoi, so I can only do video viewings.", status: "new", daysAgo: 1 },
  { id: "lead-bekzod", name: "Bekzod Yusupov", via: ["telegram", "@demo_bekzod"], lang: "uz", from: "UZ", campus: "inu", moveIn: "2027-02-25", months: 12, budget: [500, 65], status: "new", daysAgo: 3 },
  { id: "lead-gao", name: "Gao Ruixue", via: ["wechat", "demo-ruixue"], lang: "zh", from: "CN", campus: "suny-korea", moveIn: "2027-02-27", months: 12, budget: [1000, 80], note: "Quiet building, please.", status: "contacted", daysAgo: 6, adminNotes: "Prefers an officetel. Free for a call after 18:00." },
  { id: "lead-temuulen", name: "Temuulen Ganbold", via: ["phone", "+82 10-0000-0000"], lang: "mn", from: "MN", campus: "inu", moveIn: "2027-03-01", months: 6, budget: [500, 70], status: "viewing_sent", daysAgo: 11, homes: ["l-songdo-05", "l-songdo-06"], adminNotes: "Sent two homes near INU." },
  { id: "lead-anya", name: "Anna Volkova", via: ["email", "anna@example.org"], lang: "ru", from: "KZ", campus: "inha", moveIn: "2027-03-01", months: 24, budget: [500, 50], status: "matched", daysAgo: 18, matchedAfter: 8, homes: ["l-inha-01"] },
  { id: "lead-rahul", name: "Rahul Mehta", via: ["whatsapp", "+91 00000 00000"], lang: "en", from: "IN", campus: "inha", moveIn: "2027-02-25", months: 12, budget: [500, 60], status: "lease_signed", daysAgo: 33, matchedAfter: 12, homes: ["l-inha-07"] },
  { id: "lead-putri", name: "Putri Lestari", via: ["kakao", "demo-putri"], lang: "en", from: "ID", campus: "inha", moveIn: "2027-03-01", months: 6, budget: [100, 30], status: "lost", daysAgo: 25, lost: "budget" },
] satisfies L[] as L[]).map((r) => ({
  id: r.id, name: r.name, contactMethod: r.via[0], contact: r.via[1], language: r.lang, nationality: r.from, universityId: r.campus,
  moveIn: r.moveIn, stayMonths: r.months, budgetDeposit: r.budget[0] * 10_000, budgetMonthly: r.budget[1] * 10_000, note: r.note ?? "",
  status: r.status, lostReason: r.lost ?? null, adminNotes: r.adminNotes ?? "", listingIds: r.homes ?? [],
  // Real tokens are random. Fixed ones keep sample links working when the demo server changes.
  shortlistToken: `demo-${r.id}`,
  createdAt: iso(60 * 24 * r.daysAgo), matchedAt: r.matchedAfter ? iso(60 * 24 * (r.daysAgo - r.matchedAfter)) : null,
}));
