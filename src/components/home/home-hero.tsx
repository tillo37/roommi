import { BedDouble, BedSingle, Building2, CalendarDays, Footprints, GraduationCap, Hourglass, Languages, PiggyBank, Search, Sofa, Users } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { HERO_PHOTO, unsplashPage } from "@/lib/data/mock/stock-photos";
import { photoSrcSet, sizedPhoto } from "@/lib/photo-url";

export interface HeroCampus {
  id: string;
  name: string;
  city: string;
}

const CHIPS = [
  ["types=one_room", "studio", BedSingle],
  ["types=two_room", "twoRoom", BedDouble],
  ["types=officetel", "officetel", Building2],
  ["types=share_house", "shareHouse", Users],
  ["furnished=1", "furnished", Sofa],
  ["flags=lowDepositAvailable", "lowDeposit", PiggyBank],
] as const;

/** Photo hero with the campus search (a plain GET form — works without JavaScript) and category chips. */
export async function HomeHero({ campuses, campusId }: { campuses: HeroCampus[]; campusId: string | null }) {
  const t = await getTranslations("home");
  const cities = [...new Set(campuses.map((c) => c.city))];
  const field = "flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-3 py-1.5 text-foreground transition-colors focus-within:bg-muted hover:bg-muted/60";
  const label = "block text-[11px] font-semibold tracking-wide text-muted-foreground uppercase";
  return (
    <div className="space-y-5">
      <section aria-labelledby="hero-title" className="relative isolate -mx-4 overflow-hidden bg-neutral-900 sm:mx-0 sm:rounded-[2rem]">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote photo sized via srcset; LCP image */}
        <img
          src={sizedPhoto(HERO_PHOTO.src, 1600)}
          srcSet={photoSrcSet(HERO_PHOTO.src, [800, 1200, 1600, 2200])}
          sizes="(min-width: 1280px) 1280px, 100vw"
          alt=""
          fetchPriority="high"
          className="absolute inset-0 -z-20 size-full object-cover object-[50%_60%]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/60 to-black/30 md:bg-gradient-to-r md:from-black/75 md:via-black/35 md:to-transparent" />

        <div className="flex min-h-[540px] flex-col justify-end gap-6 px-5 pt-24 pb-5 md:min-h-[600px] md:justify-center md:px-12 md:py-14">
          <div className="max-w-2xl text-white">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur-md">
              <GraduationCap className="size-4" aria-hidden />
              {t("eyebrow")}
            </p>
            <h1 id="hero-title" className="font-heading text-[2.6rem] leading-[1.02] tracking-tight text-balance md:text-7xl">
              <span className="block font-extrabold">{t("titleLead")}</span>
              <span className="block font-light text-white/85">{t("titleTail")}</span>
            </h1>
            <p className="mt-4 max-w-lg text-base text-white/80 md:text-lg">{t("subtitle")}</p>
          </div>

          <form action="/" method="get" role="search" className="flex w-full max-w-4xl flex-col gap-1 rounded-2xl bg-card p-2 shadow-2xl ring-1 ring-black/5 md:flex-row md:items-center md:rounded-full md:p-2 md:pl-3">
            <label className={field}>
              <GraduationCap className="size-5 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className={label}>{t("university")}</span>
                <select name="campus" defaultValue={campusId ?? ""} className="h-6 w-full min-w-0 truncate bg-transparent text-sm font-semibold outline-none">
                  <option value="">{t("anyUniversity")}</option>
                  {cities.map((city) => (
                    <optgroup key={city} label={city}>
                      {campuses.filter((c) => c.city === city).map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </span>
            </label>
            <span aria-hidden className="hidden h-9 w-px bg-border md:block" />
            <label className={field}>
              <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className={label}>{t("moveIn")}</span>
                <input type="month" name="moveIn" className="h-6 w-full min-w-0 bg-transparent text-sm font-semibold outline-none" />
              </span>
            </label>
            <span aria-hidden className="hidden h-9 w-px bg-border md:block" />
            <label className={field}>
              <Hourglass className="size-5 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className={label}>{t("stay")}</span>
                <select name="stay" defaultValue="" className="h-6 w-full min-w-0 bg-transparent text-sm font-semibold outline-none">
                  <option value="">{t("anyStay")}</option>
                  <option value="semester">{t("staySemester")}</option>
                  <option value="year">{t("stayYear")}</option>
                  <option value="graduation">{t("stayGraduation")}</option>
                </select>
              </span>
            </label>
            <button type="submit" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-7 font-semibold text-primary-foreground transition-[filter,transform] hover:brightness-105 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98] md:h-14 md:rounded-full">
              <Search className="size-5" aria-hidden />
              {t("search")}
            </button>
          </form>
        </div>

        {/* Product proof, floating over the photo on wide screens. */}
        <ul aria-hidden className="pointer-events-none absolute top-14 right-10 hidden w-72 flex-col gap-3 lg:flex">
          <li className="flex items-center gap-3 self-end rounded-2xl bg-white/90 px-4 py-3 text-sm font-semibold text-neutral-900 shadow-xl backdrop-blur-md">
            <span className="grid size-9 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Footprints className="size-4.5" /></span>
            {t("proof.walk")}
          </li>
          <li className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 text-sm font-semibold text-neutral-900 shadow-xl backdrop-blur-md">
            <span className="grid size-9 place-items-center rounded-full bg-sky-100 text-sky-700"><Languages className="size-4.5" /></span>
            <span>
              <span className="block text-xs font-medium text-neutral-500">보증금</span>
              {t("proof.translated")}
            </span>
          </li>
          <li className="flex items-center gap-3 self-end rounded-2xl bg-white/90 px-4 py-3 text-sm font-semibold text-neutral-900 shadow-xl backdrop-blur-md">
            <span className="grid size-9 place-items-center rounded-full bg-amber-100 text-amber-700"><CalendarDays className="size-4.5" /></span>
            {t("proof.semester")}
          </li>
        </ul>

        <a
          href={unsplashPage(HERO_PHOTO.id)}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-3 right-4 text-[11px] text-white/60 hover:text-white md:top-auto md:bottom-3"
        >
          {t("heroCredit", { name: HERO_PHOTO.photographer ?? "Unsplash" })}
        </a>
      </section>

      <ul className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {CHIPS.map(([q, key, Icon]) => (
          <li key={key} className="shrink-0">
            <Link
              href={`/?${q}`}
              className="group flex h-full items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-sm font-semibold shadow-xs transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:hover:translate-y-0"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="whitespace-nowrap">{t(`chips.${key}`)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
