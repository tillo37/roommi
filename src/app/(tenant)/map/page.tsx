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
  const { results, filterProps } = await loadExplore(await searchParams);
  return (
    <div className="space-y-3">
      <ExploreFilters {...filterProps} />
      <MapExplorer listings={results.map((r) => r.listing)} />
    </div>
  );
}
