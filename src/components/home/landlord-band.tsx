import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CITY_PHOTOS, unsplashPage } from "@/lib/data/mock/stock-photos";
import { photoSrcSet, sizedPhoto } from "@/lib/photo-url";

const NIGHT = CITY_PHOTOS[2];

/** Landlord call-to-action on a photo of a bus stop at night. */
export async function LandlordBand() {
  const t = await getTranslations("home.landlord");
  return (
    <section
      aria-labelledby="landlord-title"
      className="group reveal relative isolate -mx-4 overflow-hidden bg-night text-white sm:mx-0 sm:rounded-[2rem]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- remote photo sized via srcset */}
      <img
        src={sizedPhoto(NIGHT.src, 1600)}
        srcSet={photoSrcSet(NIGHT.src, [800, 1200, 1600])}
        sizes="(min-width: 1280px) 1280px, 100vw"
        alt=""
        loading="lazy"
        className="absolute inset-0 -z-20 size-full object-cover object-[50%_55%] transition-transform duration-[1400ms] ease-smooth group-hover:scale-[1.04] motion-reduce:transition-none"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-night/70 to-night/5" />
      <div className="max-w-xl px-6 py-14 md:px-12 md:py-20">
        <p className="text-xs font-semibold tracking-[0.18em] text-white/70 uppercase">{t("eyebrow")}</p>
        <h2 id="landlord-title" className="mt-3 font-heading text-3xl leading-tight font-extrabold tracking-tight md:text-5xl">
          {t("title")}
        </h2>
        <p className="mt-3 text-white/80 md:text-lg">{t("text")}</p>
        <Link
          href="/landlord/listings/new"
          className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-neutral-900 transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-white/60 motion-reduce:hover:translate-y-0"
        >
          {t("cta")}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <a
        href={unsplashPage(NIGHT.id)}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute right-4 bottom-3 text-[11px] text-white/55 hover:text-white"
      >
        {t("credit", { name: NIGHT.photographer ?? "Unsplash" })}
      </a>
    </section>
  );
}
