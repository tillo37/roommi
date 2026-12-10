import { SEED_UNIVERSITIES } from "./universities";

/**
 * Distance + commute estimation. Starts with straight-line (haversine) distance; a real routing
 * API (Kakao Mobility, Naver Directions, ODsay for transit) can implement `CommuteEstimator` later.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export interface CommuteEstimate {
  km: number;
  minutes: number;
  /** How we got there: walking for short hops, public transit otherwise. */
  mode: "walk" | "transit";
  method: "straight_line" | "mock_transit" | "routing_api";
}

export interface CommuteEstimator {
  estimate(from: LatLng, to: LatLng): Promise<CommuteEstimate>;
}

/**
 * Rough door-to-door transit estimate from straight-line distance:
 * 10 min fixed overhead (walk + wait) + ~3.5 min per km (Seoul metro average incl. detours).
 */
export function straightLineMinutes(km: number): number {
  return Math.round(10 + km * 3.5);
}

export const straightLineEstimator: CommuteEstimator = {
  async estimate(from, to) {
    const km = haversineKm(from, to);
    return { km: Math.round(km * 10) / 10, minutes: straightLineMinutes(km), mode: "transit", method: "straight_line" };
  },
};

/** Up to this straight-line distance students usually walk (≈ 15 min). */
export const WALK_MAX_KM = 1.1;

/**
 * Mock transit estimate (no external API): walking at ~4.5 km/h with a 1.3 detour factor for short hops,
 * otherwise bus/subway — 8 min walk+wait overhead plus ~3.2 min per straight-line km (Incheon/Seoul average
 * incl. transfers). Replace with ODsay / Kakao Mobility behind the same `CommuteEstimator` interface.
 */
export function mockTransitEstimate(from: LatLng, to: LatLng): CommuteEstimate {
  const km = haversineKm(from, to);
  const rounded = Math.round(km * 10) / 10;
  if (km <= WALK_MAX_KM) {
    return { km: rounded, minutes: Math.max(1, Math.round(((km * 1.3) / 4.5) * 60)), mode: "walk", method: "mock_transit" };
  }
  return { km: rounded, minutes: Math.round(8 + km * 3.2), mode: "transit", method: "mock_transit" };
}

export const mockTransitEstimator: CommuteEstimator = {
  async estimate(from, to) {
    return mockTransitEstimate(from, to);
  },
};

export interface Anchor extends LatLng {
  id: string;
  name: string;
  nameKo: string;
  aliases: string[];
}

/** Search anchors = universities (the product is campus-first). */
export const ANCHORS: Anchor[] = SEED_UNIVERSITIES.map((u) => ({
  id: u.id,
  name: u.nameEn,
  nameKo: u.nameKo,
  lat: u.lat,
  lng: u.lng,
  aliases: u.aliases,
}));

export function findAnchor(text: string): Anchor | null {
  const lower = text.toLowerCase();
  let best: { anchor: Anchor; len: number } | null = null;
  for (const anchor of ANCHORS) {
    for (const alias of [anchor.name.toLowerCase(), anchor.nameKo, ...anchor.aliases]) {
      if (lower.includes(alias.toLowerCase()) && (!best || alias.length > best.len)) {
        best = { anchor, len: alias.length };
      }
    }
  }
  return best?.anchor ?? null;
}

export function getAnchor(id: string): Anchor | null {
  return ANCHORS.find((a) => a.id === id) ?? null;
}
