import "server-only";
import { getLocale } from "next-intl/server";
import type { RowItem } from "@/components/home/listing-row";
import { getRepository } from "@/lib/data";
import type { ListingSort } from "@/lib/data/repository";
import type { UiLocale } from "@/lib/domain/types";
import { SEED_UNIVERSITIES, universityName } from "@/lib/domain/universities";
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
export async function loadHomeRows(): Promise<HomeRow[]> {
  const repo = getRepository();
  const locale = (await getLocale()) as UiLocale;
  const campusRow = async (key: "inha" | "songdo", campusId: string): Promise<HomeRow> => {
    const campus = SEED_UNIVERSITIES.find((u) => u.id === campusId) ?? null;
    const listings = await repo.listListings({ foreignStudentsOnly: true }, "newest");
    const results = (await campusSearch(listings, { campus, sortByCommute: true })).slice(0, ROW_SIZE);
    const name = campus ? universityName(campus, locale) : null;
    const loc = await localizeListings(results.map((r) => r.listing), locale);
    return {
      key,
      campusName: name,
      href: `/?campus=${campusId}`,
      items: results.map((r, i) => ({ listing: loc.listings[i], commute: r.commute && name ? { ...r.commute, campus: name } : null, fits: null })),
    };
  };
  const sortRow = async (key: "newest" | "lowDeposit", sort: ListingSort): Promise<HomeRow> => {
    const listings = (await repo.listListings({ foreignStudentsOnly: true }, sort)).slice(0, ROW_SIZE);
    const loc = await localizeListings(listings, locale);
    return { key, campusName: null, href: `/?sort=${sort}`, items: loc.listings.map((listing) => ({ listing, commute: null, fits: null })) };
  };
  return Promise.all([campusRow("inha", "inha"), campusRow("songdo", "suny-korea"), sortRow("newest", "newest"), sortRow("lowDeposit", "deposit_asc")]);
}
