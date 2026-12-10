import { findAnchor, getAnchor, haversineKm, straightLineMinutes, type LatLng } from "@/lib/domain/geo";
import type { ForeignerFlag, Listing } from "@/lib/domain/types";
import type { Preferences } from "./schema";

/** Reason codes are translated in the UI (assistant.reasons.*), so ranking stays language-neutral. */
export type FitReason =
  | { code: "within_budget" }
  | { code: "near_anchor"; minutes: number; place: string }
  | { code: "sunny"; dir: string }
  | { code: "quiet" }
  | { code: "near_station"; minutes: number }
  | { code: "furnished" }
  | { code: "available_in_time" }
  | { code: "flag"; flag: ForeignerFlag }
  | { code: "pets_ok" }
  | { code: "elevator" }
  | { code: "maintenance_covers"; count: number };

export type WatchReason =
  | { code: "high_maintenance"; pct: number }
  | { code: "semi_basement" }
  | { code: "low_floor_humidity" }
  | { code: "north_facing" }
  | { code: "noisy" }
  | { code: "jeonse_risk" }
  | { code: "long_min_lease"; months: number }
  | { code: "available_late"; date: string }
  | { code: "slightly_over_budget" }
  | { code: "far_commute"; minutes: number }
  | { code: "no_elevator_high_floor"; floor: number }
  | { code: "shared_facilities" }
  | { code: "high_deposit" };

export interface RankedListing {
  listing: Listing;
  score: number;
  commute: { minutes: number; km: number; place: string } | null;
  fits: FitReason[];
  watchOuts: WatchReason[];
}

/** Hard flags exclude listings; the rest only boost. */
const HARD_FLAGS: ForeignerFlag[] = ["noGuarantorNeeded"];
const BUDGET_TOLERANCE = 1.1;
const MOVE_IN_GRACE_DAYS = 14;

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function resolveAnchor(p: Preferences): (LatLng & { name: string }) | null {
  if (!p.anchor) return null;
  // TODO(geocoding): unknown places could be geocoded (Kakao Local API) instead of ignored.
  const known = (p.anchor.anchorId ? getAnchor(p.anchor.anchorId) : null) ?? findAnchor(p.anchor.name);
  return known ? { lat: known.lat, lng: known.lng, name: known.name } : null;
}

