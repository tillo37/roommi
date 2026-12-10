import { BadgeCheck, Building2, CalendarCheck, Footprints, MapPin, Ruler, TrainFront } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { m2ToPyeong } from "@/lib/domain/money";
import type { Listing } from "@/lib/domain/types";
import { CompareToggle } from "./compare-toggle";
import { FavoriteButton } from "./favorite-button";
import { FlagBadges } from "./flag-badges";
import { PriceHeadline, PriceSub } from "./price";

export interface CardCommute {
  minutes: number;
  mode: "walk" | "transit";
  campus: string;
}

export function ListingCard({
  listing,
  saved,
  priority,
  commute,
  fits,
}: {
  listing: Listing;
  saved: boolean;
  priority?: boolean;
  /** Commute to the student's campus (campus-first search). */
  commute?: CardCommute | null;
  /** Whether the lease fits the student's program dates; null = unknown (no profile). */
  fits?: boolean | null;
}) {
  const t = useTranslations();
  const cover = listing.photos[0];
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-[box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Link href={`/listings/${listing.id}`} tabIndex={-1} aria-hidden>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element -- SVG placeholders; Supabase Storage URLs later
            <img
              src={cover.url}
              alt=""
              loading={priority ? "eager" : "lazy"}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}
        </Link>
        <span className="absolute top-3 left-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur">
          {t(`roomType.${listing.roomType}`)}
        </span>
        <FavoriteButton listingId={listing.id} initial={saved} className="absolute top-2 right-2 z-10" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="relative z-10 flex flex-col gap-1">
          <PriceHeadline listing={listing} />
          <PriceSub listing={listing} />
        </div>
        {(commute || fits) && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
            {commute && (
              <span className="inline-flex items-center gap-1 text-primary">
                {commute.mode === "walk" ? <Footprints className="size-3.5" aria-hidden /> : <TrainFront className="size-3.5" aria-hidden />}
                {t(commute.mode === "walk" ? "listing.commuteWalk" : "listing.commuteTransit", { minutes: commute.minutes, campus: commute.campus })}
              </span>
            )}
            {fits && (
              <span className="inline-flex items-center gap-1 text-success">
                <CalendarCheck className="size-3.5" aria-hidden />
                {t("listing.fitsDates")}
              </span>
            )}
          </p>
        )}
        <h3 className="line-clamp-1 text-[15px] leading-snug font-semibold">
          <Link href={`/listings/${listing.id}`} className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:underline">
            {listing.title}
          </Link>
        </h3>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden />
            {listing.areaLabel}
          </span>
          <span className="inline-flex items-center gap-1">
            <Ruler className="size-3.5" aria-hidden />
            {t("common.sizeLabel", { m2: listing.sizeM2, pyeong: m2ToPyeong(listing.sizeM2) })}
          </span>
          <span className="inline-flex items-center gap-1">
            <Building2 className="size-3.5" aria-hidden />
            {listing.isSemiBasement ? t("common.basement") : t("common.floor", { floor: listing.floor })}
          </span>
        </p>
        <ul className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
          {listing.landlordVerified && (
            <li className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-success">
              <BadgeCheck className="size-3" aria-hidden />
              {t("listing.verifiedLandlord")}
            </li>
          )}
          {listing.furnished && <li className="rounded-full bg-muted px-2 py-0.5">{t("listing.furnished")}</li>}
          {listing.acceptsSemesterLease && <li className="rounded-full bg-accent px-2 py-0.5 text-accent-foreground">{t("listing.semesterOk")}</li>}
        </ul>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <FlagBadges flags={listing.flags} max={1} />
          <CompareToggle listingId={listing.id} className="relative z-10 shrink-0" />
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="aspect-[4/3] animate-pulse bg-muted" />
      <div className="space-y-3 p-4">
        <div className="h-6 w-32 animate-pulse rounded bg-muted" />
        <div className="h-4 w-48 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
