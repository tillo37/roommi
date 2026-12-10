import "server-only";
import { getLocale } from "next-intl/server";
import { getRepository } from "@/lib/data";
import type { ListingSort } from "@/lib/data/repository";
import { universityName } from "@/lib/domain/universities";
import { parseExploreParams, type ExploreQuery, type SearchParams } from "@/lib/explore-params";
import { getCurrentUser } from "@/lib/session";
import { getStudentContext, type StudentContext } from "@/lib/student-context";
import { campusSearch, type CampusResult } from "./campus-search";

export interface ExploreData {
  query: ExploreQuery;
  ctx: StudentContext;
  results: CampusResult[];
  favoriteIds: Set<string>;
  campusName: string | null;
  /** Props for <ExploreFilters>. */
  filterProps: {
    activeCount: number;
    resultCount: number;
    campuses: { id: string; name: string; city: string }[];
    campusId: string | null;
    ownCampusId: string | null;
    programEnd: string | null;
    defaultSort: ListingSort;
  };
}

/** Shared by the list and map views: attribute filters (repository) → campus layer (commute + program fit). */
export async function loadExplore(sp: SearchParams): Promise<ExploreData> {
  const query = parseExploreParams(sp);
  const repo = getRepository();
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  const [listings, favoriteIds, ctx] = await Promise.all([
    repo.listListings(query.filter, query.sort),
    repo.listFavoriteIds(user.id),
    getStudentContext(repo, user, { campusId: query.campusId, moveIn: query.filter.moveInBy }),
  ]);
  const results = await campusSearch(listings, {
    campus: ctx.campus,
    window: ctx.window,
    maxCommuteMinutes: query.maxCommuteMinutes,
    fitsProgram: query.fitsProgram,
    sortByCommute: query.sort === "commute_asc" || (query.sortIsDefault && ctx.campus !== null),
  });
  return {
    query,
    ctx,
    results,
    favoriteIds: new Set(favoriteIds),
    campusName: ctx.campus ? universityName(ctx.campus, locale) : null,
    filterProps: {
      activeCount: query.activeCount,
      resultCount: results.length,
      campuses: ctx.universities.map((u) => ({ id: u.id, name: universityName(u, locale), city: u.city })),
      campusId: ctx.campus?.id ?? null,
      ownCampusId: ctx.student?.universityId ?? null,
      programEnd: ctx.window?.programEnd ?? null,
      defaultSort: ctx.campus ? "commute_asc" : "newest",
    },
  };
}
