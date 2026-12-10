import type { ListingFilter, ListingSort } from "@/lib/data/repository";
import { AREA_KEYS } from "@/lib/domain/areas";
import { FOREIGNER_FLAGS, ROOM_TYPES, type ForeignerFlag, type RoomType } from "@/lib/domain/types";

export { AREA_KEYS as DISTRICT_KEYS } from "@/lib/domain/areas";
export const SORTS: ListingSort[] = ["newest", "commute_asc", "rent_asc", "deposit_asc", "total_asc", "size_desc"];
export const COMMUTE_STEPS = [15, 20, 30, 45] as const;

export type SearchParams = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function list<T extends string>(v: string | string[] | undefined, allowed: readonly T[]): T[] {
  const raw = one(v);
  if (!raw) return [];
  return raw.split(",").filter((x): x is T => (allowed as readonly string[]).includes(x));
}

function manwon(v: string | string[] | undefined): number | undefined {
  const n = Number(one(v));
  return Number.isFinite(n) && n > 0 ? n * 10_000 : undefined;
}

export interface ExploreQuery {
  filter: ListingFilter;
  sort: ListingSort;
  /** No `?sort=`: campus search then sorts by commute when a campus is known. */
  sortIsDefault: boolean;
  /** University id from `?campus=`; the page falls back to the student's own campus. */
  campusId?: string;
  maxCommuteMinutes?: number;
  fitsProgram: boolean;
  activeCount: number;
}

/** URL search params (money in 만원) → repository filter (money in KRW) + campus-search options. */
export function parseExploreParams(sp: SearchParams): ExploreQuery {
  const roomTypes = list<RoomType>(sp.types, ROOM_TYPES);
  const flags = list<ForeignerFlag>(sp.flags, FOREIGNER_FLAGS);
  const districts = list(sp.d, AREA_KEYS);
  const moveInRaw = one(sp.moveIn);
  // <input type="month"> sends YYYY-MM: treat it as the first of that month.
  const moveIn = moveInRaw && /^\d{4}-\d{2}$/.test(moveInRaw) ? `${moveInRaw}-01` : moveInRaw;
  const stay = one(sp.stay);
  const filter: ListingFilter = {
    query: one(sp.q)?.trim() || undefined,
    maxDeposit: manwon(sp.maxDeposit),
    maxMonthlyRent: manwon(sp.maxRent),
    districts: districts.length ? districts : undefined,
    roomTypes: roomTypes.length ? roomTypes : undefined,
    flags: flags.length ? flags : undefined,
    moveInBy: moveIn && /^\d{4}-\d{2}-\d{2}$/.test(moveIn) ? moveIn : undefined,
    excludeSemiBasement: one(sp.noBanjiha) === "1" || undefined,
    includeJeonse: one(sp.jeonse) === "0" ? false : undefined,
    furnished: one(sp.furnished) === "1" || undefined,
    stayMonths: stay === "semester" ? 6 : stay === "year" ? 12 : undefined,
    landlordVerified: one(sp.verified) === "1" || undefined,
    foreignStudentsOnly: true,
  };
  const sortRaw = one(sp.sort) as ListingSort | undefined;
  const sort = sortRaw && SORTS.includes(sortRaw) ? sortRaw : "newest";
  const commute = Number(one(sp.commute));
  const maxCommuteMinutes = (COMMUTE_STEPS as readonly number[]).includes(commute) ? commute : undefined;
  const campusRaw = one(sp.campus);
  const campusId = campusRaw && /^[a-z0-9-]{2,64}$/.test(campusRaw) ? campusRaw : undefined;
  const fitsProgram = one(sp.fit) === "1" || stay === "graduation";
  const activeCount = [
    filter.maxDeposit, filter.maxMonthlyRent, filter.districts, filter.roomTypes, filter.flags, filter.moveInBy,
    filter.excludeSemiBasement, filter.includeJeonse === false ? true : undefined, filter.furnished,
    filter.landlordVerified, filter.stayMonths, maxCommuteMinutes, fitsProgram || undefined,
  ].filter((x) => x !== undefined).length;
  return { filter, sort, sortIsDefault: !sortRaw || !SORTS.includes(sortRaw), campusId, maxCommuteMinutes, fitsProgram, activeCount };
}
