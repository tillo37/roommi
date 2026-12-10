import { CalendarDays, GraduationCap, Hourglass, Search } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

export interface HeroCampus {
  id: string;
  name: string;
  city: string;
}

const CHIPS = [
  ["types=one_room", "studio"],
  ["types=two_room", "twoRoom"],
  ["types=officetel", "officetel"],
  ["types=share_house", "shareHouse"],
  ["furnished=1", "furnished"],
  ["flags=lowDepositAvailable", "lowDeposit"],
] as const;

/** Hero search: a plain GET form to the explore page (works without JavaScript). */
export async function HomeHero({ campuses, campusId }: { campuses: HeroCampus[]; campusId: string | null }) {
  const t = await getTranslations("home");
  const cities = [...new Set(campuses.map((c) => c.city))];
  const field = "flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 focus-within:bg-muted/70";
  return (
    <section aria-labelledby="hero-title" className="relative isolate -mx-4 overflow-hidden px-4 pt-6 pb-4 sm:rounded-3xl md:mx-0 md:px-10 md:pt-12 md:pb-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_15%_10%,color-mix(in_oklch,var(--primary)_18%,transparent),transparent_70%),radial-gradient(45%_60%_at_90%_30%,color-mix(in_oklch,var(--primary)_10%,transparent),transparent_70%)]" />
      <h1 id="hero-title" className="max-w-2xl font-heading text-3xl leading-tight font-extrabold tracking-tight text-balance md:text-5xl">
        {t("title")}
      </h1>
      <p className="mt-2 max-w-xl text-base text-muted-foreground md:text-lg">{t("subtitle")}</p>

      <form action="/" method="get" role="search" className="mt-5 flex flex-col gap-1 rounded-2xl border bg-card p-2 shadow-lg md:flex-row md:items-center md:rounded-full">
        <label className={field}>
          <GraduationCap className="size-5 shrink-0 text-primary" aria-hidden />
          <span className="sr-only">{t("university")}</span>
          <select name="campus" defaultValue={campusId ?? ""} className="h-10 w-full min-w-0 truncate bg-transparent text-sm font-medium outline-none">
            <option value="">{t("anyUniversity")}</option>
            {cities.map((city) => (
              <optgroup key={city} label={city}>
                {campuses.filter((c) => c.city === city).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <span aria-hidden className="hidden h-8 w-px bg-border md:block" />
        <label className={field}>
          <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden />
          <span className="sr-only">{t("moveIn")}</span>
          <input type="month" name="moveIn" aria-label={t("moveIn")} className="h-10 w-full min-w-0 bg-transparent text-sm font-medium outline-none" />
        </label>
        <span aria-hidden className="hidden h-8 w-px bg-border md:block" />
        <label className={field}>
          <Hourglass className="size-5 shrink-0 text-primary" aria-hidden />
          <span className="sr-only">{t("stay")}</span>
          <select name="stay" defaultValue="" className="h-10 w-full min-w-0 bg-transparent text-sm font-medium outline-none">
            <option value="">{t("anyStay")}</option>
            <option value="semester">{t("staySemester")}</option>
            <option value="year">{t("stayYear")}</option>
            <option value="graduation">{t("stayGraduation")}</option>
          </select>
        </label>
        <button type="submit" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 md:rounded-full">
          <Search className="size-5" aria-hidden />
          {t("search")}
        </button>
      </form>

      <ul className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {CHIPS.map(([q, key]) => (
          <li key={key} className="shrink-0">
            <Link href={`/?${q}`} className="inline-flex h-10 items-center rounded-full border bg-background px-4 text-sm font-medium transition-colors hover:border-primary/50 hover:text-primary">
              {t(`chips.${key}`)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
