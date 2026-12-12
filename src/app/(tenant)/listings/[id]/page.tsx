import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  Cigarette,
  CalendarCheck,
  Clock,
  Footprints,
  GraduationCap,
  MapPin,
  MessageCircle,
  PawPrint,
  Ruler,
  TrainFront,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { startConversation } from "@/app/actions";
import { Term } from "@/components/common/term";
import { ChecklistCard } from "@/components/listings/checklist-card";
import { CompareToggle } from "@/components/listings/compare-toggle";
import { FavoriteButton } from "@/components/listings/favorite-button";
import { FlagBadges } from "@/components/listings/flag-badges";
import { PhotoGallery } from "@/components/listings/photo-gallery";
import { MoneyWithHint } from "@/components/listings/price";
import { LeaseRequestDialog } from "@/components/lease/lease-request-dialog";
import { ViewingRequestDialog } from "@/components/listings/viewing-request-dialog";
import { MapView } from "@/components/map/map-view";
import { VerifiedLandlordBadge } from "@/components/student/verified-badge";
import { Button } from "@/components/ui/button";
import { todayIso } from "@/lib/domain/rent";
import { getRepository } from "@/lib/data";
import { parseExploreParams, searchLink, type SearchParams } from "@/lib/explore-params";
import { formatWon, m2ToPyeong, monthlyTotal } from "@/lib/domain/money";
import { ROOM_TYPE_TERM } from "@/lib/domain/terms";
import type { UiLocale } from "@/lib/domain/types";
import { mockTransitEstimate } from "@/lib/domain/geo";
import { leaseFit } from "@/lib/domain/lease-fit";
import { universityName } from "@/lib/domain/universities";
import { localizeListings } from "@/lib/listings/localize";
import { getCurrentUser } from "@/lib/session";
import { getStudentContext } from "@/lib/student-context";

type Props = { searchParams: Promise<SearchParams>; params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await (await getRepository()).getListing(id);
  if (listing?.status !== "published") return { title: "Listing" };
  const { listings } = await localizeListings([listing], (await getLocale()) as UiLocale);
  return { title: listings[0].title };
}

function Fact({ icon, label, children }: { icon: ReactNode; label: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 rounded-2xl bg-muted/60 p-3">
      <dt className="contents">
        <span className="row-span-2 text-muted-foreground">{icon}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </dt>
      <dd className="col-start-2 truncate text-sm font-semibold">{children}</dd>
    </div>
  );
}

