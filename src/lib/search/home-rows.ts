import "server-only";
import { getLocale } from "next-intl/server";
import type { RowItem } from "@/components/home/listing-row";
import { getRepository } from "@/lib/data";
import type { ListingSort } from "@/lib/data/repository";
import type { UiLocale } from "@/lib/domain/types";
import { getCurrentUser } from "@/lib/session";
import { sortListings } from "./listing-filter";
import { universityName } from "@/lib/domain/universities";
import { localizeListings } from "@/lib/listings/localize";
import { campusSearch } from "./campus-search";

const ROW_SIZE = 8;

export interface HomeRow {
  key: "inha" | "songdo" | "newest" | "lowDeposit";
  campusName: string | null;
  href: string;
  items: RowItem[];
}

/** Curated rows for the landing page: two campus rows (by commute) and two attribute rows. */
export async function loadHomeRows() {
  const repo = await getRepository();
  const locale = (await getLocale()) as UiLocale;
  const user = await getCurrentUser();
  const [all, universities, student, saved] = await Promise.all([
    repo.listListings({ foreignStudentsOnly: true }, "newest"),
    repo.listUniversities(),
    repo.getStudentProfile(user.id),
    repo.listFavoriteIds(user.id),
  ]);
  const { listings } = await localizeListings(all, locale);
  const campusRow = async (key: "inha" | "songdo", campusId: string): Promise<HomeRow> => {
    const campus = universities.find((u) => u.id === campusId) ?? null;

    const results = (await campusSearch(listings, { campus, sortByCommute: true })).slice(0, ROW_SIZE);
    const name = campus ? universityName(campus, locale) : null;

    return {
      key,
      campusName: name,
      href: `/?campus=${campusId}`,
      items: results.map((r) => ({ listing: r.listing, commute: r.commute && name ? { ...r.commute, campus: name } : null, fits: null })),
    };
  };
  const sortRow = async (key: "newest" | "lowDeposit", sort: ListingSort): Promise<HomeRow> => {
    return {
      key,
      campusName: null,
      href: `/?sort=${sort}`,
      items: sortListings(listings, sort)
        .slice(0, ROW_SIZE)
        .map((listing) => ({ listing, commute: null, fits: null })),
    };
  };
  const rows = await Promise.all([
    campusRow("inha", "inha"),
    campusRow("songdo", "suny-korea"),
    sortRow("newest", "newest"),
    sortRow("lowDeposit", "deposit_asc"),
  ]);
  return {
    rows,
    favorites: new Set(saved),
    campusId: student?.universityId ?? null,
    campuses: universities.map((u) => ({ id: u.id, name: universityName(u, locale), city: u.city })),
  };
}
