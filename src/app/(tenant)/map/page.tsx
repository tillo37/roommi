import { ListingCard } from "@/components/listings/listing-card";
import { CompareBar } from "@/components/listings/compare-bar";
import { getTranslations } from "next-intl/server";
import { ExploreFilters } from "@/components/listings/explore-filters";
import { MapExplorer } from "@/components/map/map-explorer";
import type { SearchParams } from "@/lib/explore-params";
import { loadExplore } from "@/lib/search/explore";

export async function generateMetadata() {
  const t = await getTranslations("nav");
  return { title: t("map") };
}

export default async function MapPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { results, filterProps, campusName, favoriteIds } = await loadExplore(await searchParams);
  const t = await getTranslations();
  return (
    <div className="space-y-3">
      <ExploreFilters {...filterProps} />
      {results.length ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
          <MapExplorer listings={results.map((r) => r.listing)} />
          <ul className="hidden h-[calc(100dvh-14rem)] min-h-[420px] space-y-4 overflow-y-auto p-1 lg:block" aria-label={t("nav.listings")}>
            {results.map((r) => (
              <li key={r.listing.id}>
                <ListingCard
                  listing={r.listing}
                  saved={favoriteIds.has(r.listing.id)}
                  fits={r.fit?.fits}
                  commute={r.commute && campusName ? { ...r.commute, campus: campusName } : null}
                />
              </li>
            ))}
          </ul>
          <CompareBar />
        </div>
      ) : (
        <p className="p-8 text-center">
          {t("explore.noResults")} {t("explore.noResultsHint")}
        </p>
      )}
    </div>
  );
}
