import { getLocale, getTranslations } from "next-intl/server";
import { FindHomeForm } from "@/components/concierge/find-home-form";
import { isConnected } from "@/lib/backend";
import { getRepository } from "@/lib/data";
import { nextSemesterStart } from "@/lib/domain/lease-fit";
import { todayIso } from "@/lib/domain/rent";
import { universityName } from "@/lib/domain/universities";
import { parseExploreParams, type SearchParams } from "@/lib/explore-params";

export async function generateMetadata() {
  const t = await getTranslations("concierge");
  return { title: t("title"), description: t("subtitle") };
}

/** Public, also in connected mode: see the middleware. Starts from the visitor's search, if there is one. */
export default async function FindPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const [sp, repo, locale, t] = [await searchParams, await getRepository(), await getLocale(), await getTranslations("concierge")];
  const universities = await repo.listUniversities();
  const { campusId, filter } = parseExploreParams(sp);
  const today = todayIso();
  const manwon = (krw: number | undefined, fallback: string) => (krw ? String(krw / 10_000) : fallback);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-2 pt-2">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-balance md:text-3xl">{t("title")}</h1>
        <p className="text-pretty text-muted-foreground">{t("subtitle")}</p>
      </header>
      <FindHomeForm
        demo={!isConnected}
        today={today}
        universities={universities.map((u) => ({ id: u.id, name: universityName(u, locale), city: u.city }))}
        defaults={{
          universityId: universities.find((u) => u.id === campusId)?.id ?? "inha",
          moveIn: filter.moveInBy && filter.moveInBy >= today ? filter.moveInBy : nextSemesterStart(today),
          stayMonths: filter.stayMonths ?? 6,
          deposit: manwon(filter.maxDeposit, "500"),
          monthly: manwon(filter.maxMonthlyRent, "50"),
        }}
      />
    </div>
  );
}
