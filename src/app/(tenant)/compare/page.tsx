import { SearchLink as Link } from "@/components/listings/search-link";
import { parseExploreParams, type SearchParams } from "@/lib/explore-params";
import { getCurrentUser } from "@/lib/session";
import { getStudentContext } from "@/lib/student-context";
import { mockTransitEstimate } from "@/lib/domain/geo";
import { leaseFit } from "@/lib/domain/lease-fit";
import { universityName } from "@/lib/domain/universities";
import { sizedPhoto } from "@/lib/photo-url";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { CompareFromStore, CompareRemove } from "@/components/listings/compare-remove";
import { getRepository } from "@/lib/data";
import { formatWon, m2ToPyeong, monthlyTotal } from "@/lib/domain/money";
import type { Listing, UiLocale } from "@/lib/domain/types";
import { localizeListings } from "@/lib/listings/localize";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getTranslations("compare");
  return { title: t("title") };
}

export default async function ComparePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const raw = typeof sp.ids === "string" ? sp.ids : "";
  const q = parseExploreParams(sp);
  const repo = await getRepository();
  const { campus, window } = await getStudentContext(repo, await getCurrentUser(), {
    campusId: q.campusId,
    moveIn: q.filter.moveInBy,
    stayMonths: q.filter.stayMonths,
  });
  const ids = (raw ?? "").split(",").filter(Boolean).slice(0, 3);
  const { listings } = await localizeListings(
    (await repo.getListingsByIds(ids)).filter((l) => l.status === "published"),
    (await getLocale()) as UiLocale,
  );
  const t = await getTranslations();
  const format = await getFormatter();

  if (listings.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="font-heading text-2xl font-bold">{t("compare.title")}</h1>
        <p className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">{t("compare.empty")}</p>
        <CompareFromStore />
      </div>
    );
  }

  /** Mark the lowest (or highest) numeric value in a row. */
  const best = (values: number[], dir: "min" | "max") => {
    const target = dir === "min" ? Math.min(...values) : Math.max(...values);
    return values.map((v) => listings.length > 1 && v === target);
  };

  type RowDef = { label: string; cells: ReactNode[]; highlight?: boolean[] };
  const rows: RowDef[] = [
    { label: t("compare.rowType"), cells: listings.map((l) => t(`roomType.${l.roomType}`)) },
    {
      label: t("compare.rowDeposit"),
      cells: listings.map((l) => `${formatWon(l.deposit)}`),
      highlight: best(
        listings.map((l) => l.deposit),
        "min",
      ),
    },
    {
      label: t("compare.rowRent"),
      cells: listings.map((l) => (l.monthlyRent ? `${formatWon(l.monthlyRent)}` : t("common.jeonse"))),
      highlight: best(
        listings.map((l) => l.monthlyRent),
        "min",
      ),
    },
    {
      label: t("compare.rowMaintenance"),
      cells: listings.map((l) => `${formatWon(l.maintenanceFee)}`),
      highlight: best(
        listings.map((l) => l.maintenanceFee),
        "min",
      ),
    },
    {
      label: t("compare.rowTotal"),
      cells: listings.map((l) => `${formatWon(monthlyTotal(l))}`),
      highlight: best(listings.map(monthlyTotal), "min"),
    },
    {
      label: t("compare.rowSize"),
      cells: listings.map((l) => `${l.sizeM2}㎡ · ${m2ToPyeong(l.sizeM2)}평`),
      highlight: best(
        listings.map((l) => l.sizeM2),
        "max",
      ),
    },
    {
      label: t("compare.rowFloor"),
      cells: listings.map((l) => (l.isSemiBasement ? t("common.basement") : t("common.floor", { floor: l.floor }))),
    },
    {
      label: t("compare.rowAvailable"),
      cells: listings.map((l) => format.dateTime(new Date(`${l.availableFrom}T00:00:00`), { month: "short", day: "numeric" })),
    },
    {
      label: t("compare.rowMinLease"),
      cells: listings.map((l) => t("common.minLease", { months: l.minLeaseMonths })),
      highlight: best(
        listings.map((l) => l.minLeaseMonths),
        "min",
      ),
    },
    {
      label: t("compare.rowSunlight"),
      cells: listings.map((l) =>
        l.checklist ? t("listing.facing", { dir: t(`listing.direction.${l.checklist.sunlightDirection}`) }) : "—",
      ),
    },
    {
      label: t("compare.rowStation"),
      cells: listings.map((l) => (l.checklist ? t("listing.walkMin", { min: l.checklist.walkMinutesToStation }) : "—")),
      highlight: best(
        listings.map((l) => l.checklist?.walkMinutesToStation ?? 99),
        "min",
      ),
    },
    { label: t("compare.rowNoise"), cells: listings.map((l) => (l.checklist ? t(`listing.level.${l.checklist.noiseLevel}`) : "—")) },
    { label: t("compare.rowFlags"), cells: listings.map((l) => (l.flags.length ? l.flags.map((f) => t(`flags.${f}`)).join(", ") : "—")) },
    {
      label: t("compare.rowOptions"),
      cells: listings.map((l) => l.options.length),
      highlight: best(
        listings.map((l) => l.options.length),
        "max",
      ),
    },
  ];

  if (window && q.filter.stayMonths) {
    const months = q.filter.stayMonths;
    rows.unshift({
      label: t("common.monthlyTotal") + " × " + months,
      cells: listings.map((l) => (leaseFit(l, window).fits ? formatWon(monthlyTotal(l) * months) : "—")),
    });
  }
  if (window)
    rows.unshift({
      label: t("leaseRequest.dates"),
      cells: listings.map((l) => (leaseFit(l, window).fits ? leaseFit(l, window).leaseStart + " – " + window.programEnd : "—")),
    });
  if (campus) {
    const times = listings.map((l) => mockTransitEstimate(l, campus).minutes);
    rows.unshift({ label: universityName(campus, await getLocale()), cells: times.map((m) => m + " min"), highlight: best(times, "min") });
  }
  return (
    <div className="space-y-4">
      <h1 className="font-heading text-2xl font-bold">{t("compare.title")}</h1>
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{t("compare.title")}</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-28 bg-background" />
              {listings.map((l: Listing) => (
                <th key={l.id} scope="col" className="p-1.5 align-top font-normal">
                  <div className="relative overflow-hidden rounded-2xl border bg-card text-left">
                    {/* eslint-disable-next-line @next/next/no-img-element -- generated SVG placeholders */}
                    <img src={sizedPhoto(l.photos[0]?.url ?? "", 640)} alt="" className="aspect-[4/3] w-full object-cover" />
                    <div className="absolute top-2 right-2">
                      <CompareRemove listingId={l.id} remaining={listings.filter((x) => x.id !== l.id).map((x) => x.id)} />
                    </div>
                    <Link href={`/listings/${l.id}`} className="line-clamp-2 block p-2.5 text-sm font-semibold hover:underline">
                      {l.title}
                    </Link>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-b bg-background py-3 pr-2 text-left text-xs font-medium text-muted-foreground"
                >
                  {row.label}
                </th>
                {row.cells.map((cell, i) => (
                  <td key={i} className={cn("border-b px-2.5 py-3", row.highlight?.[i] && "font-semibold text-success")}>
                    {cell}
                    {row.highlight?.[i] && <span className="sr-only"> ({t("compare.best")})</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
