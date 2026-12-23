import { Building2, CalendarRange, ChevronLeft, GraduationCap, MapPin, Ruler } from "lucide-react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { ChecklistCard } from "@/components/listings/checklist-card";
import { CommuteLine } from "@/components/listings/commute-line";
import { PhotoGallery } from "@/components/listings/photo-gallery";
import { ClaimTakeover } from "@/components/takeover/takeover-controls";
import { buttonVariants } from "@/components/ui/button";
import { getRepository } from "@/lib/data";
import { dateText } from "@/lib/date-text";
import { mockTransitEstimate } from "@/lib/domain/geo";
import { formatWon, m2ToPyeong } from "@/lib/domain/money";
import type { UiLocale } from "@/lib/domain/types";
import { universityName } from "@/lib/domain/universities";
import { localizeListings } from "@/lib/listings/localize";
import { getCurrentUser } from "@/lib/session";
import { getStudentContext } from "@/lib/student-context";

export async function generateMetadata() {
  const t = await getTranslations("takeover");
  return { title: t("title") };
}

export default async function TakeoverPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [repo, user, locale, t] = [await getRepository(), await getCurrentUser(), (await getLocale()) as UiLocale, await getTranslations()];
  const offer = (await repo.listTakeovers(user.id)).find((o) => o.id === id);
  if (!offer) notFound();
  const [{ listings, meta }, { campus, student }, requests] = await Promise.all([
    localizeListings([offer.listing], locale, { description: true }),
    getStudentContext(repo, user),
    repo.listLeaseRequests(user.id),
  ]);
  const listing = listings[0];
  const text = meta.get(listing.id);
  // Newest first, so a request sent again after withdrawing one counts.
  const request = requests.find((r) => r.takeoverId === offer.id && r.tenantId === user.id && r.status !== "withdrawn");
  const commute = campus ? mockTransitEstimate(listing, campus) : null;
  const day = (iso: string) => dateText(locale, new Date(`${iso}T00:00:00+09:00`), { year: "numeric", month: "short", day: "numeric" });
  const monthly = offer.monthlyRent + offer.maintenanceFee;
  const photos = [...offer.photoUrls.map((url, i) => ({ id: `now-${i}`, url, position: i })), ...listing.photos];
  const panel = "space-y-3 rounded-3xl border bg-card p-5";

  return (
    <article className="mx-auto max-w-3xl space-y-5 pb-20">
      <Link
        href="/takeovers"
        className="-ml-2 inline-flex h-11 items-center gap-1 rounded-full px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-5" aria-hidden />
        {t("takeover.title")}
      </Link>
      <PhotoGallery photos={photos} title={listing.title} />
      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">
          {t(`roomType.${listing.roomType}`)} · {t("takeover.monthsLeft", { months: offer.months })}
        </p>
        <h1 className="font-heading text-2xl leading-tight font-bold tracking-tight text-balance">{listing.title}</h1>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden />
            {listing.areaLabel}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Ruler className="size-4" aria-hidden />
            {t("common.sizeLabel", { m2: listing.sizeM2, pyeong: m2ToPyeong(listing.sizeM2) })}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Building2 className="size-4" aria-hidden />
            {listing.isSemiBasement ? t("common.basement") : t("common.floor", { floor: listing.floor })}
          </li>
        </ul>
      </header>

      <section aria-labelledby="terms" className={panel}>
        <h2 id="terms" className="flex items-center gap-2 font-heading text-lg font-bold">
          <CalendarRange className="size-5 text-signal" aria-hidden />
          {t("leaseRequest.period", { start: day(offer.handover), end: day(offer.endDate) })}
        </h2>
        <dl className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-4 [overflow-wrap:anywhere] tabular-nums">
          {[
            [t("common.deposit"), formatWon(offer.deposit)],
            [t("common.rent"), formatWon(offer.monthlyRent)],
            [t("common.maintenance"), formatWon(offer.maintenanceFee)],
            [t("common.monthlyTotal"), formatWon(monthly)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-heading text-lg font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="flex flex-wrap justify-between gap-2 rounded-xl bg-accent p-3 font-semibold tabular-nums">
          <span>
            {t("common.monthlyTotal")} × {offer.months}
          </span>
          <span>{formatWon(monthly * offer.months)}</span>
        </p>
        <p className="text-sm text-pretty text-muted-foreground">{t("takeover.terms")}</p>
      </section>

      {commute && campus && (
        <section aria-label={t("listing.forYourStudies")} className="space-y-3 rounded-3xl border border-signal/25 bg-signal/5 p-5">
          <CommuteLine
            minutes={commute.minutes}
            mode={commute.mode}
            label={t(commute.mode === "walk" ? "listing.commuteWalk" : "listing.commuteTransit", {
              minutes: commute.minutes,
              campus: universityName(campus, locale),
            })}
          />
          <p className="text-xs text-muted-foreground">{t("explore.commuteDisclaimer")}</p>
        </section>
      )}

      {offer.note && (
        <section aria-labelledby="note" className={panel}>
          <h2 id="note" className="font-heading text-lg font-bold">
            {t("takeover.fromTenant")}
          </h2>
          <p className="leading-relaxed whitespace-pre-line">{offer.note}</p>
        </section>
      )}

      <section aria-labelledby="about" className="space-y-2">
        <h2 id="about" className="font-heading text-lg font-bold">
          {t("listing.about")}
        </h2>
        <p lang={text?.descriptionTranslated ? undefined : text?.source} className="leading-relaxed whitespace-pre-line">
          {listing.description}
        </p>
        <p className="text-sm text-muted-foreground">{t("takeover.addressHidden")}</p>
      </section>
      <ChecklistCard checklist={listing.checklist} />

      <section aria-labelledby="claim" className={panel}>
        <h2 id="claim" className="font-heading text-lg font-bold">
          {offer.mine ? t("takeover.mine") : t("takeover.claim")}
        </h2>
        {request ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-medium">{t(`leaseRequest.status.${request.status}`)}</p>
            <Link href="/leases" className={buttonVariants({ variant: "outline", className: "h-11 px-5" })}>
              {t("leaseRequest.myRequests")}
            </Link>
          </div>
        ) : offer.status !== "open" ? (
          <p>{t("takeover.closed")}</p>
        ) : offer.mine ? (
          <Link href="/leases" className={buttonVariants({ variant: "outline", className: "h-11 px-5" })}>
            {t("lease.myLeases")}
          </Link>
        ) : user.role !== "tenant" ? (
          <p className="text-muted-foreground">{t("takeover.studentsOnly")}</p>
        ) : student ? (
          <ClaimTakeover id={offer.id} />
        ) : (
          <Link href="/profile/student" className="flex items-center gap-3 rounded-xl bg-accent/60 p-3 text-sm font-medium">
            <GraduationCap className="size-5 text-primary" aria-hidden />
            {t("student.completeCta")}
          </Link>
        )}
        <p className="text-xs text-pretty text-muted-foreground">{t("takeover.legalNote")}</p>
      </section>
    </article>
  );
}
