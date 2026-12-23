import { CalendarRange, MapPin } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { CommuteLine } from "@/components/listings/commute-line";
import { dateText } from "@/lib/date-text";
import { formatWon } from "@/lib/domain/money";
import { photoSrcSet, sizedPhoto } from "@/lib/photo-url";
import type { TakeoverItem } from "@/lib/search/takeovers";

export function TakeoverCard({ offer, commute }: TakeoverItem) {
  const t = useTranslations();
  const locale = useLocale();
  const { listing } = offer;
  const cover = offer.photoUrls[0] ?? listing.photos[0]?.url;
  const day = (iso: string) => dateText(locale, new Date(`${iso}T00:00:00+09:00`), { year: "numeric", month: "short", day: "numeric" });
  return (
    <article className="spotlight group relative flex h-full flex-col rounded-[1.75rem] bg-card p-2 ring-1 ring-foreground/8 transition-[box-shadow,translate] duration-500 ease-smooth hover:-translate-y-1.5 hover:shadow-[0_28px_56px_-20px_rgb(0_0_0/0.35)] motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-muted">
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element -- remote stock photos / storage URLs, sized via srcset
          <img
            src={sizedPhoto(cover, 640)}
            srcSet={photoSrcSet(cover, [400, 640, 960])}
            sizes="(min-width: 1280px) 24vw, (min-width: 640px) 45vw, 80vw"
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-[900ms] ease-smooth group-hover:scale-[1.06] motion-reduce:transition-none"
          />
        )}
        <span className="absolute top-3 left-3 rounded-full bg-background/90 px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur">
          {t(`roomType.${listing.roomType}`)}
        </span>
        <span className="absolute bottom-3 left-3 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
          {t("takeover.monthsLeft", { months: offer.months })}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 px-2.5 pt-3 pb-2">
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-sm text-muted-foreground">{t("common.monthlyTotal")}</span>
          <span className="font-heading text-lg font-bold tabular-nums">{formatWon(offer.monthlyRent + offer.maintenanceFee)}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {t("common.deposit")} <span className="text-foreground tabular-nums">{formatWon(offer.deposit)}</span>
        </p>
        {commute && (
          <CommuteLine
            minutes={commute.minutes}
            mode={commute.mode}
            label={t(commute.mode === "walk" ? "listing.commuteWalk" : "listing.commuteTransit", { ...commute })}
          />
        )}
        <h3 className="line-clamp-2 text-[15px] leading-snug font-semibold">
          <Link href={`/takeovers/${offer.id}`} className="outline-none after:absolute after:inset-0 focus-visible:underline">
            {listing.title}
          </Link>
        </h3>
        <p className="mt-auto space-y-1 border-t border-dashed pt-2.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CalendarRange className="size-3.5 shrink-0" aria-hidden />
            {t("leaseRequest.period", { start: day(offer.handover), end: day(offer.endDate) })}
          </span>
          <span className="flex items-center gap-1">
            <MapPin className="size-3.5 shrink-0" aria-hidden />
            {listing.areaLabel}
          </span>
        </p>
      </div>
    </article>
  );
}
