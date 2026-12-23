import { Sparkles } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { ConciergeBand } from "@/components/home/concierge-band";
import { HomeHero } from "@/components/home/home-hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { LandlordBand } from "@/components/home/landlord-band";
import { ListingRow } from "@/components/home/listing-row";
import { TakeoverRow } from "@/components/home/takeover-row";
import { SampleReviews, TrustSection } from "@/components/home/trust-and-reviews";
import { CompareBar } from "@/components/listings/compare-bar";
import { ExploreFilters } from "@/components/listings/explore-filters";
import { ListingCard } from "@/components/listings/listing-card";
import { buttonVariants } from "@/components/ui/button";
import { searchLink, type SearchParams } from "@/lib/explore-params";
import { loadExplore } from "@/lib/search/explore";
import { loadHomeRows } from "@/lib/search/home-rows";

export default async function ExplorePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;

  const t = await getTranslations();
  // Landing mode: no search yet → hero, how it works, curated rows, trust, reviews.
  if (Object.keys(sp).length === 0) {
    const { rows, campuses, campusId, favorites } = await loadHomeRows();
    return (
      <div className="space-y-14 md:space-y-20">
        <HomeHero campuses={campuses} campusId={campusId} />
        <HowItWorks />
        <TakeoverRow />
        {rows.map((row) => (
          <ListingRow
            key={row.key}
            title={row.key === "inha" && row.campusName ? t("home.rows.near", { campus: row.campusName }) : t(`home.rows.${row.key}`)}
            href={row.href}
            seeAll={t("home.seeAll")}
            prev={t("home.scrollPrev")}
            next={t("home.scrollNext")}
            items={row.items}
            favorites={favorites}
          />
        ))}
        <ConciergeBand />
        <TrustSection />
        <SampleReviews />
        <LandlordBand />
        <CompareBar />
      </div>
    );
  }
  const { results, favoriteIds: favorites, campusName, ctx, filterProps } = await loadExplore(sp);
  return (
    <div className="space-y-4">
      <header className="space-y-1 pt-1">
        <h1 className="font-heading text-2xl font-bold tracking-tight md:text-3xl">
          {campusName ? t("explore.nearCampus", { campus: campusName }) : t("explore.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("common.tagline")}</p>
      </header>

      <div className="flex flex-wrap gap-3 text-sm font-semibold text-primary">
        <Link href={searchLink("/map", sp)}>{t("nav.map")}</Link>
        <Link href={searchLink("/saved", sp)}>{t("explore.saved")}</Link>
        {campusName && !sp.commute && (
          <Link href={searchLink("/", { ...sp, commute: "30" })}>{t("explore.commuteMax", { minutes: 30 })}</Link>
        )}
      </div>
      <ExploreFilters {...filterProps} />

      <Link
        href="/assistant"
        className="flex items-center gap-3 spotlight glass relative rounded-2xl border p-3.5 text-sm font-medium transition-[scale] duration-200 ease-smooth active:scale-[0.99]"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-signal/15 text-signal">
          <Sparkles className="size-4.5" aria-hidden />
        </span>
        {t("explore.askAssistant")}
      </Link>

      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center">
          <p className="font-semibold">{t("explore.noResults")}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("explore.noResultsHint")}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <Link href={searchLink("/find", sp)} className={buttonVariants({ className: "h-11 px-5" })}>
              {t("concierge.title")}
            </Link>
            <Link href="/" className={buttonVariants({ variant: "outline", className: "h-11 px-5" })}>
              {t("common.reset")}
            </Link>
          </div>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((r, i) => (
            <li key={r.listing.id} className="rise" style={{ "--i": Math.min(i, 8) } as CSSProperties}>
              <ListingCard
                listing={r.listing}
                saved={favorites.has(r.listing.id)}
                priority={i < 2}
                commute={r.commute && campusName ? { ...r.commute, campus: campusName } : null}
                fits={r.fit?.fits ?? null}
              />
            </li>
          ))}
        </ul>
      )}
      {ctx.campus && <p className="text-xs text-muted-foreground">{t("explore.commuteDisclaimer")}</p>}
      <CompareBar />
    </div>
  );
}
