/**
 * Moving-cost estimator for small Korean moves.
 *
 * Baselines are researched market ranges for a one-room move within one city, 1-ton truck
 * (sources, Dec 2026: miso.kr price examples, ajd.co.kr / glasswallet.com cost guides — see
 * MOVING_SOURCES). Prices vary a lot by company, date and load, so the UI always shows a
 * RANGE and asks users to get real quotes. Nothing here is a provider's official tariff.
 */

export const MOVE_SERVICES = ["van_only", "van_helper", "semi_packing", "full_packing", "storage"] as const;
export type MoveService = (typeof MOVE_SERVICES)[number];

export const HOME_SIZES = ["goshiwon", "one_room", "two_room"] as const;
export type HomeSize = (typeof HOME_SIZES)[number];

export const DISTANCES = ["same_city", "nearby_city", "long_distance"] as const;
export type Distance = (typeof DISTANCES)[number];

export interface Range {
  min: number;
  max: number;
}

/** One-room, same city, weekday, elevator available. KRW. */
export const BASE_PRICE: Record<MoveService, Range> = {
  van_only: { min: 50_000, max: 100_000 }, // 용달 차량만: truck + driver, you carry
  van_helper: { min: 150_000, max: 350_000 }, // 일반/용달이사: driver helps carry
  semi_packing: { min: 250_000, max: 600_000 }, // 반포장: they pack big items, you pack small ones
  full_packing: { min: 350_000, max: 800_000 }, // 포장이사: they pack, move, unpack
  storage: { min: 700_000, max: 1_600_000 }, // 보관이사: two moves (≈2× packing) + storage fee
};

/** Storage fee for 보관이사, per day (researched ~7,000–10,000 KRW/day; many have a 7-day minimum). */
export const STORAGE_PER_DAY: Range = { min: 7_000, max: 10_000 };
export const STORAGE_MIN_DAYS = 7;

const SIZE_FACTOR: Record<HomeSize, number> = {
  goshiwon: 0.7, // a few boxes — often fits a small van
  one_room: 1,
  two_room: 1.7, // usually a 2.5-ton truck and one more worker
};

/** Assumption (no single published tariff): fuel/tolls and longer work day. */
const DISTANCE_FACTOR: Record<Distance, number> = {
  same_city: 1,
  nearby_city: 1.25, // e.g. Seoul ↔ Incheon
  long_distance: 1.8, // e.g. Seoul ↔ Busan
};

/** Ladder truck (사다리차) when there's no elevator on higher floors — researched 15–30만원 extra. */
export const LADDER_TRUCK: Range = { min: 150_000, max: 300_000 };
/** Weekends cost roughly 5–15만원 more than weekdays. */
export const WEEKEND_SURCHARGE: Range = { min: 50_000, max: 150_000 };
/** Peak days (month-end, 손 없는 날, Feb–Mar) are ~20–30% more expensive. */
export const PEAK_FACTOR: Range = { min: 1.2, max: 1.3 };

export interface MoveInput {
  service: MoveService;
  size: HomeSize;
  distance: Distance;
  /** Highest floor of the two homes without an elevator (0 when both have elevators). */
  floorsWithoutElevator: number;
  date: string; // YYYY-MM-DD
  storageDays?: number;
}

export interface Estimate extends Range {
  notes: Array<"weekend" | "peak" | "ladder" | "storage_min_days" | "carry_yourself" | "distance">;
}

const round10k = (n: number) => Math.round(n / 10_000) * 10_000;

/** Month-end and Feb–Mar are the busiest moving periods in Korea. */
export function isPeakDate(date: string): boolean {
  const d = new Date(`${date}T00:00:00`);
  const month = d.getMonth() + 1;
  const lastDay = new Date(d.getFullYear(), month, 0).getDate();
  return month === 2 || month === 3 || d.getDate() >= lastDay - 2;
}

export function isWeekend(date: string): boolean {
  const day = new Date(`${date}T00:00:00`).getDay();
  return day === 0 || day === 6;
}

export function estimateMove(input: MoveInput): Estimate {
  const base = BASE_PRICE[input.service];
  const factor = SIZE_FACTOR[input.size] * DISTANCE_FACTOR[input.distance];
  let min = base.min * factor;
  let max = base.max * factor;
  const notes: Estimate["notes"] = [];

  if (input.service === "van_only") notes.push("carry_yourself");
  if (input.distance !== "same_city") notes.push("distance");

  // Ladder trucks are for movers carrying furniture; a 4th floor or higher without an elevator.
  const carriedByMovers = input.service !== "van_only";
  if (carriedByMovers && input.floorsWithoutElevator >= 4 && input.service !== "van_helper") {
    min += LADDER_TRUCK.min;
    max += LADDER_TRUCK.max;
    notes.push("ladder");
  }

  if (input.service === "storage") {
    const days = Math.max(input.storageDays ?? STORAGE_MIN_DAYS, STORAGE_MIN_DAYS);
    min += STORAGE_PER_DAY.min * days * SIZE_FACTOR[input.size];
    max += STORAGE_PER_DAY.max * days * SIZE_FACTOR[input.size];
    if ((input.storageDays ?? 0) < STORAGE_MIN_DAYS) notes.push("storage_min_days");
  }

  if (isPeakDate(input.date)) {
    min *= PEAK_FACTOR.min;
    max *= PEAK_FACTOR.max;
    notes.push("peak");
  }
  if (isWeekend(input.date)) {
    min += WEEKEND_SURCHARGE.min;
    max += WEEKEND_SURCHARGE.max;
    notes.push("weekend");
  }

  return { min: round10k(min), max: round10k(max), notes };
}

/** Where the baseline numbers come from (shown in the UI). */
export const MOVING_SOURCES = [
  { label: "miso.kr — 원룸이사 용달/반포장/포장 비용", url: "https://miso.kr/blog/%EC%9B%90%EB%A3%B8%EC%9D%B4%EC%82%AC-%EC%9A%A9%EB%8B%AC-%EB%B0%98%ED%8F%AC%EC%9E%A5-%ED%8F%AC%EC%9E%A5" },
  { label: "ajd.co.kr — 원룸 용달 및 포장이사 비용 비교", url: "https://www.ajd.co.kr/contents/basic-tip/detail/%EC%9B%90%EB%A3%B8_%EC%9A%A9%EB%8B%AC_%EB%B0%8F_%ED%8F%AC%EC%9E%A5%EC%9D%B4%EC%82%AC_%EB%B9%84%EC%9A%A9_%EB%B9%84%EA%B5%90_%EC%B4%9D%EC%A0%95%EB%A6%AC-44899" },
  { label: "glasswallet.com — 원룸·소형 이사 비용 가이드", url: "https://glasswallet.com/calculate/moving-cost/small-move/" },
  { label: "ajd.co.kr — 보관이사 비용과 주의점", url: "https://www.ajd.co.kr/contents/basic-tip/detail/%EC%9E%A5%EA%B8%B0_%EB%8B%A8%EA%B8%B0_%EC%9D%B4%EC%82%BF%EC%A7%90_%EB%B3%B4%EA%B4%80%EC%9D%B4%EC%82%AC_%EB%B9%84%EC%9A%A9%EA%B3%BC_%EC%A3%BC%EC%9D%98%EC%A0%90_%EC%95%8C%EC%95%84%EB%B3%B4%EA%B8%B0-42762" },
] as const;
