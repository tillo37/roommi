import { mockTransitEstimator, type CommuteEstimate, type CommuteEstimator, type LatLng } from "@/lib/domain/geo";
import { leaseFit, type LeaseFit, type StudyWindow } from "@/lib/domain/lease-fit";
import type { Listing } from "@/lib/domain/types";

export interface CampusSearchOptions {
  /** Where the student studies; enables commute times. */
  campus?: LatLng | null;
  /** The student's program; enables "fits my dates". */
  window?: StudyWindow | null;
  maxCommuteMinutes?: number;
  /** Only keep listings whose lease fits the study window (needs `window`). */
  fitsProgram?: boolean;
  sortByCommute?: boolean;
}

export interface CampusResult {
  listing: Listing;
  commute: CommuteEstimate | null;
  fit: LeaseFit | null;
}

/**
 * Campus-first layer on top of the repository's attribute filters: annotates each listing with the
 * commute to the student's campus and whether it fits their program dates, then filters and sorts.
 */
export async function campusSearch(
  listings: Listing[],
  opts: CampusSearchOptions,
  estimator: CommuteEstimator = mockTransitEstimator,
): Promise<CampusResult[]> {
  const { campus, window } = opts;
  const results = await Promise.all(
    listings.map(async (listing): Promise<CampusResult> => ({
      listing,
      commute: campus ? await estimator.estimate(listing, campus) : null,
      fit: window ? leaseFit(listing, window) : null,
    })),
  );
  const kept = results.filter((r) => {
    if (opts.maxCommuteMinutes !== undefined && r.commute && r.commute.minutes > opts.maxCommuteMinutes) return false;
    if (opts.fitsProgram && r.fit && !r.fit.fits) return false;
    return true;
  });
  if (opts.sortByCommute && campus) kept.sort((a, b) => (a.commute?.minutes ?? 0) - (b.commute?.minutes ?? 0));
  return kept;
}
