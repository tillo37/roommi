import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { CompareBar } from "@/components/listings/compare-bar";
import { ListingCard } from "@/components/listings/listing-card";
import { getRepository } from "@/lib/data";
import { dateText } from "@/lib/date-text";
import { mockTransitEstimate } from "@/lib/domain/geo";
import { homeIssues } from "@/lib/domain/lead";
import type { UiLocale } from "@/lib/domain/types";
import { universityName } from "@/lib/domain/universities";
import { localizeListings } from "@/lib/listings/localize";
import { sessionUserId } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("concierge");
  return { title: t("shortlistTitle"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

/** Homes the team picked for one person. Anyone with the link can open it, so it never names them. */
export default async function ShortlistPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const repo = await getRepository();
  const shortlist = await repo.getShortlist(token);
  if (!shortlist) notFound();
  const [t, locale, userId, campus] = await Promise.all([
    getTranslations(),
    getLocale(),
    sessionUserId(),
    repo.getUniversity(shortlist.universityId),
  ]);
  const [{ listings }, favorites] = await Promise.all([
    localizeListings(shortlist.listings, locale as UiLocale),
    userId ? repo.listFavoriteIds(userId) : Promise.resolve<string[]>([]),
  ]);
  const campusName = campus ? universityName(campus, locale) : "";
  const moveIn = dateText(locale, new Date(`${shortlist.moveIn}T00:00:00+09:00`), { year: "numeric", month: "short", day: "numeric" });
  return (
    <div className="space-y-6">
      <header className="space-y-2 pt-2">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-balance md:text-3xl">{t("concierge.shortlistTitle")}</h1>
        <p className="text-muted-foreground">
          {[campusName, `${t("leaseRequest.moveIn")} ${moveIn}`, t("leaseRequest.months", { months: shortlist.stayMonths })]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>
      {listings.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">{t("concierge.shortlistEmpty")}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing, i) => {
            const issues = homeIssues({ ...shortlist, budgetDeposit: Infinity, budgetMonthly: Infinity }, listing);
            return (
              <li key={listing.id}>
                <ListingCard
                  listing={listing}
                  saved={favorites.includes(listing.id)}
                  priority={i < 2}
                  commute={campus ? { ...mockTransitEstimate(listing, campus), campus: campusName } : null}
                  fits={issues.length === 0}
                />
              </li>
            );
          })}
        </ul>
      )}
      {campus && listings.length > 0 && <p className="text-xs text-muted-foreground">{t("explore.commuteDisclaimer")}</p>}
      <CompareBar />
    </div>
  );
}