export default async function ListingPage({ params, searchParams }: Props) {
  const sp = await searchParams;
  const q = parseExploreParams(sp);
  const { id } = await params;
  const repo = await getRepository();
  const raw = await repo.getListing(id);
  const user = await getCurrentUser();
  if (!raw || (raw.status !== "published" && raw.ownerId !== user.id)) notFound();
  const localized = await localizeListings([raw], (await getLocale()) as UiLocale, { description: true });
  const listing = localized.listings[0];
  const textMeta = localized.meta.get(listing.id)!;
  const [owner, favoriteIds, ctx] = await Promise.all([
    repo.getProfile(listing.ownerId),
    repo.listFavoriteIds(user.id),
    getStudentContext(repo, user, { campusId: q.campusId, moveIn: q.filter.moveInBy, stayMonths: q.filter.stayMonths }),
  ]);
  const myRequests =
    user.role === "tenant"
      ? (await repo.listLeaseRequests(user.id)).filter((r) => r.tenantId === user.id && r.listingId === listing.id)
      : [];
  const pendingRequest = myRequests.some((r) => r.status === "pending");
  const t = await getTranslations();
  const locale = await getLocale();
  const showOriginalNote = !textMeta.descriptionTranslated;
  const commute = ctx.campus ? mockTransitEstimate(listing, ctx.campus) : null;
  const fit = ctx.window ? leaseFit(listing, ctx.window) : null;
  const fmtDate = (iso: string) => format.dateTime(new Date(`${iso}T00:00:00`), { month: "short", day: "numeric", year: "numeric" });
  const format = await getFormatter();
  const isJeonse = listing.monthlyRent === 0;
  const today = todayIso();
  const startChat = startConversation.bind(null, listing.id);
  const isOwner = listing.ownerId === user.id;

  return (
    <article className="mx-auto max-w-3xl space-y-5 pb-20">
      <div className="flex items-center justify-between">
        <Link
          href={searchLink(sp.from === "/map" || sp.from === "/saved" ? sp.from : "/", sp)}
          className="-ml-2 inline-flex h-11 items-center gap-1 rounded-full px-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-5" aria-hidden />
          {t("common.back")}
        </Link>
        <div className="flex items-center gap-2">
          <CompareToggle listingId={listing.id} />
          <FavoriteButton listingId={listing.id} initial={favoriteIds.includes(listing.id)} variant="plain" />
        </div>
      </div>

      <PhotoGallery photos={listing.photos} videoUrl={listing.videoUrl} title={listing.title} />

      <header className="space-y-2">
        <p className="text-sm font-semibold text-primary">
          <Term k={ROOM_TYPE_TERM[listing.roomType]}>{t(`roomType.${listing.roomType}`)}</Term> · {listing.areaLabel}
        </p>
        <h1 className="font-heading text-2xl leading-tight font-bold tracking-tight">{listing.title}</h1>
        <FlagBadges flags={listing.flags} />
        <ul className="flex flex-wrap gap-1.5 text-xs font-medium">
          {listing.furnished && <li className="rounded-full bg-muted px-2.5 py-1">{t("listing.furnished")}</li>}
          {listing.acceptsSemesterLease && <li className="rounded-full bg-muted px-2.5 py-1">{t("listing.semesterOk")}</li>}
          {listing.depositNegotiable && <li className="rounded-full bg-muted px-2.5 py-1">{t("listing.depositNegotiable")}</li>}
        </ul>
      </header>

      {(commute || fit) && (
        <section aria-labelledby="studies" className="space-y-2 rounded-3xl border border-primary/20 bg-accent/40 p-4">
          <h2 id="studies" className="flex items-center gap-2 text-sm font-bold">
            <GraduationCap className="size-4.5 text-primary" aria-hidden />
            {t("listing.forYourStudies")}
          </h2>
          {commute && ctx.campus && (
            <p className="flex items-center gap-2 text-sm">
              {commute.mode === "walk" ? (
                <Footprints className="size-4 text-primary" aria-hidden />
              ) : (
                <TrainFront className="size-4 text-primary" aria-hidden />
              )}
              {t(commute.mode === "walk" ? "listing.commuteWalk" : "listing.commuteTransit", {
                minutes: commute.minutes,
                campus: universityName(ctx.campus, locale),
              })}
            </p>
          )}
          {fit && (
            <div className="space-y-1 text-sm">
              {fit.fits && (
                <p className="flex items-center gap-2 font-semibold text-success">
                  <CalendarCheck className="size-4" aria-hidden />
                  {t("listing.fitOk", { months: fit.monthsNeeded, start: fmtDate(fit.leaseStart) })}
                </p>
              )}
              {fit.issues.map((issue) => (
                <p key={issue} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                  {t(`listing.fitIssues.${issue}`, {
                    date: fmtDate(listing.availableFrom),
                    months: issue === "min_lease_too_long" ? listing.minLeaseMonths : (listing.maxLeaseMonths ?? 0),
                  })}
                </p>
              ))}
            </div>
          )}
          {commute && <p className="text-xs text-muted-foreground">{t("explore.commuteDisclaimer")}</p>}
        </section>
      )}

      {/* Price card */}
      <section aria-label={t("common.monthlyTotal")} className="rounded-3xl border bg-card p-5 shadow-xs">
        <dl className="grid grid-cols-2 gap-4 [overflow-wrap:anywhere]">
          <div>
            <dt className="text-xs text-muted-foreground">
              {isJeonse ? <Term k="jeonse">전세</Term> : <Term k="deposit">보증금</Term>} · {t("common.deposit")}
            </dt>
            <dd className="font-heading text-xl font-bold">
              {listing.deposit === 0 ? t("common.noDeposit") : <MoneyWithHint krw={listing.deposit} />}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              <Term k="monthlyRent">월세</Term> · {t("common.rent")}
            </dt>
            <dd className="font-heading text-xl font-bold">{isJeonse ? "—" : <MoneyWithHint krw={listing.monthlyRent} />}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">
              <Term k="maintenanceFee">관리비</Term> · {t("common.maintenance")}
            </dt>
            <dd className="font-semibold">{formatWon(listing.maintenanceFee)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">{t("common.monthlyTotal")}</dt>
            <dd className="font-semibold text-primary">{formatWon(monthlyTotal(listing))}</dd>
          </div>
        </dl>
        {fit?.fits && (
          <p className="mt-4 flex flex-wrap justify-between gap-2 rounded-xl bg-accent p-3 font-semibold">
            <span>
              {t("common.monthlyTotal")} × {fit.monthsNeeded}
            </span>
            <span>{formatWon(monthlyTotal(listing) * fit.monthsNeeded)}</span>
          </p>
        )}
        <div className="mt-4 border-t pt-3">
          <p className="mb-1.5 text-xs text-muted-foreground">{t("listing.maintenanceIncludes")}</p>
          {listing.maintenanceIncludes.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {listing.maintenanceIncludes.map((inc) => (
                <li key={inc} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                  <Check className="size-3" aria-hidden />
                  {t(`includes.${inc}`)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">{t("listing.nothingIncluded")}</p>
          )}
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-success">
          <BadgeCheck className="size-4" aria-hidden />
          {t("listing.noBrokerFee")} (<Term k="brokerFee" />)
        </p>
      </section>

      {(listing.isSemiBasement || isJeonse) && (
        <div role="note" className="flex gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
          <div className="space-y-1">
            {listing.isSemiBasement && (
              <p>
                <Term k="semiBasement" />: {t("listing.semiBasementWarning")}
              </p>
            )}
            {isJeonse && (
              <p>
                <Term k="jeonse" />: {t("listing.jeonseWarning")}
              </p>
            )}
            <p className="text-xs text-muted-foreground">{t("common.notLegalAdvice")}</p>
          </div>
        </div>
      )}

      <section aria-labelledby="facts" className="space-y-3">
        <h2 id="facts" className="font-heading text-lg font-bold">
          {t("listing.keyFacts")}
        </h2>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Fact
            icon={<Ruler className="size-5" aria-hidden />}
            label={
              <>
                {t("listing.size")} (<Term k="pyeong">평</Term>)
              </>
            }
          >
            {t("common.sizeLabel", { m2: listing.sizeM2, pyeong: m2ToPyeong(listing.sizeM2) })}
          </Fact>
          <Fact icon={<Building2 className="size-5" aria-hidden />} label={t("listing.floorLabel")}>
            {listing.isSemiBasement ? t("common.basement") : `${t("common.floor", { floor: listing.floor })} / ${listing.totalFloors}`}
          </Fact>
          <Fact icon={<CalendarDays className="size-5" aria-hidden />} label={t("listing.available")}>
            {listing.availableFrom <= today
              ? t("common.availableNow")
              : format.dateTime(new Date(`${listing.availableFrom}T00:00:00`), { month: "short", day: "numeric", year: "numeric" })}
          </Fact>
          <Fact icon={<Clock className="size-5" aria-hidden />} label={t("listing.lease")}>
            {listing.maxLeaseMonths === null
              ? t("listing.leaseMonthsOpen", { min: listing.minLeaseMonths })
              : t("listing.leaseMonthsRange", { min: listing.minLeaseMonths, max: listing.maxLeaseMonths })}
          </Fact>
        </dl>
      </section>

      <section aria-labelledby="about" className="space-y-2">
        <h2 id="about" className="font-heading text-lg font-bold">
          {t("listing.about")}
        </h2>
        {showOriginalNote && (
          <p className="text-xs text-muted-foreground">{t("listing.originalLanguage", { language: t(`languages.${textMeta.source}`) })}</p>
        )}
        <p lang={showOriginalNote ? textMeta.source : undefined} className="leading-relaxed whitespace-pre-line text-foreground/90">
          {listing.description}
        </p>
      </section>

      <ChecklistCard checklist={listing.checklist} />

      <section aria-labelledby="options" className="space-y-3">
        <h2 id="options" className="font-heading text-lg font-bold">
          {t("listing.options")}
        </h2>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {listing.options.map((o) => (
            <li key={o} className="flex items-center gap-2 text-sm">
              <Check className="size-4 text-success" aria-hidden />
              {t(`options.${o}`)}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="rules" className="space-y-3">
        <h2 id="rules" className="font-heading text-lg font-bold">
          {t("listing.rules")}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <p className="flex items-center gap-2 rounded-2xl bg-muted/60 p-3 text-sm">
            <PawPrint className="size-5 text-muted-foreground" aria-hidden />
            {t("listing.pets")}: <strong>{listing.petsAllowed ? t("listing.allowed") : t("listing.notAllowed")}</strong>
          </p>
          <p className="flex items-center gap-2 rounded-2xl bg-muted/60 p-3 text-sm">
            <Cigarette className="size-5 text-muted-foreground" aria-hidden />
            {t("listing.smoking")}: <strong>{listing.smokingAllowed ? t("listing.allowed") : t("listing.notAllowed")}</strong>
          </p>
        </div>
      </section>

      <section aria-labelledby="location" className="space-y-3">
        <h2 id="location" className="font-heading text-lg font-bold">
          {t("listing.location")}
        </h2>
        <p className="flex items-start gap-2 text-sm">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span>
            <span className="block">{listing.addressKo}</span>
            <span className="text-muted-foreground">{listing.areaLabel}</span>
          </span>
        </p>
        <div className="h-56 overflow-hidden rounded-3xl border">
          <MapView
            className="size-full"
            center={{ lat: listing.lat, lng: listing.lng }}
            zoom={15}
            interactive={false}
            markers={[
              {
                id: listing.id,
                lat: listing.lat,
                lng: listing.lng,
                label: isJeonse ? "전세" : `${formatWon(listing.monthlyRent)}`,
                title: listing.title,
              },
            ]}
            selectedId={listing.id}
          />
        </div>
      </section>

      {owner && (
        <section aria-labelledby="landlord" className="flex items-center gap-4 rounded-3xl border bg-card p-5">
          <span
            aria-hidden
            className="grid size-12 shrink-0 place-items-center rounded-full text-lg font-bold text-white"
            style={{ backgroundColor: owner.avatarColor }}
          >
            {owner.displayName.slice(0, 1)}
          </span>
          <div className="min-w-0 flex-1">
            <p id="landlord" className="text-xs text-muted-foreground">
              {t("listing.landlord")}
            </p>
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {owner.displayName}
              {listing.landlordVerified && <VerifiedLandlordBadge />}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("listing.speaks", { languages: listing.landlordLanguages.map((l) => t(`languages.${l}`)).join(", ") })}
              {owner.phoneVerified && <> · {t("listing.verified")}</>}
            </p>
          </div>
        </section>
      )}

      {/* Sticky action bar (thumb zone) */}
      {!isOwner && user.role === "tenant" && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t bg-background/95 p-3 backdrop-blur md:bottom-0">
          <div className="mx-auto flex max-w-3xl gap-2 [&>button]:min-w-0 [&>button]:h-auto [&>button]:whitespace-normal [&>button]:text-sm [&>button]:leading-tight [&>button]:[overflow-wrap:anywhere] max-sm:[&>button>svg]:hidden">
            <form action={startChat}>
              <Button
                type="submit"
                variant="outline"
                size="icon"
                aria-label={t("listing.chat")}
                title={t("listing.chat")}
                className="size-12 rounded-xl"
              >
                <MessageCircle aria-hidden />
              </Button>
            </form>
            <ViewingRequestDialog listingId={listing.id} triggerVariant="outline" triggerClassName="flex-1 px-2" />
            {user.role === "tenant" && (
              <LeaseRequestDialog
                listingId={listing.id}
                limits={{
                  minLeaseMonths: listing.minLeaseMonths,
                  maxLeaseMonths: listing.maxLeaseMonths,
                  acceptsSemesterLease: listing.acceptsSemesterLease,
                }}
                defaultMoveIn={fit?.leaseStart ?? (listing.availableFrom > today ? listing.availableFrom : today)}
                defaultTerm={
                  sp.stay === "year"
                    ? "year"
                    : sp.stay === "semester"
                      ? "semester"
                      : sp.stay === "graduation"
                        ? "until_graduation"
                        : undefined
                }
                programEnd={ctx.student?.programEnd ?? null}
                hasStudentProfile={ctx.student !== null}
                pendingRequest={pendingRequest}
                triggerClassName="flex-1 px-2"
              />
            )}
          </div>
        </div>
      )}
    </article>
  );
}
