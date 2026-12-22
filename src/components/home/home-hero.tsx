import {
  BedDouble,
  BedSingle,
  Building2,
  CalendarDays,
  Footprints,
  GraduationCap,
  Hourglass,
  House,
  Languages,
  PiggyBank,
  Search,
  Sofa,
  Users,
} from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { HERO_PHOTO, unsplashPage } from "@/lib/data/mock/stock-photos";
import { HeroScene } from "./hero-scene";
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
  const field =
    "flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-3 py-1.5 transition-colors duration-200 focus-within:bg-white/10 hover:bg-white/5";
  const label = "block text-[11px] font-semibold tracking-wide text-white/60 uppercase";
  return (
    <div className="space-y-5">
      <HeroScene className="group/hero relative isolate -mx-4 -mt-4 overflow-hidden bg-night text-white sm:mx-0 sm:mt-0 sm:rounded-[2rem]">
        <div
          aria-hidden
          className="absolute top-0 right-0 -z-20 h-[27rem] w-full md:h-full mask-[linear-gradient(to_bottom,black_40%,transparent)] md:w-[64%] md:mask-[linear-gradient(to_right,transparent,black_38%)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- remote photo sized via srcset; LCP image */}
          <img
            src={sizedPhoto(HERO_PHOTO.src, 1200)}
            srcSet={photoSrcSet(HERO_PHOTO.src, [800, 1200, 1600, 2000])}
            sizes="(min-width: 1280px) 820px, (min-width: 768px) 64vw, 100vw"
            alt=""
            fetchPriority="high"
            className="size-full scale-105 object-cover object-[50%_58%] transition-transform duration-700 ease-smooth md:object-[50%_62%]"
            style={{ translate: "calc(var(--px, 0) * -8px) calc(var(--py, 0) * -5px)" }}
          />
        </div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-night from-45% via-night/60 via-65% to-transparent to-80% md:hidden"
        />
        <HeroRoute walk={t("proof.walk")} semester={t("proof.semester")} translated={t("proof.translated")} />

        <div className="flex min-h-[600px] flex-col justify-end gap-7 px-5 pt-44 pb-6 md:min-h-[640px] md:justify-center md:px-12 md:py-14">
          <div className="max-w-xl">
            <p className="rise mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide backdrop-blur-md">
              <GraduationCap className="size-4" aria-hidden />
              {t("eyebrow")}
            </p>
            <h1
              id="hero-title"
              className="font-heading text-[2rem] leading-[1.12] tracking-[-0.04em] text-balance break-words md:text-[3.35rem]"
            >
              <span className="rise block font-bold [--i:1]">{t("titleLead")}</span>
              <span className="rise block bg-gradient-to-r from-[oklch(0.78_0.16_38)] to-[oklch(0.86_0.12_200)] bg-clip-text pb-[0.12em] font-light text-transparent [--i:2]">
                {t("titleTail")}
              </span>
            </h1>
            <p className="rise mt-4 max-w-md text-base text-pretty text-white/75 [--i:3] md:text-lg">{t("subtitle")}</p>
          </div>

          <form
            action="/"
            method="get"
            role="search"
            className="dark scheme-dark rise flex w-full max-w-4xl flex-col gap-1 rounded-3xl border border-white/15 bg-night/60 p-2 text-white shadow-[0_24px_60px_-20px_rgb(0_0_0/0.8)] backdrop-blur-2xl transition-[border-color] duration-300 [--i:4] focus-within:border-white/35 md:flex-row md:items-center md:rounded-full md:pl-3"
          >
            <label className={field}>
              <GraduationCap className="size-5 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className={label}>{t("university")}</span>
                <select
                  name="campus"
                  defaultValue={campusId ?? ""}
                  className="h-6 w-full min-w-0 truncate bg-transparent text-sm font-semibold outline-none"
                >
                  <option value="">{t("anyUniversity")}</option>
                  {cities.map((city) => (
                    <optgroup key={city} label={city}>
                      {campuses
                        .filter((c) => c.city === city)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </span>
            </label>
            <span aria-hidden className="hidden h-9 w-px bg-white/15 md:block" />
            <label className={field}>
              <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className={label}>{t("moveIn")}</span>
                <input type="month" name="moveIn" className="h-6 w-full min-w-0 bg-transparent text-sm font-semibold outline-none" />
              </span>
            </label>
            <span aria-hidden className="hidden h-9 w-px bg-white/15 md:block" />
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
            <button
              type="submit"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-primary px-7 font-semibold text-primary-foreground shadow-[0_8px_32px_-8px_var(--glow)] transition-[box-shadow,scale] duration-200 ease-smooth outline-none hover:shadow-[0_8px_44px_-4px_var(--glow)] focus-visible:ring-3 focus-visible:ring-white/60 active:scale-[0.97] md:h-14 md:rounded-full"
            >
              <Search className="size-5" aria-hidden />
              {t("search")}
            </button>
          </form>
        </div>

        <a
          href={unsplashPage(HERO_PHOTO.id)}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute top-3 right-4 text-[11px] text-white/60 transition-colors hover:text-white md:top-auto md:bottom-3"
        >
          {t("heroCredit", { name: HERO_PHOTO.photographer ?? "Unsplash" })}
        </a>
      </HeroScene>

      <ul className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {CHIPS.map(([q, key, Icon]) => (
          <li key={key} className="shrink-0">
            <Link
              href={`/?${q}`}
              className="spotlight group glass relative flex h-full items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition-[scale] duration-200 ease-smooth outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.97]"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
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

const ROUTE = "M130 370 C 170 230, 270 220, 340 265 S 530 290, 570 130";

/** The walk from a home to campus, drawn over the skyline. Decorative: the search form says the same in words. */
function HeroRoute({ walk, semester, translated }: { walk: string; semester: string; translated: string }) {
  const chip =
    "absolute inline-flex w-max max-w-60 items-center gap-2 rounded-2xl border border-white/15 bg-night/65 px-3.5 py-2.5 text-[13px] leading-snug font-semibold shadow-xl backdrop-blur-xl";
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 right-0 -z-10 h-[13rem] w-full transition-transform duration-700 ease-smooth md:h-full md:w-[56%]"
      style={{ translate: "calc(var(--px, 0) * 10px) calc(var(--py, 0) * 7px)" }}
    >
      <svg viewBox="0 0 680 600" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id="route" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="oklch(0.73 0.17 36)" />
            <stop offset="1" stopColor="oklch(0.86 0.13 200)" />
          </linearGradient>
        </defs>
        <path
          d={ROUTE}
          fill="none"
          stroke="url(#route)"
          strokeWidth="14"
          strokeLinecap="round"
          opacity="0.18"
          pathLength={1}
          strokeDasharray="1"
          className="route-draw"
        />
        <path
          d={ROUTE}
          fill="none"
          stroke="url(#route)"
          strokeWidth="3.5"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          className="route-draw"
        />
        <circle r="6" fill="white" className="route-dot" style={{ offsetPath: `path("${ROUTE}")` }} />
        {[
          { x: 130, y: 370, color: "oklch(0.73 0.17 36)", Icon: House },
          { x: 570, y: 130, color: "oklch(0.86 0.13 200)", Icon: GraduationCap },
        ].map(({ x, y, color, Icon }) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <circle r="24" fill={color} opacity="0.35" className="ping-soft" />
            <circle r="24" fill={color} />
            <Icon x={-13} y={-13} width={26} height={26} color="oklch(0.16 0.03 264)" />
          </g>
        ))}
      </svg>
      <span className={`${chip} rise top-[49%] left-[40%] [--i:9] max-md:hidden`}>
        <Footprints className="size-4 shrink-0 text-[oklch(0.86_0.13_200)]" />
        {walk}
      </span>
      <span className={`${chip} rise top-[13%] left-[36%] [--i:11] max-lg:hidden`}>
        <CalendarDays className="size-4 shrink-0 text-[oklch(0.78_0.16_38)]" />
        {semester}
      </span>
      <span className={`${chip} rise top-[63%] right-[2%] [--i:13] max-lg:hidden`}>
        <Languages className="size-4 shrink-0 text-[oklch(0.86_0.13_200)]" />
        {translated}
      </span>
    </div>
  );
}