/** Score and explain one listing, or return null when a hard requirement fails. */
export function scoreListing(l: Listing, p: Preferences, anchor: (LatLng & { name: string }) | null): RankedListing | null {
  const fits: FitReason[] = [];
  const watch: WatchReason[] = [];
  let score = 50;
  const isJeonse = l.monthlyRent === 0;
  const c = l.checklist;

  // ── Hard filters ───────────────────────────────────────────────
  if (p.maxDeposit !== null && l.deposit > p.maxDeposit * BUDGET_TOLERANCE) return null;
  if (p.maxMonthlyRent !== null && l.monthlyRent > p.maxMonthlyRent * BUDGET_TOLERANCE) return null;
  if (p.maxMonthlyRent !== null && isJeonse && p.maxDeposit !== null && p.maxDeposit < l.deposit) return null;
  if (p.roomTypes.length && !p.roomTypes.includes(l.roomType)) return null;
  if (p.dealBreakers.includes("semi_basement") && l.isSemiBasement) return null;
  if (p.dealBreakers.includes("jeonse") && isJeonse) return null;
  if (p.dealBreakers.includes("shared_facilities") && (l.roomType === "share_house" || l.roomType === "hasuk")) return null;
  if (p.dealBreakers.includes("mold") && c?.moldHumidity === "visible") return null;
  if (p.flags.some((f) => HARD_FLAGS.includes(f) && !l.flags.includes(f))) return null;
  if (p.mustHaves.includes("pets") && !l.petsAllowed) return null;
  if (p.moveInDate && l.availableFrom > addDays(p.moveInDate, MOVE_IN_GRACE_DAYS)) return null;

  let commute: RankedListing["commute"] = null;
  if (anchor) {
    const km = haversineKm(anchor, l);
    const minutes = straightLineMinutes(km);
    commute = { minutes, km: Math.round(km * 10) / 10, place: anchor.name };
    const limit = p.maxCommuteMinutes ?? 45;
    if (minutes > limit * 1.25) return null;
    if (minutes <= limit) {
      fits.push({ code: "near_anchor", minutes, place: anchor.name });
      score += Math.round(20 * (1 - minutes / (limit * 1.25)));
    } else {
      watch.push({ code: "far_commute", minutes });
    }
  }

  // ── Budget ─────────────────────────────────────────────────────
  const overDeposit = p.maxDeposit !== null && l.deposit > p.maxDeposit;
  const overRent = p.maxMonthlyRent !== null && l.monthlyRent > p.maxMonthlyRent;
  if (overDeposit || overRent) {
    watch.push({ code: "slightly_over_budget" });
    score -= 8;
  } else if (p.maxDeposit !== null || p.maxMonthlyRent !== null) {
    fits.push({ code: "within_budget" });
    const headroom = p.maxMonthlyRent ? (p.maxMonthlyRent - l.monthlyRent) / p.maxMonthlyRent : 0;
    score += 6 + Math.round(Math.max(0, headroom) * 15);
  }

  // ── Must-haves ─────────────────────────────────────────────────
  const sunny = c && ["S", "SE", "SW"].includes(c.sunlightDirection);
  for (const m of p.mustHaves) {
    let hit = false;
    switch (m) {
      case "sunlight":
        hit = Boolean(sunny && !l.isSemiBasement);
        if (hit && c) fits.push({ code: "sunny", dir: c.sunlightDirection });
        break;
      case "quiet":
        hit = c?.noiseLevel === "low";
        if (hit) fits.push({ code: "quiet" });
        break;
      case "near_station":
        hit = (c?.walkMinutesToStation ?? 99) <= 7;
        if (hit && c) fits.push({ code: "near_station", minutes: c.walkMinutesToStation });
        break;
      case "furnished":
        hit = ["bed", "desk", "wardrobe"].every((o) => l.options.includes(o as Listing["options"][number]));
        if (hit) fits.push({ code: "furnished" });
        break;
      case "washer":
      case "aircon":
        hit = l.options.includes(m);
        break;
      case "pets":
        hit = l.petsAllowed;
        if (hit) fits.push({ code: "pets_ok" });
        break;
      case "elevator":
        hit = l.options.includes("elevator");
        if (hit) fits.push({ code: "elevator" });
        break;
      case "security":
        hit = Boolean(c && (c.security.cctv || c.security.securityGuard));
        break;
      case "internet_included":
        hit = l.maintenanceIncludes.includes("internet");
        break;
      case "low_maintenance_fee":
        hit = l.maintenanceFee <= 70_000;
        break;
      case "large_space":
        hit = l.sizeM2 >= 26;
        break;
    }
    score += hit ? 6 : -4;
  }

  for (const f of p.flags) {
    if (l.flags.includes(f)) {
      fits.push({ code: "flag", flag: f });
      score += 4;
    }
  }

  if (p.moveInDate) {
    if (l.availableFrom <= p.moveInDate) {
      fits.push({ code: "available_in_time" });
      score += 4;
    } else {
      watch.push({ code: "available_late", date: l.availableFrom });
      score -= 3;
    }
  }
  if (p.leaseMonths !== null && l.minLeaseMonths > p.leaseMonths) {
    watch.push({ code: "long_min_lease", months: l.minLeaseMonths });
    score -= 6;
  }

  // ── Generic watch-outs (always surfaced, they help foreigners) ──
  if (!isJeonse && l.maintenanceFee / l.monthlyRent >= 0.2) {
    watch.push({ code: "high_maintenance", pct: Math.round((l.maintenanceFee / l.monthlyRent) * 100) });
    score -= 3;
  } else if (l.maintenanceIncludes.length >= 3) {
    fits.push({ code: "maintenance_covers", count: l.maintenanceIncludes.length });
  }
  if (l.isSemiBasement) {
    watch.push({ code: "semi_basement" });
    score -= 6;
  } else if (l.floor <= 1) {
    watch.push({ code: "low_floor_humidity" });
  }
  if (c && ["N", "NE", "NW"].includes(c.sunlightDirection) && !l.isSemiBasement) {
    watch.push({ code: "north_facing" });
    score -= p.dealBreakers.includes("north_facing") ? 15 : 2;
  }
  if (c?.noiseLevel === "high") {
    watch.push({ code: "noisy" });
    score -= p.dealBreakers.includes("noisy") || p.mustHaves.includes("quiet") ? 12 : 2;
  }
  if (isJeonse) watch.push({ code: "jeonse_risk" });
  else if (l.deposit >= 30_000_000) watch.push({ code: "high_deposit" });
  if (l.floor >= 4 && !l.options.includes("elevator")) watch.push({ code: "no_elevator_high_floor", floor: l.floor });
  if (l.roomType === "share_house" || l.roomType === "hasuk") watch.push({ code: "shared_facilities" });

  return { listing: l, score: Math.max(1, Math.min(99, Math.round(score))), commute, fits, watchOuts: watch };
}

export function rankListings(listings: Listing[], p: Preferences, limit = 8): RankedListing[] {
  const anchor = resolveAnchor(p);
  return listings
    .map((l) => scoreListing(l, p, anchor))
    .filter((r): r is RankedListing => r !== null)
    .sort((a, b) => b.score - a.score || a.listing.monthlyRent - b.listing.monthlyRent)
    .slice(0, limit);
}
